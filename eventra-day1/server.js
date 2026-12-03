const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const connectDB = require('./db');
const { Category } = require('./models');
const { optionalAuth, requireAuth, requireAdmin, adminUnlessGet } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Could not connect to MongoDB:', err.message);
    res.status(503).json({ error: 'Database unavailable. Check MONGODB_URI and network access.' });
  }
});

// public / customer routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/events', optionalAuth, adminUnlessGet, require('./routes/events'));
app.get('/api/categories', async (req, res) => res.json(await Category.find().sort({ name: 1 })));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/notifications', requireAuth, require('./routes/notifications'));

// admin-only routes
app.use('/api/registrations', ...requireAdmin, require('./routes/registrations'));
app.use('/api/attendance', ...requireAdmin, require('./routes/attendance'));
app.use('/api/reports', ...requireAdmin, require('./routes/reports'));
app.use('/api/payments', ...requireAdmin, require('./routes/payments'));
app.use('/api/dashboard', ...requireAdmin, require('./routes/dashboard'));
app.use('/api/users', ...requireAdmin, require('./routes/users'));

app.get('/', (req, res) => {
  console.log('Root hit, serving index.html');
  res.type('html');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get(/^\/.*$/, (req, res) => {
  console.log('SPA fallback hit for path:', req.path);
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.type('html');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  if (err.name === 'ValidationError') return res.status(400).json({ error: 'Invalid data' });
  if (err.code === 11000) return res.status(409).json({ error: 'Duplicate entry' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

// Duplicate SPA fallback removed – the wildcard route is defined above.

if (require.main === module && !process.env.VERCEL) {
  connectDB()
    .then(() => app.listen(PORT, () => console.log(`Eventra running at http://localhost:${PORT}`)))
    .catch((err) => {
      console.error('Could not connect to MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = app;
