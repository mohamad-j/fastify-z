/**
 * Dev Metrics API Route
 * Provides development metrics and monitoring data
 * Only available in development mode
 */

export default async function (app, options) {
  // Only register routes in development
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  /**
   * GET /api/dev/metrics
   * Returns current development metrics
   */
  app.get('/api/dev/metrics', async (request, reply) => {
    const metrics = app.getDevMetrics();
    return metrics;
  });

  /**
   * GET /api/dev/requests
   * Returns last requests log
   */
  app.get('/api/dev/requests', async (request, reply) => {
    const limit = parseInt(request.query.limit) || 20;
    const metrics = app.getDevMetrics();

    return {
      total: metrics.totalRequests,
      requests: metrics.lastRequests.slice(-limit),
    };
  });

  /**
   * GET /api/dev/api-calls
   * Returns last API calls
   */
  app.get('/api/dev/api-calls', async (request, reply) => {
    const limit = parseInt(request.query.limit) || 20;
    const metrics = app.getDevMetrics();

    return {
      total: metrics.totalApiCalls,
      apiCalls: metrics.apiCalls.slice(-limit),
    };
  });

  /**
   * GET /api/dev/stats
   * Returns high-level statistics
   */
  app.get('/api/dev/stats', async (request, reply) => {
    const metrics = app.getDevMetrics();

    // Calculate slowest endpoint
    const slowestEndpoint = metrics.lastRequests.reduce(
      (slowest, req) =>
        req.duration > slowest.duration ? req : slowest,
      { url: 'N/A', duration: 0 }
    );

    // Calculate most used endpoint
    const endpointCounts = {};
    metrics.lastRequests.forEach((req) => {
      endpointCounts[req.url] = (endpointCounts[req.url] || 0) + 1;
    });
    const mostUsed = Object.entries(endpointCounts).sort(
      ([, a], [, b]) => b - a
    )[0] || ['N/A', 0];

    // Calculate error rate
    const errors = metrics.lastRequests.filter((req) => req.status >= 400);
    const errorRate =
      metrics.totalRequests > 0
        ? Math.round((errors.length / metrics.totalRequests) * 100)
        : 0;

    return {
      totalRequests: metrics.totalRequests,
      totalApiCalls: metrics.totalApiCalls,
      avgResponseTime: metrics.avgResponseTime,
      errorRate: `${errorRate}%`,
      slowestEndpoint: {
        url: slowestEndpoint.url,
        duration: slowestEndpoint.duration,
      },
      mostUsedEndpoint: {
        url: mostUsed[0],
        calls: mostUsed[1],
      },
      uptime: metrics.uptime,
      startedAt: metrics.startedAt,
    };
  });

  /**
   * POST /api/dev/reset
   * Reset metrics
   */
  app.post('/api/dev/reset', async (request, reply) => {
    app.resetDevMetrics();
    return {
      success: true,
      message: 'Metrics reset successfully',
    };
  });
}
