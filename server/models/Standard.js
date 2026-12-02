import mongoose from 'mongoose';

const StandardSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true, trim: true },
    framework: {
      type: String,
      enum: ['CCSS', 'NGSS', 'TEKS', 'STATE'],
      default: 'CCSS',
    },
    subject: { type: String, required: true },
    gradeLevel: { type: String, required: true },
    domain: { type: String, default: '' },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

export const Standard = mongoose.models.Standard || mongoose.model('Standard', StandardSchema);
