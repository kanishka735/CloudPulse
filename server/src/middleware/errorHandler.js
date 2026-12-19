export function errorHandler(error, _request, response, _next) {
  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  let message = error.message;

  if (['MongooseServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError'].includes(error.name)) {
    statusCode = 503;
    message = 'Database is unavailable. Check the server connection and try again.';
  }

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    error.details = Object.values(error.errors).map((fieldError) => ({ field: fieldError.path, message: fieldError.message }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'A supplied value has an invalid format.';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with the supplied unique value already exists.';
  }

  if (['MongooseServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError'].includes(error.name)) {
    statusCode = 503;
    message = 'Database is unavailable. Check the server connection and try again.';
  } else if (statusCode >= 500 && error.name !== 'ApiError') {
    console.error('CloudPulse API error:', error.name ?? 'Error');
    message = 'Internal server error';
  }

  response.status(statusCode).json({
    message,
    ...(error.details ? { details: error.details } : {}),
  });
}
