/**
 * Standalone Express app for local development.
 * The shared deployment mounts server/router.js at /api/sallatly instead.
 */
const path = require('path');
const express = require('express');
const cors = require('cors');
const router = require('./router');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api/sallatly', router);
app.use(express.static(path.join(__dirname, '..')));

module.exports = app;
