import express from 'express';
import Product from '../models/Product.js';
import { connectToDatabase } from '../config/db.js';
import { saveBase64Image } from '../utils/imageHelper.js';
import path from 'path';

const router = express.Router();
const uploadsDir = path.resolve(process.cwd(), 'public/uploads');

// GET /api/products - Read products catalog
router.get('/', async (req, res) => {
  try {
    await connectToDatabase();
    const { search, category } = req.query;
    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) {
      query.category = category;
    }
    const products = await Product.find(query).lean();
    res.json(products || []);
  } catch (err) {
    console.error('[API GET Products Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id - Read single product
router.get('/:id', async (req, res) => {
  try {
    await connectToDatabase();
    const product = await Product.findOne({ id: String(req.params.id) }).lean();
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    console.error('[API GET Product Detail Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products - Create/Upsert single product
router.post('/', async (req, res) => {
  try {
    const productData = req.body || {};
    const newId = String(productData.id || productData.product_id || `PRD-${Date.now()}`);
    const savedImagePath = saveBase64Image(productData.image, newId, uploadsDir);

    const newProductObj = {
      id: newId,
      product_id: newId,
      barcode: productData.barcode || `P${Date.now().toString().slice(-4)}`,
      name: productData.name || 'New Product',
      category: productData.category || 'General',
      brand: productData.brand || 'Generic',
      unit: productData.unit || 'Piece',
      purchase_price: Number(productData.purchase_price || productData.price || 0),
      selling_price: Number(productData.price || productData.selling_price || 0),
      price: Number(productData.price || productData.selling_price || 0),
      mrp: Number(productData.mrp || productData.price || 0),
      stock: Number(productData.stock !== undefined ? productData.stock : (productData.quantity || 0)),
      quantity: Number(productData.stock !== undefined ? productData.stock : (productData.quantity || 0)),
      min_stock: Number(productData.min_stock || 5),
      rack_number: productData.rack_number || 'A-01',
      supplier_name: productData.supplier_name || 'Supplier',
      description: productData.description || '',
      image: savedImagePath || ''
    };

    await connectToDatabase();
    const savedProduct = await Product.findOneAndUpdate({ id: newId }, newProductObj, { upsert: true, new: true }).lean();
    console.log(`[API Product Saved]: ${newId} (${savedProduct.name})`);

    res.json({ success: true, product: savedProduct });
  } catch (err) {
    console.error('[API POST Product Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products/batch - Batch sync/import products
router.post('/batch', async (req, res) => {
  try {
    const { products } = req.body || {};
    if (!Array.isArray(products)) {
      return res.status(400).json({ error: 'Products array is required' });
    }

    await connectToDatabase();
    const savedProducts = [];
    for (const prod of products) {
      const prodId = String(prod.id || prod.product_id || `PRD-${Date.now()}-${Math.floor(Math.random()*1000)}`);
      const savedImagePath = saveBase64Image(prod.image, prodId, uploadsDir);
      const prodObj = {
        ...prod,
        id: prodId,
        product_id: prodId,
        price: Number(prod.price || prod.selling_price || 0),
        selling_price: Number(prod.price || prod.selling_price || 0),
        stock: Number(prod.stock !== undefined ? prod.stock : (prod.quantity || 0)),
        quantity: Number(prod.stock !== undefined ? prod.stock : (prod.quantity || 0)),
        image: savedImagePath || prod.image || ''
      };
      const resDoc = await Product.findOneAndUpdate({ id: prodId }, prodObj, { upsert: true, new: true }).lean();
      savedProducts.push(resDoc);
    }

    res.json({ success: true, count: savedProducts.length, products: savedProducts });
  } catch (err) {
    console.error('[API Batch Products Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/products/:id - Update product
router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const productData = req.body || {};
    const savedImagePath = saveBase64Image(productData.image, id, uploadsDir);

    const updatePayload = {
      ...productData,
      id: id,
      price: productData.price !== undefined ? Number(productData.price) : Number(productData.selling_price || 0),
      selling_price: productData.price !== undefined ? Number(productData.price) : Number(productData.selling_price || 0),
      stock: productData.stock !== undefined ? Number(productData.stock) : Number(productData.quantity || 0),
      quantity: productData.stock !== undefined ? Number(productData.stock) : Number(productData.quantity || 0),
      image: savedImagePath || productData.image || ''
    };

    await connectToDatabase();
    const updatedProduct = await Product.findOneAndUpdate({ id: String(id) }, updatePayload, { new: true, upsert: true }).lean();
    console.log(`[API Product Updated]: ${id}`);

    res.json({ success: true, product: updatedProduct });
  } catch (err) {
    console.error('[API PUT Product Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id - Delete single product
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await connectToDatabase();
    await Product.deleteOne({ id: String(id) });
    console.log(`[API Product Deleted]: ${id}`);

    res.json({ success: true, deletedId: id });
  } catch (err) {
    console.error('[API DELETE Product Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products - Clear all products
router.delete('/', async (req, res) => {
  try {
    await connectToDatabase();
    const result = await Product.deleteMany({});
    console.log(`[API Products Cleared]: ${result.deletedCount} items deleted`);

    res.json({
      success: true,
      message: 'All products removed from database',
      deletedCount: result.deletedCount
    });
  } catch (err) {
    console.error('[API DELETE All Products Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
