const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    subject: { type: String, default: 'استفسار عام' },
    body: { type: String, required: true },
    handled: { type: Boolean, default: false }
  },
  { timestamps: true }
);

messageSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Message', messageSchema);
