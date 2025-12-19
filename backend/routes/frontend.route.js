/**
 * Frontend Routes
 * Legacy dispatcher setup (page routes are now auto-loaded by routes-loader plugin)
 */

import dispatcher from '../plugins/dispatcher.js';

export default async function (app, options) {
  const users = {};

  // Setup dispatcher subscription for user updates
  app.dispatcher.subscribe('frontend:users', (user) => {
    if (user?.id) {
      users[user.id] = user;
      app.log.info(`User updated: ${user.id}`);
    }
  });

  // Note: Page routes (/, /contact, /about) are now auto-discovered and registered
  // by the routes-loader plugin in backend/plugins/routes-loader.js
  // This keeps frontend.route.js clean and focused on app-level setup only.
}
