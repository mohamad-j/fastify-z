/**
 * Dev Middleware
 * Tracks development metrics and API information
 * Only active in development mode
 */

export async function devMiddleware(request, reply) {
  // Store request start time for later calculation
  request.startTime = Date.now();
}

export default devMiddleware;
