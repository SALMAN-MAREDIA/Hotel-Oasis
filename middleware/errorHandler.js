/**
 * Centralized error handling middleware.
 * 
 * - Never exposes stack traces or internal details to users
 * - In production: logs minimal structured info (timestamp, status, message)
 * - In development: logs full stack traces for debugging
 */

const isProduction = process.env.NODE_ENV === 'production';

function notFound(req, res) {
  res.status(404).render('error', {
    title: '404 - Page Not Found',
    errorCode: 404,
    errorMessage: 'The page you are looking for does not exist.',
    currentPage: ''
  });
}

function errorHandler(err, req, res, _next) {
  const statusCode = err.status || 500;

  // Structured logging — safe for production
  if (isProduction) {
    // Minimal log: no stack traces, no file paths, no sensitive data
    console.error(JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      status: statusCode,
      message: err.message || 'Internal server error',
      path: req.originalUrl,
      method: req.method
    }));
  } else {
    // Development: full details for debugging
    console.error('Error:', err.stack || err.message || err);
  }

  // User-facing message — always generic for 500s
  const userMessage = statusCode === 500
    ? 'Something went wrong on our end. Please try again later.'
    : (err.message || 'An error occurred.');

  res.status(statusCode).render('error', {
    title: `${statusCode} - Error`,
    errorCode: statusCode,
    errorMessage: userMessage,
    currentPage: ''
  });
}

module.exports = { notFound, errorHandler };
