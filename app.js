require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

const parsePositiveInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

// Disable x-powered-by header — prevents exposing Express
app.disable('x-powered-by');

if (process.env.TRUST_PROXY === 'true') {
  // Trust all proxies in the chain (Cloudflare -> Nginx -> Express) to get the real client IP
  app.set('trust proxy', true);
} else if (isProduction) {
  // Default fallback for simple Nginx setups
  app.set('trust proxy', 1);
}

// Robust IP extraction specifically for rate-limiting behind Cloudflare/Nginx
const getClientIp = (req, res) => {
  let ip = req.headers['cf-connecting-ip'] || req.ip || '';
  return rateLimit.ipKeyGenerator(String(ip)); // Safe fallback, normalizes IPv6 properly
};

const generalRateLimiter = rateLimit({
  windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: parsePositiveInt(process.env.RATE_LIMIT_MAX, 300),
  keyGenerator: getClientIp,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: 'Too many requests. Please try again in a few minutes.'
});

const formRateLimiter = rateLimit({
  windowMs: parsePositiveInt(process.env.FORM_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: parsePositiveInt(process.env.FORM_RATE_LIMIT_MAX, 20),
  keyGenerator: getClientIp,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: 'Too many form submissions. Please wait and try again.'
});

const apiRateLimiter = rateLimit({
  windowMs: parsePositiveInt(process.env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: parsePositiveInt(process.env.API_RATE_LIMIT_MAX, 5), // Strict limit for expensive AI endpoints
  keyGenerator: getClientIp,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: 'Too many requests to this resource. Bots are restricted.'
});

// Compression middleware — gzip/deflate responses
app.use(compression());

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://challenges.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "https:"],
      frameSrc: ["https://www.google.com", "https://challenges.cloudflare.com"],
      connectSrc: ["'self'", "https://challenges.cloudflare.com"]
    }
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  permissionsPolicy: {
    features: {
      camera: [],           // Deny
      microphone: [],       // Deny
      geolocation: [],      // Deny
      payment: [],          // Deny
      usb: [],              // Deny
      magnetometer: [],     // Deny
      gyroscope: [],        // Deny
      accelerometer: []     // Deny
    }
  }
}));
app.use(generalRateLimiter);

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parsing — tightened limits to prevent payload attacks
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));

// Static files with production-appropriate caching
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: isProduction ? '7d' : '1d',
  etag: true,
  lastModified: true
}));

// Global view variables (Turnstile, SEO Canonical URLs)
app.use((req, res, next) => {
  res.locals.turnstileSiteKey = process.env.TURNSTILE_SITE_KEY || '';
  res.locals.SITE_URL = process.env.SITE_URL || 'https://www.hoteloasisindia.in';
  res.locals.originalUrl = req.originalUrl.split('?')[0]; // Clean URL without query params
  next();
});

// Stateless messages via query parameters
app.use((req, res, next) => {
  res.locals.successMessages = req.query.successMsg ? [req.query.successMsg] : [];
  res.locals.errorMessages = req.query.errorMsg ? [req.query.errorMsg] : [];
  next();
});

// Health check endpoint — useful for deployment monitoring
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Stricter rate limits for submission endpoints
app.use('/contact', formRateLimiter);
app.use('/booking', formRateLimiter);

// Protect AI/API endpoints with strict rate limiting
app.use('/api', apiRateLimiter);

// Routes
app.use('/', require('./routes/pages'));
app.use('/booking', require('./routes/booking'));

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
