const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    nameAr: { type: String, required: true },
    nameEn: { type: String, required: true },
    descriptionAr: { type: String, default: '' },
    categorySlug: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: null, min: 0 },
    unit: { type: String, default: 'حبة' },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    image: { type: String, required: true },
    badge: { type: String, default: '' },
    badgeTone: { type: String, default: 'orange' },
    stockLeft: { type: Number, default: 0 },
    stockTotal: { type: Number, default: 0 },
    limited: { type: Boolean, default: false, index: true },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

productSchema.virtual('discountPercent').get(function discountPercent() {
  if (!this.oldPrice || this.oldPrice <= this.price) return 0;
  return Math.round(((this.oldPrice - this.price) / this.oldPrice) * 100);
});

productSchema.virtual('stockPercent').get(function stockPercent() {
  if (!this.stockTotal) return 0;
  return Math.max(0, Math.min(100, Math.round((this.stockLeft / this.stockTotal) * 100)));
});

productSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Product', productSchema);
