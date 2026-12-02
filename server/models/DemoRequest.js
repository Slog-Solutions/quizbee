import mongoose from 'mongoose';

const DemoRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    roleTitle: { type: String, required: true },
    organizationName: { type: String, required: true, trim: true },
    organizationType: {
      type: String,
      enum: ['school', 'district', 'business'],
      default: 'school',
    },
    schoolCount: { type: Number, default: 1 },
    studentCount: { type: Number, default: 500 },
    phone: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'approved'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export const DemoRequest =
  mongoose.models.DemoRequest || mongoose.model('DemoRequest', DemoRequestSchema);
