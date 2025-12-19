import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'url';
import vue from '@vitejs/plugin-vue';

// Extract custom arguments from process.argv
const hasVueJsArg = process.env.npm_config_vue;

import fs from 'fs';
import path from 'path';
import nunjucks from 'nunjucks';

// Plugin to build and copy templates and layouts
const buildTemplatesPlugin = (currentPage) => {
  return {
    name: 'build-templates',
    writeBundle() {
      console.log(`🏗️  Building templates for page: ${currentPage}...`);
      
      // Copy layouts
      copyLayouts();
      
      // Copy page template
      copyPageTemplate(currentPage);
    }
  };
};

function copyLayouts() {
  const srcLayoutsDir = path.join(process.cwd(), 'src/layouts');
  const destLayoutsDir = path.join(process.cwd(), 'backend/views/layouts');
  
  console.log(`📁 Copying layouts...`);
  
  try {
    // Ensure destination directory exists
    if (!fs.existsSync(destLayoutsDir)) {
      fs.mkdirSync(destLayoutsDir, { recursive: true });
    }
    
    // Copy all layout files
    if (fs.existsSync(srcLayoutsDir)) {
      const layoutFiles = fs.readdirSync(srcLayoutsDir);
      layoutFiles.forEach(file => {
        const srcPath = path.join(srcLayoutsDir, file);
        const destPath = path.join(destLayoutsDir, file);
        
        if (fs.statSync(srcPath).isFile()) {
          const content = fs.readFileSync(srcPath, 'utf-8');
          fs.writeFileSync(destPath, content, 'utf-8');
          console.log(`✅ Copied layout: ${file}`);
        }
      });
    }
  } catch (error) {
    console.error(`❌ Error copying layouts:`, error);
  }
}

function copyPageTemplate(currentPage) {
  const srcPath = path.join(process.cwd(), 'src/pages', currentPage, 'index.html');
  
  // Copy to both public (for serving) and views (for backend access)
  const publicDestDir = path.join(process.cwd(), 'backend/public/pages', currentPage);
  const viewsDestDir = path.join(process.cwd(), 'backend/views/pages', currentPage);
  
  const publicDestPath = path.join(publicDestDir, 'index.html');
  const viewsDestPath = path.join(viewsDestDir, 'index.html');
  
  console.log(`📄 Copying page template: ${currentPage}`);
  console.log(`Source: ${srcPath}`);
  
  try {
    if (fs.existsSync(srcPath)) {
      const htmlContent = fs.readFileSync(srcPath, 'utf-8');
      
      // Ensure destination directories exist
      if (!fs.existsSync(publicDestDir)) {
        fs.mkdirSync(publicDestDir, { recursive: true });
      }
      if (!fs.existsSync(viewsDestDir)) {
        fs.mkdirSync(viewsDestDir, { recursive: true });
      }
      
      // Copy to both locations
      fs.writeFileSync(publicDestPath, htmlContent, 'utf-8');
      fs.writeFileSync(viewsDestPath, htmlContent, 'utf-8');
      
      console.log(`✅ Template copied to: public/pages/${currentPage}/index.html`);
      console.log(`✅ Template copied to: views/pages/${currentPage}/index.html`);
    } else {
      console.warn(`⚠️  Source template not found: ${srcPath}`);
    }
  } catch (error) {
    console.error(`❌ Error copying page template:`, error);
  }
}

