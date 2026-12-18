/**
 * Sallatly API router — self-contained, mounted by the shared service at /api/sallatly.
 * No listen() and no top-level side effects: requiring this file only builds a Router.
 */
const express = require('express');
const { connect } = require('./db');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Branch = require('./models/Branch');
const Offer = require('./models/Offer');
const Review = require('./models/Review');
const Order = require('./models/Order');
const Message = require('./models/Message');
const User = require('./models/User');
const { sign, requireAuth, requireAdmin } = require('./middleware/auth');
const catalog = require('../data/catalog');

const router = express.Router();

/* connect lazily so the router works whether or not the host connected first */
router.use((req, res, next) => {
  connect().then(() => next()).catch((err) => res.status(503).json({ error: 'database_unavailable', detail: err.message }));
});

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/health', (req, res) => res.json({ ok: true, service: 'sallatly-api', time: new Date().toISOString() }));

router.get('/site', (req, res) => res.json(catalog.site));

router.get('/categories', wrap(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ active: true }).sort({ order: 1 }),
    Product.aggregate([{ $match: { active: true } }, { $group: { _id: '$categorySlug', count: { $sum: 1 } } }])
  ]);
  const map = new Map(counts.map((c) => [c._id, c.count]));
  res.json(categories.map((c) => Object.assign(c.toJSON(), { productCount: map.get(c.slug) || 0 })));
}));

router.get('/products', wrap(async (req, res) => {
  const { category, q, sort, limited, featured, limit } = req.query;
  const filter = { active: true };
  if (category && category !== 'all') filter.categorySlug = category;
  if (limited === 'true') filter.limited = true;
  if (featured === 'true') filter.featured = true;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ nameAr: rx }, { nameEn: rx }, { descriptionAr: rx }];
  }
  const sorts = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
    default: { featured: -1, rating: -1 }
  };
  const docs = await Product.find(filter)
    .sort(sorts[sort] || sorts.default)
    .limit(Math.min(Number(limit) || 100, 200));
  res.json({ count: docs.length, products: docs });
}));

router.get('/products/:slug', wrap(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, active: true });
  if (!product) return res.status(404).json({ error: 'not_found' });
  return res.json({ product });
}));

router.get('/branches', wrap(async (req, res) => {
  res.json(await Branch.find().sort({ order: 1 }));
}));

router.get('/offers', wrap(async (req, res) => {
  res.json(await Offer.find().sort({ order: 1 }));
}));

router.get('/reviews', wrap(async (req, res) => {
  res.json(await Review.find().sort({ order: 1 }));
}));

router.post('/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'missing_credentials' });
  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user || !(await user.checkPassword(password))) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
  return res.json({ token: sign(user), user });
}));

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post('/orders', wrap(async (req, res) => {
  const { customer = {}, items = [], paymentMethod = 'cod' } = req.body || {};
  const errors = [];
  if (!customer.name || String(customer.name).trim().length < 3) errors.push('الاسم مطلوب');
  if (!customer.phone || String(customer.phone).replace(/\D/g, '').length < 9) errors.push('رقم الجوال غير صحيح');
  if (!customer.city) errors.push('المدينة مطلوبة');
  if (!customer.address || String(customer.address).trim().length < 8) errors.push('العنوان مطلوب');
  if (!Array.isArray(items) || !items.length) errors.push('السلة فارغة');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  const slugs = items.map((i) => i.slug);
  const products = await Product.find({ slug: { $in: slugs }, active: true });
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const lines = [];
  for (const item of items) {
    const product = bySlug.get(item.slug);
    if (!product) return res.status(400).json({ error: 'product_not_found:' + item.slug });
    const qty = Math.max(1, Math.min(50, parseInt(item.qty, 10) || 1));
    lines.push({
      productId: product._id,
      slug: product.slug,
      nameAr: product.nameAr,
      image: product.image,
      unit: product.unit,
      price: product.price,
      qty
    });
  }
  const subtotal = Math.round(lines.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100;
  const freeOver = (catalog.site && catalog.site.freeDeliveryOver) || 99;
  const feeFlat = (catalog.site && catalog.site.deliveryFee) || 15;
  const deliveryFee = subtotal >= freeOver ? 0 : feeFlat;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const order = await Order.create({
    orderNumber: 'SL-' + stamp + '-' + Math.floor(1000 + Math.random() * 9000),
    customer: {
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      city: customer.city,
      address: customer.address,
      branchSlug: customer.branchSlug || '',
      notes: customer.notes || ''
    },
    items: lines,
    subtotal,
    deliveryFee,
    total,
    paymentMethod: paymentMethod === 'card' ? 'card' : 'cod',
    status: 'pending'
  });
  return res.status(201).json({ order });
}));

router.get('/orders/mine', requireAuth, wrap(async (req, res) => {
  const orders = await Order.find({ 'customer.email': req.user.email }).sort({ createdAt: -1 }).limit(50);
  res.json({ orders });
}));

router.post('/messages', wrap(async (req, res) => {
  const { name, phone, email, subject, body } = req.body || {};
  if (!name || !phone || !body) return res.status(400).json({ error: 'يرجى إكمال الحقول المطلوبة' });
  const message = await Message.create({ name, phone, email: email || '', subject: subject || 'استفسار عام', body });
  return res.status(201).json({ message });
}));

router.get('/admin/summary', requireAuth, requireAdmin, wrap(async (req, res) => {
  const [orders, pending, messages, unreadMessages, products, branches, revenueAgg] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Message.countDocuments(),
    Message.countDocuments({ handled: false }),
    Product.countDocuments({ active: true }),
    Branch.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'canceled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }])
  ]);
  res.json({
    orders,
    pending,
    revenue: Math.round(((revenueAgg[0] && revenueAgg[0].total) || 0) * 100) / 100,
    messages,
    unreadMessages,
    products,
    branches
  });
}));

router.get('/admin/orders', requireAuth, requireAdmin, wrap(async (req, res) => {
  res.json({ orders: await Order.find().sort({ createdAt: -1 }).limit(200) });
}));

router.patch('/admin/orders/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const allowed = ['pending', 'confirmed', 'packing', 'delivering', 'delivered', 'canceled'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) return res.status(400).json({ error: 'invalid_status' });
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { returnDocument: 'after' });
  if (!order) return res.status(404).json({ error: 'not_found' });
  return res.json({ order });
}));

router.get('/admin/messages', requireAuth, requireAdmin, wrap(async (req, res) => {
  res.json({ messages: await Message.find().sort({ createdAt: -1 }).limit(200) });
}));

router.patch('/admin/messages/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const message = await Message.findByIdAndUpdate(req.params.id, { handled: true }, { returnDocument: 'after' });
  if (!message) return res.status(404).json({ error: 'not_found' });
  return res.json({ message });
}));

router.use((err, req, res, next) => {
  console.error('[sallatly-api]', err.message);
  res.status(500).json({ error: 'server_error', detail: err.message });
});

module.exports = router;
