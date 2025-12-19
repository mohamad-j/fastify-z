/**
 * Main Page Service
 * Demonstrates how to pass data from backend to frontend (Nunjucks template + Vue component)
 * 
 * Data Flow:
 * 1. service.js defines data in appConfig
 * 2. handler() passes data to Nunjucks template
 * 3. Nunjucks template (index.html) renders server-side data and passes it to Vue
 * 4. Vue component (index.vue) receives data via window.__PAGE_DATA__
 */

const appConfig = {
  title: 'Home - My Fastify App asdasd',
  pageTitle: '🚀 Welcome to Our Amazing App asdasd',
  leadText: 'Building fast and scalable web applications with Fastify and Vue',
  features: [
    {
      title: '⚡ High Performance',
      description: 'Blazing fast response times with Fastify\'s optimized architecture and minimal overhead.',
    },
    {
      title: '🎨 Modern Frontend zasdasd',
      description: 'Interactive UI with Vue 3 Composition API and Vite hot-reloading for instant feedback.',
    },
    {
      title: '🔒 Secure by Default',
      description: 'Built-in security features and best practices to protect your application and data.',
    }
  ],
  metadata: {
    author: 'Your Team',
    version: '1.0.0',
    lastUpdated: new Date().toISOString(),
  }
};

/**
 * Page route handler
 * Auto-discovered and registered by routes-loader plugin
 */
export default {
  url: '/',
  method: 'GET',
  async handler(request, reply) {
    try {
      // Example: Fetch additional data from services
      // const userData = await this.di.UserService.getCurrentUser();
      // const stats = await this.di.StatsService.getPageStats();

      // Pass data to Nunjucks template
      return reply.render('pages/main/index.html', {
        ...appConfig,
        pageName: 'main test',
        // Convert to JSON for Vue to consume via window.__PAGE_DATA__
        pageProps: JSON.stringify(appConfig),
        // You can also pass individual values for Nunjucks rendering
        featureCount: appConfig.features.length,
      });
    } catch (error) {
      this.log.error(error);
      return reply.status(500).render('pages/error/index.html', {
        error: 'Failed to load page',
      });
    }
  },
};

// Export config for backwards compatibility
export { appConfig };