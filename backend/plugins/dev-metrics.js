/**
 * Dev Metrics Plugin
 * Manages metrics collection and provides metrics interface
 * Only active in development mode
 */

import fp from 'fastify-plugin';

export default fp(async function (app, opts) {
  // Only initialize in development mode
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  // Initialize metrics object
  app.decorate('devMetrics', {
    requests: [],
    apiCalls: [],
    totalRequests: 0,
    totalApiCalls: 0,
    avgResponseTime: 0,
    lastRequests: [],
    startedAt: new Date().toISOString(),
    uptime: 0,
  });

  // Register hook to track requests
  app.addHook('onSend', async (request, reply, payload) => {
    const url = request.url;
    const method = request.method;
    const ip = request.ip;
    const duration = Date.now() - (request.startTime || Date.now());
    const isApiCall = url.startsWith('/api');

    // Skip tracking for WebSocket upgrades and dev-reload
    if (url.includes('__dev__') || url.includes('dev-reload')) {
      return payload;
    }

    const requestInfo = {
      method,
      url,
      status: reply.statusCode,
      duration,
      ip,
      timestamp: new Date().toISOString(),
      userAgent: request.headers['user-agent'] || 'unknown',
    };

    // Update metrics
    app.devMetrics.totalRequests++;
    app.devMetrics.lastRequests.push(requestInfo);

    // Keep only last 50 requests
    if (app.devMetrics.lastRequests.length > 50) {
      app.devMetrics.lastRequests.shift();
    }

    if (isApiCall) {
      app.devMetrics.totalApiCalls++;
      app.devMetrics.apiCalls.push(requestInfo);

      // Keep only last 20 API calls
      if (app.devMetrics.apiCalls.length > 20) {
        app.devMetrics.apiCalls.shift();
      }
    }

    // Calculate average response time
    const allRequests = app.devMetrics.lastRequests;
    const totalDuration = allRequests.reduce((sum, req) => sum + req.duration, 0);
    app.devMetrics.avgResponseTime = Math.round(totalDuration / allRequests.length);

    // Log request
    const statusEmoji =
      reply.statusCode >= 500
        ? '❌'
        : reply.statusCode >= 400
          ? '⚠️'
          : reply.statusCode >= 300
            ? '📍'
            : '✅';

    console.log(`${statusEmoji} ${method} ${url} - ${reply.statusCode} (${duration}ms)`);

    return payload;
  });

  // Decorate app with method to get metrics
  app.decorate('getDevMetrics', function () {
    const now = new Date();
    const started = new Date(this.devMetrics.startedAt);
    const uptime = Math.floor((now - started) / 1000);

    return {
      ...this.devMetrics,
      uptime,
      timestamp: now.toISOString(),
      status: 'ok',
    };
  });

  // Decorate app with method to reset metrics
  app.decorate('resetDevMetrics', function () {
    this.devMetrics = {
      requests: [],
      apiCalls: [],
      totalRequests: 0,
      totalApiCalls: 0,
      avgResponseTime: 0,
      lastRequests: [],
      startedAt: new Date().toISOString(),
      uptime: 0,
    };
  });

  console.log('✅ Dev Metrics plugin registered');
});