// Nunjucks Integration Plugin for Development
const nunjucksIntegrationPlugin = (currentPage) => {
  return {
    name: 'nunjucks-integration',
    closeBundle() {
      // This runs after build completes
      console.log('🎉 Build completed! Running post-build tasks...');
      runAfterBuild();
    },
    configureServer(server) {
      console.log(`🔗 Integrating Vite dev server with Nunjucks for page: ${currentPage}...`);
      
      // Add middleware to process Nunjucks templates
      server.middlewares.use('/', async (req, res, next) => {
        const url = req.url;
        
        // Handle the main index.html request
        if (url === '/' || url === '/index.html') {
          try {
            // Process the index.html (Nunjucks template) for the current page
            const html = await processNunjucksHTML(currentPage, server);
            
            res.setHeader('Content-Type', 'text/html');
            res.statusCode = 200;
            res.end(html);
            return;
          } catch (error) {
            console.error('Error processing Nunjucks template:', error);
            return next();
          }
        }
        
        next();
      });

      // Middleware to serve files from backend/public folder
      server.middlewares.use('/public', (req, res, next) => {
        const publicPath = path.join(process.cwd(), 'backend/public');
        const requestedFile = req.url.replace(/^\//, ''); // Remove leading slash
        const filePath = path.join(publicPath, requestedFile);
        
        console.log(`Public file requested: ${req.url}`);
        console.log(`Looking for file at: ${filePath}`);
        
        // Check if file exists
        if (fs.existsSync(filePath)) {
          const stats = fs.statSync(filePath);
          
          if (stats.isFile()) {
            // Determine content type based on file extension
            const ext = path.extname(filePath).toLowerCase();
            const contentTypes = {
              '.js': 'application/javascript',
              '.css': 'text/css',
              '.html': 'text/html',
              '.json': 'application/json',
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.gif': 'image/gif',
              '.svg': 'image/svg+xml',
              '.ico': 'image/x-icon',
              '.woff': 'font/woff',
              '.woff2': 'font/woff2',
              '.ttf': 'font/ttf',
              '.eot': 'application/vnd.ms-fontobject'
            };
            
            const contentType = contentTypes[ext] || 'application/octet-stream';
            
            // Read and serve the file
            try {
              const fileContent = fs.readFileSync(filePath);
              res.setHeader('Content-Type', contentType);
              res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 year cache for assets
              res.statusCode = 200;
              res.end(fileContent);
              console.log(`✅ Served public file: ${requestedFile}`);
              return;
            } catch (error) {
              console.error(`Error reading file ${filePath}:`, error);
              res.statusCode = 500;
              res.end('Internal Server Error');
              return;
            }
          }
        }
        
        // File not found, continue to next middleware
        console.log(`❌ Public file not found: ${requestedFile}`);
        next();
      });

      // Additional middleware for handling various public asset patterns
      server.middlewares.use('/', (req, res, next) => {
        const url = req.url;
        
        // Handle different asset patterns that might be used in templates
        const publicPatterns = [
          /^\/css\//,           // /css/main.css
          /^\/js\//,            // /js/main.js
          /^\/images\//,        // /images/logo.png
          /^\/fonts\//,         // /fonts/font.woff
          /^\/assets\//,        // /assets/file.ext
        ];
        
        const shouldServeFromPublic = publicPatterns.some(pattern => pattern.test(url));
        
        if (shouldServeFromPublic) {
          const publicPath = path.join(process.cwd(), 'backend/public');
          const filePath = path.join(publicPath, url);
          
          console.log(`Asset requested: ${url}`);
          console.log(`Looking for asset at: ${filePath}`);
          
          if (fs.existsSync(filePath)) {
            const stats = fs.statSync(filePath);
            
            if (stats.isFile()) {
              const ext = path.extname(filePath).toLowerCase();
              const contentTypes = {
                '.js': 'application/javascript',
                '.css': 'text/css',
                '.html': 'text/html',
                '.json': 'application/json',
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.gif': 'image/gif',
                '.svg': 'image/svg+xml',
                '.ico': 'image/x-icon',
                '.woff': 'font/woff',
                '.woff2': 'font/woff2',
                '.ttf': 'font/ttf',
                '.eot': 'application/vnd.ms-fontobject'
              };
              
              const contentType = contentTypes[ext] || 'application/octet-stream';
              
              try {
                const fileContent = fs.readFileSync(filePath);
                res.setHeader('Content-Type', contentType);
                res.setHeader('Cache-Control', 'public, max-age=31536000');
                res.statusCode = 200;
                res.end(fileContent);
                console.log(`✅ Served asset: ${url}`);
                return;
              } catch (error) {
                console.error(`Error reading asset ${filePath}:`, error);
              }
            }
          }
          
          console.log(`❌ Asset not found: ${url}`);
        }
        
        next();
      });
      
      // Run function when dev server starts
      setTimeout(() => {
        console.log(`🚀 Dev server is ready with Nunjucks integration for page: ${currentPage}!`);
        runAfterDevStart();
      }, 100);
    }
  }
};

// Process Nunjucks HTML template during development
async function processNunjucksHTML(pageName, viteServer) {
  // Configure Nunjucks environment
  const viewsPath = path.join(process.cwd(), 'backend/views');
  const env = nunjucks.configure(viewsPath, {
    autoescape: true,
    watch: true,
    noCache: true
  });
  
  // Add development globals
  env.addGlobal('appName', 'My Fastify App');
  env.addGlobal('year', new Date().getFullYear());
  env.addGlobal('view_public_path', `pages/${pageName}`);
  env.addGlobal('isDevelopment', true);
  env.addGlobal('renderMainScript', () => {
    // In development, return empty string to avoid loading static main.js
    return '';
  });
  
  env.addGlobal('renderMainCSS', () => {
    // In development, CSS is handled by Vite through JS imports
    return '';
  });
  
  // Development versions of renderScripts and renderStyles
  env.addGlobal('renderScripts', (p_path) => {
    console.log(`Rendering scripts for path: ${p_path}`);
    // In development, return Vite's dev script and the entry point
    const entryPath = `/index.js`; // Since root is now backend/views/pages/{page}
    return `
      <script type="module" src="/@vite/client"></script>
      <script type="module" src="${entryPath}"></script>
    `;
  });
  
  env.addGlobal('renderStyles', (p_path) => {
    // Vite handles CSS imports automatically in development
    // If you have CSS files in the page folder, they can be imported in index.js
    return '';
  });
  
  // Add custom filters
  env.addFilter('uppercase', (str) => str.toUpperCase());
  
  // Read the index.html file from the source directory  
  const indexHtmlPath = path.join(process.cwd(), 'src/pages', pageName, 'index.html');
  const pageServicesPath = path.join(process.cwd(), 'src/pages', pageName, 'service.js');
  let appConfig = {};
  console.log(`Looking for template at: ${indexHtmlPath}`);
  
  if (fs.existsSync(indexHtmlPath)) {
    // Read the raw HTML content
    const htmlContent = fs.readFileSync(indexHtmlPath, 'utf-8');
    /// IF the sevice file exists
    if ( fs.existsSync( pageServicesPath ) ) {
      const appService = await import( pageServicesPath );
      appConfig = appService.appConfig;
    }
    console.log(`Loaded appConfig from: ${pageServicesPath}`);
    console.log(`appConfig: ${appConfig}`);
    // Process it as a Nunjucks template
    return new Promise((resolve, reject) => {
      env.renderString(htmlContent, appConfig, (err, html) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(html);
      });
    });
  } else {
    // If no index.html exists, create a basic one
    const basicTemplate = `<!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>{{ appName }} - ${pageName}</title>
      </head>
      <body>
          <h1>Welcome to ${pageName} page</h1>
          <p>This page is served by Vite with Nunjucks integration.</p>
          
          {{ renderScripts(view_public_path) | safe }}
      </body>
      </html>`;
    
    return new Promise((resolve, reject) => {
      env.renderString(basicTemplate, {}, (err, html) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(html);
      });
    });
  }
}

