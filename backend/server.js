// Express application entry point. Configures routing, middleware, database initialization, and error handling.
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { initDb } = require('./models');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const storeRoutes = require('./routes/stores');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. CONFIGURE CORS WITH STRICT ORIGIN RESTRICTION
// Read allowed origins from environment variable or default to trusted development origins.
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : [
      'http://localhost:5173', 
      'http://localhost:3000', 
      'http://127.0.0.1:5173', 
      'http://127.0.0.1:3000'
    ];

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server or REST tool (e.g. Postman, curl) requests with no origin header.
    if (!origin) return callback(null, true);
    
    // Check if origin is in the allowed list
    if (allowedOrigins.indexOf(origin) === -1) {
      const errorMsg = 'CORS Policy: Access from the specified Origin is not allowed.';
      return callback(new Error(errorMsg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 2. DEFINE SYSTEM SECURITY HEADERS
// Express middleware to set HTTP headers for hardening clients against browser attacks.
app.use((req, res, next) => {
  // Prevent MIME type sniffing - browser will not execute scripts/styles unless Content-Type matches.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Protect against Clickjacking - prevents website from being embedded inside frames or iframes.
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Cross-Site Scripting (XSS) filter activation in legacy browsers.
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Control referrer information sent with requests.
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Content Security Policy (CSP) - defines secure content sources.
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none';");
  
  next();
});

// Parse JSON request payloads safely
app.use(express.json());

// Main application routers
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stores', storeRoutes);

// Base route for testing API deployment status
app.get('/', (req, res) => {
  res.json({ message: 'Store Rating Platform API is active.' });
});

// Centralized error handling middleware for uncaught exception propagation
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err.message);
  // Avoid leaking database schemas or internal stack trace errors to client
  res.status(500).json({ message: 'A secure server error occurred. Please try again.' });
});

// Synchronizes the database schema and spins up the Express server
async function start() {
  try {
    // initDb handles connecting, running migrations/synchronization, and seeding admin
    await initDb();
    app.listen(PORT, () => {
      console.log(`Server is running securely on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  }
}

start();

