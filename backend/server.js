const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');

// Load env variables
dotenv.config();

// Initialize Firebase (must be done before routes are loaded)
require('./config/firebase');

const app = express();

// ── Core Middleware ───────────────────────────────────────────────────────────
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ────────────────────────────────────────────────────────────────────
const authRoutes         = require('./routes/authRoutes');
const contactRoutes      = require('./routes/contactRoutes');
const relationshipRoutes = require('./routes/relationshipRoutes');
const notesRoutes        = require('./routes/notesRoutes');
const reminderRoutes     = require('./routes/reminderRoutes');
const adminRoutes        = require('./routes/adminRoutes');
const emergencyRoutes    = require('./routes/emergencyRoutes');
const searchRoutes       = require('./routes/searchRoutes');
const uploadRoutes       = require('./routes/uploadRoutes');

app.use('/api/auth',          authRoutes);
app.use('/api/contacts',      contactRoutes);
app.use('/api/relationships', relationshipRoutes);
app.use('/api/notes',         notesRoutes);
app.use('/api/reminders',     reminderRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/emergency',     emergencyRoutes);
app.use('/api/search',        searchRoutes);
app.use('/api/upload',        uploadRoutes);

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Samparka Diary API is running 🚀',
    version: '1.0.0',
    endpoints: {
      auth:          '/api/auth',
      contacts:      '/api/contacts',
      relationships: '/api/relationships',
      notes:         '/api/notes',
      reminders:     '/api/reminders',
      emergency:     '/api/emergency',
      search:        '/api/search',
      upload:        '/api/upload',
      admin:         '/api/admin'
    }
  });
});

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Centralized Error Handler ─────────────────────────────────────────────────
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n✅  Samparka Diary Backend running at http://localhost:${PORT}`);
});
