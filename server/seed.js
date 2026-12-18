/**
 * Seed MongoDB from the same catalog module the static demo uses.
 * Usage: MONGODB_URI=... DB_NAME=sallatly npm run seed
 */
require('dotenv').config();
const { connect } = require('./db');
const catalog = require('../data/catalog');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Branch = require('./models/Branch');
const Offer = require('./models/Offer');
const Review = require('./models/Review');
const User = require('./models/User');

async function run() {
  const conn = await connect();
  console.log('[seed] connected to', conn.name);

  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Branch.deleteMany({}),
    Offer.deleteMany({}),
    Review.deleteMany({}),
    User.deleteMany({})
  ]);

  await Category.insertMany(catalog.categories.map((c, i) => Object.assign({}, c, { order: i })));
  await Product.insertMany(catalog.products.map((p) => Object.assign({}, p)));
  await Branch.insertMany(catalog.branches.map((b, i) => Object.assign({}, b, { order: i })));
  await Offer.insertMany(catalog.offers.map((o, i) => Object.assign({}, o, { order: i })));
  await Review.insertMany(catalog.reviews.map((r, i) => Object.assign({}, r, { order: i })));

  for (const u of catalog.users) {
    await User.create({
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      passwordHash: await User.hashPassword(u.password)
    });
  }

  const counts = {
    categories: await Category.countDocuments(),
    products: await Product.countDocuments(),
    branches: await Branch.countDocuments(),
    offers: await Offer.countDocuments(),
    reviews: await Review.countDocuments(),
    users: await User.countDocuments()
  };
  console.log('[seed] done', counts);
  await conn.close();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] failed', err);
  process.exit(1);
});
