import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, default: 'Customer' },
    customerPhone: { type: String, default: '' },
    customerAddress: { type: String, default: '' },
    pincode: { type: String, default: '' },
    items: [
      {
        id: { type: String },
        name: { type: String },
        price: { type: Number },
        quantity: { type: Number, default: 1 },
        image: { type: String }
      }
    ],
    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    paymentMethod: { type: String, default: 'Cash on Delivery' },
    status: { type: String, default: 'Placed' }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
export default Order;
