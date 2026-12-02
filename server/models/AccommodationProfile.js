import mongoose from 'mongoose';

const AccommodationProfileSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, unique: true, index: true },
    dyslexiaFont: { type: Boolean, default: false },
    fontScale: { type: Number, default: 1 },
    highContrast: { type: Boolean, default: false },
    focusMode: { type: Boolean, default: false },
    readAloud: { type: Boolean, default: false },
    extraTimeMultiplier: { type: Number, default: 1 },
    reducedOptions: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const AccommodationProfile =
  mongoose.models.AccommodationProfile ||
  mongoose.model('AccommodationProfile', AccommodationProfileSchema);
