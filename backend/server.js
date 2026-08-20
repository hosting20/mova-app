require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDatabase } = require('./db/database');

const app = express();
const PORT = process.env.PORT || 5000;

// ========================================
// Middleware
// ========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========================================
// Routes
// ========================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MOVA API is running' });
});

// API Routes
app.use('/api/branches', require('./routes/branchRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));

// ========================================
// Start Server (only when run directly)
// ========================================
if (require.main === module) {
  async function startServer() {
    try {
      await initDatabase();
      app.listen(PORT, () => {
        console.log(`MOVA API server running on port ${PORT}`);
      });
    } catch (err) {
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  }
  startServer();
}

module.exports = app;
