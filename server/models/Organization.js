import mongoose from 'mongoose';

const OrganizationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['school', 'college'],
      default: 'school',
      required: true,
    },
    ownerId: { type: String, index: true },
    domain: { type: String, trim: true, lowercase: true },
    city: { type: String },
    state: { type: String },
    settings: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        academicTerm: '2026-2027',
        brandColor: '#FF319F',
        allowSelfRegistration: true,
        requireTeacherApproval: true,
      }),
    },
    subscription: {
      planId: { type: String, enum: ['free', 'basic', 'standard', 'pro'], default: 'pro' },
      planName: { type: String, default: 'Pro' },
      priceInr: { type: Number, default: 4999 },
      status: { type: String, enum: ['active', 'exhausted'], default: 'active' },
      purchasedAt: { type: String },
      freePlanClaimed: { type: Boolean, default: false },
      limits: {
        quizzes: { type: Number, default: 500 },
        classes: { type: Number, default: 50 },
        courses: { type: Number, default: 50 },
        sessions: { type: Number, default: 500 },
        assignments: { type: Number, default: 2500 },
      },
      usage: {
        quizzes: { type: Number, default: 0 },
        classes: { type: Number, default: 0 },
        courses: { type: Number, default: 0 },
        sessions: { type: Number, default: 0 },
        assignments: { type: Number, default: 0 },
      },
      features: {
        allowCourses: { type: Boolean, default: true },
        allowCsvExport: { type: Boolean, default: true },
        allowAiCourseBuilder: { type: Boolean, default: true },
        allowAiReportInsights: { type: Boolean, default: true },
      },
      purchaseHistory: [
        {
          id: { type: String },
          planId: { type: String },
          planName: { type: String },
          priceInr: { type: Number },
          purchasedById: { type: String },
          purchasedByEmail: { type: String },
          paymentMethod: { type: String },
          razorpayOrderId: { type: String },
          razorpayPaymentId: { type: String },
          purchasedAt: { type: String },
        },
      ],
    },
    redeemedAiReceipts: [{ type: String }],
  },
  { timestamps: true }
);

export const Organization =
  mongoose.models.Organization || mongoose.model('Organization', OrganizationSchema);
