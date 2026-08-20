import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connectToDatabase } from './config/db.js';
import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';
import usersRouter from './routes/users.js';
import Product from './models/Product.js';
import Order from './models/Order.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend applications (Customer App, Owner App, Capacitor Mobile Apps)
app.use(cors());

// Body parser with 50mb limit to support high-res product photos / base64 images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve static images from /uploads
const uploadsDir = path.resolve(process.cwd(), 'public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const dbConnected = await connectToDatabase();
    const productCount = dbConnected ? await Product.countDocuments() : 0;
    const orderCount = dbConnected ? await Order.countDocuments() : 0;

    res.json({
      status: dbConnected ? 'connected' : 'disconnected',
      service: 'Inventory & Order Express API',
      provider: 'MongoDB Atlas Cloud',
      productsCount: productCount,
      ordersCount: orderCount,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

// API Routes
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/users', usersRouter);
app.use('/api/auth', usersRouter);

// 404 Handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API route ${req.originalUrl} not found` });
});

// Start Server (listening on 0.0.0.0 for external network access)
const HOST = process.env.HOST || '0.0.0.0';
const server = app.listen(PORT, HOST, async () => {
  console.log(`====================================================`);
  console.log(`🚀 Express Backend Server running on http://${HOST}:${PORT}`);
  console.log(`📱 Product API:  http://${HOST}:${PORT}/api/products`);
  console.log(`📦 Order API:    http://${HOST}:${PORT}/api/orders`);
  console.log(`👤 User/Auth:    http://${HOST}:${PORT}/api/users`);
  console.log(`❤️ Health Check: http://${HOST}:${PORT}/api/health`);
  console.log(`====================================================`);
  await connectToDatabase();
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Error: Port ${PORT} is already in use by another process.`);
    console.error(`👉 Close the process using port ${PORT} or run: npx kill-port ${PORT}\n`);
  } else {
    console.error('Server error:', err);
  }
});

