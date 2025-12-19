/**
 * About Page Service
 * Handles the about page route
 * Example: This page demonstrates auto-discovery of new pages
 */

const appConfig = {
  title: 'About Us - My Fastify App',
  pageTitle: 'About Our Company',
  description: 'Learn about our team and mission',
  team: [
    {
      name: 'Alice Johnson',
      role: 'CEO & Founder',
      bio: 'Passionate about building scalable web applications',
    },
    {
      name: 'Bob Smith',
      role: 'CTO',
      bio: 'Expert in modern web technologies and architecture',
    },
    {
      name: 'Charlie Davis',
      role: 'Lead Designer',
      bio: 'Creating beautiful and intuitive user experiences',
    },
  ],
};

/**
 * Page route handler
 * Auto-discovered and registered by routes-loader plugin
 */
export default {
  url: '/about',
  method: 'GET',
  async handler(request, reply) {
    try {
      return reply.render('pages/about/index.html', {
        ...appConfig,
        pageName: 'about',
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
