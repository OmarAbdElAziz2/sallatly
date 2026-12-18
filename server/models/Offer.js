const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    titleAr: { type: String, required: true },
    subtitleAr: { type: String, default: '' },
    ctaAr: { type: String, default: 'تسوق الآن' },
    href: { type: String, default: '#products' },
    image: { type: String, required: true },
    tone: { type: String, default: 'green' },
    placement: { type: String, default: 'strip', index: true },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

offerSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Offer', offerSchema);
