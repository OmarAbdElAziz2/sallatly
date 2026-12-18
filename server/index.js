require('dotenv').config();
const app = require('./app');
const { connect } = require('./db');

const port = process.env.PORT || 4000;

connect()
  .then((conn) => {
    console.log('[sallatly] mongo connected:', conn.name);
    app.listen(port, '0.0.0.0', () => console.log(`[sallatly] listening on http://localhost:${port}`));
  })
  .catch((err) => {
    console.error('[sallatly] mongo connection failed:', err.message);
    process.exit(1);
  });
