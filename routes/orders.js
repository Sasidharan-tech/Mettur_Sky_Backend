import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { connectToDatabase } from '../config/db.js';

const router = express.Router();

// GET /api/orders - Read orders catalog (with optional phone filter)
router.get('/', async (req, res) => {
  try {
    await connectToDatabase();
    const phoneFilter = req.query.phone;
    const query = phoneFilter ? { customerPhone: phoneFilter } : {};
    const orders = await Order.find(query).sort({ created_at: -1 }).lean();
    res.json(orders || []);
  } catch (err) {
    console.error('[API GET Orders Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/orders - Submit customer order & decrement stock
router.post('/', async (req, res) => {
  try {
    const orderData = req.body || {};
    const orderId = orderData.orderId || `ORD-${Date.now()}`;
    const newOrder = {
      orderId,
      customerName: orderData.customerName || orderData.name || 'Customer',
      customerPhone: orderData.customerPhone || orderData.phone || '',
      customerAddress: orderData.customerAddress || orderData.address || '',
      pincode: orderData.pincode || '',
      items: (orderData.items || []).map((i) => ({
        id: String(i.id),
        name: i.name,
        price: Number(i.price || 0),
        quantity: Number(i.quantity || 1),
        image: i.image || ''
      })),
      subtotal: Number(orderData.subtotal || orderData.total || 0),
      tax: Number(orderData.tax || 0),
      total: Number(orderData.total || 0),
      paymentMethod: orderData.paymentMethod || 'Cash on Delivery',
      status: 'Placed'
    };

    await connectToDatabase();
    const savedOrder = await Order.findOneAndUpdate({ orderId }, newOrder, { upsert: true, new: true }).lean();

    // Decrement product stock directly in MongoDB Atlas
    for (const item of newOrder.items) {
      const qty = Number(item.quantity || 1);
      await Product.findOneAndUpdate(
        { id: item.id },
        { $inc: { stock: -qty, quantity: -qty } }
      );
    }
    console.log(`[API Order Created]: ${orderId} & updated product stocks!`);

    res.json({ success: true, order: savedOrder });
  } catch (err) {
    console.error('[API POST Order Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/orders/:id/status - Update Order Status
router.put('/:id/status', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body || {};

    if (!status) {
      return res.status(400).json({ error: 'Status string is required' });
    }

    await connectToDatabase();
    const updatedOrder = await Order.findOneAndUpdate({ orderId }, { status }, { new: true }).lean();
    console.log(`[API Order Status Updated]: ${orderId} -> ${status}`);

    res.json({ success: true, orderId, status, order: updatedOrder });
  } catch (err) {
    console.error('[API PUT Order Status Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/orders/:id - Delete order
router.delete('/:id', async (req, res) => {
  try {
    const orderId = req.params.id;
    await connectToDatabase();
    await Order.deleteOne({ orderId });
    console.log(`[API Order Deleted]: ${orderId}`);

    res.json({ success: true, orderId });
  } catch (err) {
    console.error('[API DELETE Order Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
