/**
 * Routes Loader Plugin
 * Automatically discovers and registers pages from backend/views/pages/ directory
 * Includes file watcher for development mode
 */

import fp from 'fastify-plugin';
import { promises as fs } from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pagesDir = path.join(__dirname, '..', 'views', 'pages');

/**
 * Validate page service configuration
 * @param {Object} config - Page configuration object
 * @param {string} pageName - Name of the page
 * @throws {Error} If configuration is invalid
 */
function validatePageConfig(config, pageName) {
  if (!config.handler || typeof config.handler !== 'function') {
    throw new Error(`Page ${pageName}: Missing or invalid handler`);
  }
  if (!config.url) {
    throw new Error(`Page ${pageName}: Missing URL`);
  }
  if (config.method && !['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(config.method)) {
    throw new Error(`Page ${pageName}: Invalid HTTP method`);
  }
  return true;
}

/**
 * Load and validate a page service file
 * @param {string} filePath - Path to service.js file
 * @param {string} pageName - Name of the page
 * @returns {Promise<Object|null>} - Page configuration or null if invalid
 */
async function loadPageService(filePath, pageName) {
  try {
    const module = await import(`file://${filePath}`);
    const config = module.default || module;
    
    validatePageConfig(config, pageName);
    
    return {
      pageName,
      ...config,
      method: config.method || 'GET',
    };
  } catch (error) {
    console.error(`❌ Failed to load page service for ${pageName}:`, error.message);
    return null;
  }
}

/**
 * Discover all available pages
 * @returns {Promise<Array>} - Array of page configurations
 */
async function discoverPages() {
  const pages = [];
  try {
    const entries = await fs.readdir(pagesDir, { withFileTypes: true });
    
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      
      const servicePath = path.join(pagesDir, entry.name, 'service.js');
      try {
        await fs.access(servicePath);
        const pageConfig = await loadPageService(servicePath, entry.name);
        if (pageConfig) pages.push(pageConfig);
      } catch {
        // service.js doesn't exist or isn't readable - skip this directory
      }
    }
  } catch (error) {
    console.error('❌ Error discovering pages:', error.message);
  }
  
  return pages;
}

/**
 * Register a page as a Fastify route
 * @param {Object} fastify - Fastify instance
 * @param {Object} pageConfig - Page configuration
 */
function registerPage(fastify, pageConfig) {
  const { method, url, handler, schema, preHandler, pageName } = pageConfig;
  
  const routeOptions = {
    ...( schema && { schema }),
    ...( preHandler && { preHandler }),
  };

  fastify[method.toLowerCase()](url, routeOptions, handler);
  console.log(`  ✅ ${method.padEnd(6)} ${url.padEnd(20)} → ${pageName}`);
}

/**
 * Main plugin function
 */
export default fp(async function routesLoaderPlugin(fastify, options) {
  console.log('\n🔍 Discovering pages from backend/views/pages/...');
  
  const pages = await discoverPages();
  
  if (pages.length === 0) {
    console.log('  ⚠️  No pages discovered');
  } else {
    // Register discovered pages
    for (const pageConfig of pages) {
      registerPage(fastify, pageConfig);
    }
  }

  // Watch for new pages in development
  if (process.env.NODE_ENV !== 'production') {
    const watcher = chokidar.watch(`${pagesDir}/*/service.js`, {
      ignored: /(^|[\/\\])\.|node_modules/,
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 100 },
    });

    watcher.on('add', async (filePath) => {
      const pageName = path.basename(path.dirname(filePath));
      console.log(`\n📝 New page detected: ${pageName}`);
      
      const pageConfig = await loadPageService(filePath, pageName);
      if (pageConfig) {
        registerPage(fastify, pageConfig);
      }
    });

    watcher.on('change', async (filePath) => {
      const pageName = path.basename(path.dirname(filePath));
      console.log(`\n🔄 Page service changed: ${pageName}`);
      console.log('   💡 Tip: Restart server to reload page configuration');
    });

    // Cleanup on shutdown
    fastify.addHook('onClose', async () => {
      await watcher.close();
      console.log('\n🛑 Routes watcher closed');
    });
  }

  console.log(`\n✅ Routes loader initialized (${pages.length} pages discovered)\n`);
});
