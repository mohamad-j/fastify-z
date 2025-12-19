import fp from 'fastify-plugin';
import nunjucks from 'nunjucks';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

export default fp(async function (fastify, options) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const isDev = process.env.NODE_ENV !== 'production';
  
  console.log(`🔧 Nunjucks Plugin - NODE_ENV: ${process.env.NODE_ENV}, isDev: ${isDev}`);
  
  // Default options that can be overridden with app-level configuration
  const config = {
    viewsFolder: path.join(__dirname, '..', 'views'),
    autoescape: true,
    watch: false, // Disable watch to prevent memory leaks
    noCache: isDev, // Disable cache in development
    globals: {
      appName: 'My Fastify App',
      year: new Date().getFullYear(),
      isDev: isDev,
      renderScripts:( p_path )=>{
        // In development, render Vite dev server scripts
        if (isDev) {
          // Extract page name from path like 'pages/main' -> 'main'
          const pageName = p_path.split('/').pop() || 'main';
          // In dev mode with multi-entry, Vite root is 'src', so path is /pages/pageName/main.js
          return `
<!-- Vite dev server - multi-entry mode -->
<script type="module">
  import('http://localhost:5173/pages/${pageName}/main.js').catch(err => {
    console.error('Failed to load Vue app:', err);
  });
</script>
          `.trim();
        }
        
        // In production, check for built JS files in backend/public/pages/[pageName]/js/
        const pageName = p_path.split('/').pop() || 'main';
        const jsPath = path.join(__dirname, '..', 'public', 'pages', pageName, 'js');
        
        console.log(`📄 Looking for JS in: ${jsPath}`);
        
        if (fs.existsSync(jsPath)) {
          const files = fs.readdirSync(jsPath);
          const jsFiles = files.filter(file => file.endsWith('.js'));
          
          console.log(`✅ Found ${jsFiles.length} JS file(s) for ${pageName}:`, jsFiles);
          
          if (jsFiles.length > 0) {
            return jsFiles.map(file => `<script type="module" src="/public/pages/${pageName}/js/${file}"></script>`).join('\n');
          }
        } else {
          console.log(`❌ JS path does not exist: ${jsPath}`);
        }
        return '';
      },
      renderStyles:( p_path )=>{
        // In development, CSS is handled by Vite through JS imports
        if (isDev) {
          return '';
        }
        
        // In production, check for built CSS files in backend/public/pages/[pageName]/assets/
        const pageName = p_path.split('/').pop() || 'main';
        const assetsPath = path.join(__dirname, '..', 'public', 'pages', pageName, 'assets');
        
        console.log(`🎨 Looking for CSS in: ${assetsPath}`);
        
        if (fs.existsSync(assetsPath)) {
          const files = fs.readdirSync(assetsPath);
          // Find CSS files
          const cssFiles = files.filter(file => file.endsWith('.css'));
          
          console.log(`🎨 Found ${cssFiles.length} CSS file(s) for ${pageName}:`, cssFiles);
          
          if (cssFiles.length > 0) {
            return cssFiles.map(file => `<link rel="stylesheet" href="/public/pages/${pageName}/assets/${file}">`).join('\n');
          }
        } else {
          console.log(`❌ Assets path does not exist: ${assetsPath}`);
        }
        return '';
      }
    },
    filters: {
      uppercase: (str) => str.toUpperCase()
    },
    ...options
  };

  // Configure Nunjucks environment
  const env = nunjucks.configure(config.viewsFolder, {
    autoescape: config.autoescape,
    watch: config.watch,
    noCache: config.noCache
  });

  // Add custom globals
  Object.entries(config.globals).forEach(([key, value]) => {
    env.addGlobal(key, value);
  });

  // Add custom filters
  Object.entries(config.filters).forEach(([key, value]) => {
    env.addFilter(key, value);
  });

  fastify.addHook('onRequest', async (request, reply) => {
    if( !/[a-z]*\.(.*)/.test(request.raw.url) ) {
      const view_public_path = ( request.raw.url === '/' ) ? 'pages/main' : 'pages/'+request.raw.url;
      env.addGlobal('view_public_path', view_public_path);
    }
  });

  // Decorate fastify with render function
  fastify.decorateReply('render', function(template, data = {}) {
    const self = this;
    
    return new Promise((resolve, reject) => {
      env.render(template, { ...data, request: self.request }, (err, html) => {
        if (err) {
          reject(err);
          return;
        }
        
        self.header('Content-Type', 'text/html; charset=utf-8');
        self.send(html);
        resolve();
      });
    });
  });

  // Add view helper function to fastify instance
  fastify.decorate('view', function(template, data) {
    return new Promise((resolve, reject) => {
      env.render(template, data, (err, html) => {
        if (err) {
          reject(err);
          return;
        }
        
        resolve(html);
      });
    });
  });
  
}, { name: 'nunjucks' });