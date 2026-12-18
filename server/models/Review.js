const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    city: { type: String, default: '' },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    textAr: { type: String, required: true },
    dateAr: { type: String, default: '' },
    avatar: { type: String, default: '' },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

reviewSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Review', reviewSchema);
