/**
 * Error Handler Utility
 * Provides centralized error handling and logging
 */

/**
 * Log error with context
 * @param {Error} error - Error object
 * @param {Object} context - Additional context
 */
export function logError(error, context = {}) {
  const errorInfo = {
    message: error.message || 'Unknown error',
    stack: error.stack,
    timestamp: new Date().toISOString(),
    context,
  };

  console.error('[ERROR]', errorInfo);
  
  // In production, you might send to error tracking service
  if (import.meta.env.PROD) {
    // Example: sendToErrorTrackingService(errorInfo);
  }

  return errorInfo;
}

/**
 * Handle API errors
 * @param {any} error - Error object from API call
 * @param {string} fallbackMessage - Fallback error message
 * @returns {Object} - Normalized error object
 */
export function handleApiError(error, fallbackMessage = 'An error occurred') {
  let normalizedError = {
    message: fallbackMessage,
    status: null,
    data: null,
    isNetworkError: false,
    isValidationError: false,
  };

  if (error instanceof TypeError) {
    // Network error
    normalizedError.isNetworkError = true;
    normalizedError.message = 'Network error: Unable to reach server';
  } else if (error.status === 400) {
    // Validation error
    normalizedError.isValidationError = true;
    normalizedError.message = error.data?.message || 'Invalid request';
    normalizedError.data = error.data?.errors;
  } else if (error.status === 401) {
    // Unauthorized
    normalizedError.message = 'Authentication required';
  } else if (error.status === 403) {
    // Forbidden
    normalizedError.message = 'Access denied';
  } else if (error.status === 404) {
    // Not found
    normalizedError.message = 'Resource not found';
  } else if (error.status === 500) {
    // Server error
    normalizedError.message = 'Server error: Please try again later';
  } else if (error.message) {
    normalizedError.message = error.message;
  }

  normalizedError.status = error.status;

  logError(error, { type: 'api_error', normalized: normalizedError });

  return normalizedError;
}

/**
 * Format error for display
 * @param {Object} error - Error object
 * @returns {string} - User-friendly error message
 */
export function formatErrorMessage(error) {
  if (typeof error === 'string') {
    return error;
  }

  if (error.message) {
    return error.message;
  }

  if (Array.isArray(error.data?.errors)) {
    return error.data.errors[0]?.message || 'Validation error';
  }

  return 'An unexpected error occurred';
}

export default {
  logError,
  handleApiError,
  formatErrorMessage,
};
