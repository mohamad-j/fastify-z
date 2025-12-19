#!/usr/bin/env node

// Set production environment
process.env.NODE_ENV = 'production';

// Import and start the server
import('./backend/index.js').catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
