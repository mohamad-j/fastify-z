/**
 * Contact Page Service
 * Handles the contact page route
 */

const appConfig = {
  title: 'Contact - My Fastify App',
  pageTitle: 'Get in Touch',
  description: 'Send us a message and we\'ll respond as soon as possible',
  contactEmail: 'hello@example.com',
};

/**
 * Page route handler
 * Auto-discovered and registered by routes-loader plugin
 */
export default {
  url: '/contact',
  method: 'GET',
  async handler(request, reply) {
    try {
      return reply.render('pages/contact/index.html', {
        ...appConfig,
        pageName: 'contact',
        pageProps: JSON.stringify(appConfig),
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