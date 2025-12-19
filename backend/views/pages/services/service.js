/**
 * Services Page Service
 * Example page created for Phase 2 testing
 */

const appConfig = {
  title: 'Services - My Fastify App',
  pageTitle: 'Our Services',
  description: 'Discover what we offer',
  services: [
    { name: 'Web Development', icon: '🌐' },
    { name: 'Mobile Apps', icon: '📱' },
    { name: 'Consulting', icon: '💡' },
  ],
};

export default {
  url: '/services',
  method: 'GET',
  async handler(request, reply) {
    try {
      return reply.render('pages/services/index.html', {
        ...appConfig,
        pageName: 'services',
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

export { appConfig };
