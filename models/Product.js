import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    product_id: { type: String },
    barcode: { type: String },
    name: { type: String, required: true },
    category: { type: String, default: 'uPVC Pressure Pipes & Fittings' },
    item_type: { type: String, default: 'General' },
    joint_type: { type: String },
    pressure_class: { type: String },
    size_range: { type: String },
    brand: { type: String, default: 'Astral' },
    unit: { type: String, default: 'Piece' },
    purchase_price: { type: Number, default: 0 },
    selling_price: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    mrp: { type: Number, default: 0 },
    stock: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
    min_stock: { type: Number, default: 5 },
    rack_number: { type: String, default: 'A-01' },
    supplier_name: { type: String, default: 'Astral Ltd' },
    description: { type: String, default: '' },
    image: { type: String, default: '' }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
export default Product;
