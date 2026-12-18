const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    nameAr: { type: String, required: true },
    city: { type: String, required: true },
    addressAr: { type: String, required: true },
    phone: { type: String, required: true },
    hours: { type: String, required: true },
    deliveryMinutes: { type: Number, default: 30 },
    image: { type: String, required: true },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

branchSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Branch', branchSchema);