// Your custom functions
function runAfterBuild() {
  console.log('Executing post-build tasks...');
  // Add your post-build logic here
}

function runAfterDevStart() {
  console.log('Executing post-dev-start tasks...');
  // Add your post-dev-start logic here
}

// Auto-discover pages from src/pages directory
function discoverPages() {
  const pagesDir = path.join(process.cwd(), 'src/pages');
  const pages = {};
  
  if (fs.existsSync(pagesDir)) {
    const entries = fs.readdirSync(pagesDir, { withFileTypes: true });
    entries.forEach(entry => {
      if (entry.isDirectory()) {
        const pageName = entry.name;
        const mainJsPath = path.join(pagesDir, pageName, 'main.js');
        if (fs.existsSync(mainJsPath)) {
          pages[pageName] = path.resolve(mainJsPath);
        }
      }
    });
  }
  
  return pages;
}

const singlePageMode = process.env.npm_config_page;
const currentPage = singlePageMode || 'main';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // Check if building a library
  const libMode = process.env.VITE_LIB_MODE === 'true';
  const libName = process.env.VITE_LIB_NAME;
  
  if (libMode && libName) {
    // Library build configuration
    const libEntryPath = path.resolve(__dirname, `src/libs/${libName}/index.js`);
    
    return {
      plugins: [vue()],
      root: 'src',
      
      build: {
        outDir: path.join(process.cwd(), `backend/public/libs/${libName}`),
        lib: {
          entry: libEntryPath,
          name: libName.charAt(0).toUpperCase() + libName.slice(1), // Capitalize first letter
          formats: ['es', 'umd']
        },
        minify: true,
        target: 'es2015',
        rollupOptions: {
          // Externalize Vue for libraries
          external: ['vue'],
          output: [
            {
              format: 'es',
              entryFileNames: 'js/[name].es.js',
              chunkFileNames: 'js/[name]-[hash].es.js',
              assetFileNames: 'assets/[name]-[hash][extname]'
            },
            {
              format: 'umd',
              name: libName.charAt(0).toUpperCase() + libName.slice(1),
              entryFileNames: 'js/[name].umd.js',
              chunkFileNames: 'js/[name]-[hash].umd.js',
              assetFileNames: 'assets/[name]-[hash][extname]',
              globals: {
                vue: 'Vue'
              }
            }
          ]
        }
      },
      
      resolve: {
        alias: {
          '@': fileURLToPath(new URL('./src', import.meta.url)),
          '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
          '~': fileURLToPath(new URL('./node_modules', import.meta.url))
        },
        extensions: ['.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
      }
    };
  }

  // Auto-discover all pages
  const discoveredPages = discoverPages();
  const multiEntryConfig = discoveredPages;

  // In development, always use multi-entry to serve all pages
  // In production with npm_config_page, use single-page mode
  const isDev = command === 'serve';
  const useMultiEntry = isDev || !singlePageMode;

  const config = {
    plugins: [
      vue(),
      nunjucksIntegrationPlugin(currentPage),
      buildTemplatesPlugin(currentPage)
    ],
    
    // In development, use multi-entry at src root
    // In production single-page mode, use that page's directory
    root: singlePageMode && !isDev ? `src/pages/${currentPage}` : 'src',
    
    server: {
      port: 5173,
      host: true,
      hmr: {
        protocol: 'ws',
        host: 'localhost',
        port: 5173,
      },
      fs: {
        // Allow serving files from the entire project
        allow: ['..', '../..']
      }
    },
    
    build: {
      outDir: path.join(process.cwd(), 'backend/public'),
      
      minify: true,
      emptyOutDir: true,
      target: 'es2015',
      manifest: true,
      
      rollupOptions: {
        input: useMultiEntry
          ? multiEntryConfig
          : path.resolve(__dirname, `src/pages/${currentPage}/main.js`),
        
        output: {
          // Organize output: each page has its own folder with js/ and assets/ subdirectories
          entryFileNames: useMultiEntry
            ? 'pages/[name]/js/[name]-[hash].js'
            : 'pages/[name]/js/[name]-[hash].js',
          
          chunkFileNames: 'assets/chunks/[name]-[hash].js',
          
          assetFileNames: 'pages/[name]/assets/[name]-[hash][extname]',
        },
      },
    },
    
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
        '~': fileURLToPath(new URL('./node_modules', import.meta.url))
      },
      extensions: ['.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
    }
  };
  
  return config;
});