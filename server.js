const app = require('./app');
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const server = app.listen(PORT, () => {
  if (!isProduction) {
    console.log(`Hotel Oasis server running on http://localhost:${PORT}`);
  }
});

// Protection against slow HTTP attacks
server.requestTimeout = 30000;  // 30 seconds
server.headersTimeout = 35000;  // 35 seconds

// Graceful shutdown handlers — prevent orphaned connections
process.on('unhandledRejection', (reason) => {
  if (!isProduction) {
    console.error('Unhandled Rejection:', reason);
  } else {
    console.error(JSON.stringify({
      level: 'fatal',
      timestamp: new Date().toISOString(),
      message: 'Unhandled promise rejection',
      error: reason instanceof Error ? reason.message : String(reason)
    }));
  }
});

process.on('uncaughtException', (err) => {
  if (!isProduction) {
    console.error('Uncaught Exception:', err);
  } else {
    console.error(JSON.stringify({
      level: 'fatal',
      timestamp: new Date().toISOString(),
      message: 'Uncaught exception — shutting down',
      error: err.message
    }));
  }
  // Attempt graceful shutdown
  server.close(() => {
    process.exit(1);
  });
  // Force shutdown after 10s if graceful fails
  setTimeout(() => process.exit(1), 10000).unref();
});
