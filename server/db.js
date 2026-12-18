const mongoose = require('mongoose');

const DEFAULT_URI = 'mongodb://127.0.0.1:27017';
const DEFAULT_DB = 'sallatly';

let pending = null;

/** Connect once, reuse the promise. Reads MONGODB_URI + DB_NAME. */
function connect() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (pending) return pending;
  const uri = process.env.MONGODB_URI || DEFAULT_URI;
  const dbName = process.env.DB_NAME || DEFAULT_DB;
  mongoose.set('strictQuery', true);
  pending = mongoose
    .connect(uri, { dbName, serverSelectionTimeoutMS: 15000 })
    .then(() => mongoose.connection)
    .catch((err) => {
      pending = null;
      throw err;
    });
  return pending;
}

module.exports = { connect };
