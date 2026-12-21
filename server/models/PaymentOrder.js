import mongoose from 'mongoose';

const PaymentOrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    orderId: { type: String, required: true, unique: true, index: true },
    paymentId: { type: String },
    signature: { type: String },
    planId: { type: String, enum: ['basic', 'standard', 'pro'], required: true },
    amountPaise: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    orgId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    mode: { type: String, enum: ['razorpay', 'sandbox'], default: 'sandbox' },
    status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created' },
    paidAt: { type: String },
  },
  { timestamps: true }
);

export const PaymentOrder =
  mongoose.models.PaymentOrder || mongoose.model('PaymentOrder', PaymentOrderSchema);
