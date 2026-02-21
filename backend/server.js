const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const authRoutes = require('./routes/authRoutes');
const gateInRoutes = require('./routes/gateInRoutes');
const shipmentRoutes = require('./routes/shipmentRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const locationRoutes = require('./routes/locationRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const outboundRoutes = require('./routes/outboundRoutes');
const { autoMigrateOutboundIfNeeded } = require('./db/autoMigrateOutbound');

// Load .env from backend directory
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// Middleware: allow frontend from any localhost port (5173, 5174, etc.)
const allowedOrigin = process.env.FRONTEND_ORIGIN;
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (allowedOrigin && origin === allowedOrigin) return cb(null, true);
      if (/^https?:\/\/localhost(:\d+)?$/.test(origin) || /^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) {
        return cb(null, true);
      }
      return cb(null, true);
    },
    credentials: true,
  })
);
app.use(express.json());

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/gate-in', gateInRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/outbound', outboundRoutes);

// Simple health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'WMS API running' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await autoMigrateOutboundIfNeeded();
  } catch (err) {
    console.error('[db] Outbound auto-migration crashed unexpectedly.', err);
  }
  app.listen(PORT, () => {
    console.log(`WMS backend running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start backend', err);
  process.exit(1);
});


