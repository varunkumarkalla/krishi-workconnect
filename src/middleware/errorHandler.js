// Centralized error handling middleware
function errorHandler(err, req, res, next) {
  console.error('[ServerError]', {
    method: req.method,
    path: req.path,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });

  const statusCode = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  res.status(statusCode).json({
    success: false,
    error: isProduction && statusCode === 500 ? 'An internal server error occurred.' : err.message || 'Unknown server error',
    ...(isProduction ? {} : { stack: err.stack })
  });
}

// 404 handler for unmatched API routes
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `API route not found: ${req.method} ${req.originalUrl}`
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
