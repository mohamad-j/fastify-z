# Implementation Plan: Frontend Modernization

## 🎯 Architecture Overview: Per-Page Independent Apps

**Key Decision**: Each page is a completely independent frontend application with its own entry point.

```
src/pages/
├── main/
│   ├── main.js          ← Entry point for main page app
│   ├── index.vue        ← Root component
│   ├── api.js           ← Page API calls
│   └── styles.css
├── contact/
│   ├── main.js          ← Entry point for contact page app
│   ├── index.vue        ← Root component
│   ├── api.js           ← Page API calls
│   └── styles.css
└── about/
    ├── main.js          ← Entry point for about page app
    └── ...
```

**Why this architecture?**
- ✅ Each page can use different frameworks (Vue, React, Svelte, vanilla JS)
- ✅ Zero coupling between pages
- ✅ Smaller bundle sizes - only load what you need
- ✅ Scales easily - add new pages without affecting existing ones
- ✅ Perfect for teams - parallel development on different pages
- ✅ Aligns with your current Vite multi-page setup

## Phases Overview

| Phase | Duration | Focus | Complexity |
|-------|----------|-------|-----------|
| Phase 1 | 2-3 days | Foundation & Infrastructure | Medium |
| Phase 2 | 2-3 days | Auto Route Discovery | Medium |
| Phase 3 | 2-3 days | Vite Integration | High |
| Phase 4 | 3-5 days | State Management & Components | Medium |
| Phase 5 | 2-3 days | API Integration | Medium |
| Phase 6 | 2-3 days | Production Build & Optimization | Medium |
| Phase 7 | 1-2 days | Testing & Documentation | Low |

**Total Estimated Duration**: 2-3 weeks

---

## Phase 1: Foundation Setup (Days 1-2)

### Goal
Establish baseline infrastructure and dependencies.

### 1.1 Install Dependencies

```bash
# State management
npm install pinia

# Development utilities
npm install -D vite-plugin-inspect vite-plugin-vue-inspector

# Optional: TypeScript support (recommended)
npm install -D typescript

# Concurrent server running
npm install -D concurrently
```

### 1.2 Update `package.json` Scripts

```json
{
  "scripts": {
    "dev": "node backend/index.js",
    "dev:vite": "vite",
    "dev:full": "concurrently \"npm run dev\" \"npm run dev:vite\"",
    "dev:vite:main": "npm_config_page=main vite",
    "dev:vite:contact": "npm_config_page=contact vite",
    "build": "vite build",
    "build:analyze": "vite build --analyze",
    "preview": "vite preview",
    "start": "node backend/index.js",
    "type-check": "tsc --noEmit"
  }
}
```

### 1.3 Create Configuration Files

#### `.env.example`
```env
# Development
VITE_DEV_SERVER_PORT=5173
VITE_DEV_SERVER_HOST=localhost
API_BASE_URL=http://localhost:3000/api

# Production
VITE_API_BASE_URL=/api
NODE_ENV=development
```

#### `backend/.env` (in .gitignore)
```env
NODE_ENV=development
PORT=3000
LOG_LEVEL=info
VITE_DEV_URL=http://localhost:5173
VITE_PROXY_ENABLED=true
```

### 1.4 Create Utility Files

#### `backend/utils/path-helper.js`
```javascript
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = dirname(__dirname);

export { __filename, __dirname, projectRoot };
```

#### `src/utils/api-client.js`
```javascript
const API_BASE = process.env.VITE_API_BASE_URL || '/api';

class ApiClient {
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = new Error(`API Error: ${response.statusText}`);
      error.status = response.status;
      throw error;
    }

    return response.json();
  }

  get(endpoint, options = {}) {
    return this.request(endpoint, { method: 'GET', ...options });
  }

  post(endpoint, data, options = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    });
  }

  put(endpoint, data, options = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options,
    });
  }

  delete(endpoint, options = {}) {
    return this.request(endpoint, { method: 'DELETE', ...options });
  }
}

export default new ApiClient();
```

### ✅ Phase 1 Checklist
- [ ] Dependencies installed
- [ ] `package.json` scripts updated
- [ ] `.env.example` created
- [ ] Utility files created
- [ ] Test: `npm run dev:full` works (both servers start)

---

## Phase 2: Auto Route Discovery (Days 3-4)

### Goal
Implement automatic page discovery from `backend/views/pages/` directory.

### 2.1 Create Route Auto-Loader Plugin

#### `backend/plugins/routes-loader.js`

This plugin:
1. Scans `backend/views/pages/*/service.js` files
2. Validates route configuration
3. Registers routes with Fastify
4. Watches for new pages in development

```javascript
import fp from 'fastify-plugin';
import { promises as fs } from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pagesDir = path.join(__dirname, '..', 'views', 'pages');

// Validation schema for page service exports
function validatePageConfig(config, pageName) {
  if (!config.handler || typeof config.handler !== 'function') {
    throw new Error(`Page ${pageName}: Missing or invalid handler`);
  }
  if (!config.url) {
    throw new Error(`Page ${pageName}: Missing URL`);
  }
  if (config.method && !['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(config.method)) {
    throw new Error(`Page ${pageName}: Invalid HTTP method`);
  }
  return true;
}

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
    console.error(`Failed to load page service for ${pageName}:`, error.message);
    return null;
  }
}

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
        // service.js doesn't exist or isn't readable
      }
    }
  } catch (error) {
    console.error('Error discovering pages:', error.message);
  }
  
  return pages;
}

function registerPage(fastify, pageConfig) {
  const { method, url, handler, schema, preHandler, pageName } = pageConfig;
  
  const routeOptions = {
    ...( schema && { schema }),
    ...( preHandler && { preHandler }),
  };

  fastify[method.toLowerCase()](url, routeOptions, handler);
  console.log(`✅ Registered route: ${method} ${url} (page: ${pageName})`);
}

export default fp(async function routesLoaderPlugin(fastify, options) {
  console.log('🔍 Discovering pages...');
  
  const pages = await discoverPages();
  
  // Register discovered pages
  for (const pageConfig of pages) {
    registerPage(fastify, pageConfig);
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
      console.log(`📝 New page detected: ${pageName}`);
      
      const pageConfig = await loadPageService(filePath, pageName);
      if (pageConfig) {
        registerPage(fastify, pageConfig);
      }
    });

    watcher.on('change', async (filePath) => {
      const pageName = path.basename(path.dirname(filePath));
      console.log(`🔄 Page service changed: ${pageName} (restart required)`);
    });

    // Cleanup on shutdown
    fastify.addHook('onClose', async () => {
      await watcher.close();
    });
  }

  console.log(`✅ Routes loader initialized (${pages.length} pages discovered)`);
});
```

### 2.2 Update Backend Page Service Files

#### `backend/views/pages/main/service.js`

```javascript
const appConfig = {
  title: 'Home - My Fastify App',
  pageTitle: 'Welcome to Our Amazing App',
  leadText: 'Building fast and scalable web applications with Fastify and Vue',
  features: [
    {
      title: 'High Performance',
      description: 'Blazing fast response times with Fastify\'s optimized architecture.',
    },
    {
      title: 'Modern Frontend',
      description: 'Interactive UI with Vue 3 and Vite hot-reloading.',
    },
    {
      title: 'Dependency Injection',
      description: 'Clean and maintainable code with our custom DI container.',
    },
  ],
};

export default {
  url: '/',
  method: 'GET',
  async handler(request, reply) {
    try {
      // Fetch any additional data if needed
      const userData = null; // Example: await this.di.UserService.getCurrentUser()

      return reply.render('pages/main/index.html', {
        ...appConfig,
        user: userData,
        pageName: 'main',
        pageProps: JSON.stringify({ ...appConfig, user: userData }),
      });
    } catch (error) {
      this.log.error(error);
      return reply.status(500).view('pages/error/index.html', {
        error: 'Failed to load page',
      });
    }
  },
};
```

#### `backend/views/pages/contact/service.js`

```javascript
export default {
  url: '/contact',
  method: 'GET',
  async handler(request, reply) {
    return reply.render('pages/contact/index.html', {
      title: 'Contact Us',
      pageName: 'contact',
      pageProps: JSON.stringify({
        title: 'Contact Us',
        description: 'Get in touch with our team',
      }),
    });
  },
};
```

### 2.3 Create Example Page

#### `backend/views/pages/about/service.js`

```javascript
export default {
  url: '/about',
  method: 'GET',
  async handler(request, reply) {
    const data = {
      title: 'About Us',
      description: 'Learn about our company',
      team: [
        { name: 'Alice', role: 'CEO' },
        { name: 'Bob', role: 'CTO' },
        { name: 'Charlie', role: 'Designer' },
      ],
    };

    return reply.render('pages/about/index.html', {
      ...data,
      pageName: 'about',
      pageProps: JSON.stringify(data),
    });
  },
};
```

#### `backend/views/pages/about/index.html`

```nunjucks
{% extends "layouts/base.html" %}

{% block content %}
<section class="about-hero">
  <h1>{{ title }}</h1>
  <p class="lead">{{ description }}</p>
</section>

<section class="team">
  <h2>Our Team</h2>
  <div class="team-grid">
    {% for member in team %}
      <div class="team-member" id="team-member-{{ loop.index }}">
        <h3>{{ member.name }}</h3>
        <p>{{ member.role }}</p>
      </div>
    {% endfor %}
  </div>
</section>

<div id="app" data-page="about" data-props="{{ pageProps | safe }}"></div>
{% endblock %}

{% block scripts %}
{{ renderScripts(view_public_path) | safe }}
{% endblock %}
```

### 2.4 Update `backend/index.js`

Register the routes loader plugin:

```javascript
import Fastify from 'fastify';
import AutoLoad from '@fastify/autoload';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fastifyStatic from '@fastify/static';
import { container } from './di/container.js';
import { UserService } from './services/user.service.js';
import { RequestContainer } from './di/request-container.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = Fastify({ logger: true });

// Register static file handler
app.register(fastifyStatic, {
  root: join(__dirname, 'public'),
  prefix: '/public/',
  decorateReply: false,
});

// Setup DI container
container.register('UserService', UserService);

app.addHook('onRequest', async (req, reply) => {
  req.di = new RequestContainer(container);
});

// Register plugins (in order)
app.register(AutoLoad, { dir: join(__dirname, 'plugins') });

// Register API routes
app.register(AutoLoad, { dir: join(__dirname, 'routes', 'api') });

// Routes loader must be registered AFTER other routes
app.register(AutoLoad, { dir: join(__dirname, 'routes') });

app.listen({ port: 3000, host: '0.0.0.0' }, (err, address) => {
  if (err) throw err;
  console.log(`🚀 Server ready at ${address}`);
});
```

### ✅ Phase 2 Checklist
- [ ] `backend/plugins/routes-loader.js` created
- [ ] Page service files updated
- [ ] Example `about` page created
- [ ] `chokidar` dependency added for file watching
- [ ] Test: `npm run dev` discovers all pages
- [ ] Test: Add new page → automatically registered
- [ ] Test: Existing routes still work (`main`, `contact`)

---

## Phase 3: Vite Integration (Days 5-7)

### Goal
Integrate Vite for development server and build optimization.

### 3.1 Create Vite Dev Proxy Plugin

#### `backend/plugins/vite-dev.js`

```javascript
import fp from 'fastify-plugin';
import { createServer } from 'vite';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default fp(async function viteDevPlugin(fastify, options) {
  if (process.env.NODE_ENV === 'production') {
    console.log('⏭️  Vite dev disabled in production');
    return;
  }

  const viteConfig = {
    server: {
      middlewareMode: true,
      hmr: {
        protocol: 'ws',
        host: 'localhost',
        port: 5173,
      },
    },
  };

  try {
    const vite = await createServer(viteConfig);

    // Add Vite as middleware
    fastify.use(vite.middlewares);

    // Decorate reply with helper to inject Vite scripts
    fastify.decorateReply('injectViteScripts', function() {
      return `
        <script type="module" src="/@vite/client"></script>
        <script type="module" src="/src/main.js"></script>
      `;
    });

    // Store vite instance for later cleanup
    fastify.addHook('onClose', async () => {
      await vite.close();
      console.log('Vite dev server closed');
    });

    console.log('✅ Vite dev proxy initialized');
  } catch (error) {
    console.error('⚠️  Vite dev initialization failed:', error.message);
    // Continue without Vite dev - fallback to static assets
  }
});
```

### 3.2 Update `backend/plugins/nunjucks.js`

```javascript
import fp from 'fastify-plugin';
import nunjucks from 'nunjucks';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

export default fp(async function (fastify, options) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));

  const config = {
    viewsFolder: path.join(__dirname, '..', 'views'),
    autoescape: true,
    watch: process.env.NODE_ENV !== 'production',
    noCache: process.env.NODE_ENV !== 'production',
    globals: {
      appName: 'My Fastify App',
      year: new Date().getFullYear(),
      isDev: process.env.NODE_ENV !== 'production',
      renderScripts: (p_path) => {
        const scriptsPath = path.join(__dirname, '..', 'public', p_path, 'assets');
        if (fs.existsSync(scriptsPath)) {
          const files = fs.readdirSync(scriptsPath);
          const jsFiles = files.filter(file => file.endsWith('.js'));
          return jsFiles
            .map(file => `<script src="/public/${p_path}/assets/${file}"></script>`)
            .join('\n');
        }
        return '';
      },
      renderStyles: (p_path) => {
        const stylesPath = path.join(__dirname, '..', 'public', p_path, 'assets');
        if (fs.existsSync(stylesPath)) {
          const files = fs.readdirSync(stylesPath);
          const cssFiles = files.filter(file => file.endsWith('.css'));
          return cssFiles
            .map(file => `<link rel="stylesheet" href="/public/${p_path}/assets/${file}">`)
            .join('\n');
        }
        return '';
      },
    },
    filters: {
      uppercase: (str) => str.toUpperCase(),
      json: (obj) => JSON.stringify(obj),
    },
    ...options,
  };

  const env = nunjucks.configure(config.viewsFolder, {
    autoescape: config.autoescape,
    watch: config.watch,
    noCache: config.noCache,
  });

  Object.entries(config.globals).forEach(([key, value]) => {
    env.addGlobal(key, value);
  });

  Object.entries(config.filters).forEach(([key, value]) => {
    env.addFilter(key, value);
  });

  fastify.addHook('onRequest', async (request, reply) => {
    if (!/[a-z]*\..+/.test(request.raw.url)) {
      const view_public_path = request.raw.url === '/' ? 'pages/main' : `pages${request.raw.url}`;
      env.addGlobal('view_public_path', view_public_path);
    }
  });

  fastify.decorateReply('render', function(template, data = {}) {
    const self = this;
    const html = nunjucks.render(template, data);
    self.type('text/html');
    return html;
  });

  console.log('✅ Nunjucks view engine configured');
});
```

### 3.3 Update `vite.config.js`

```javascript
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'url';
import vue from '@vitejs/plugin-vue';
import fs from 'fs';
import path from 'path';

// Get page name from environment
const pageName = process.env.npm_config_page || 'main';

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'copy-templates',
      writeBundle() {
        console.log(`🏗️  Copying templates for page: ${pageName}`);
        copyPageTemplate(pageName);
      },
    },
  ],
  root: 'src',
  base: '/assets/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: path.join(process.cwd(), 'backend/public/assets'),
    emptyOutDir: true,
    manifest: 'manifest.json',
    rollupOptions: {
      input: path.resolve(__dirname, `src/pages/${pageName}/index.vue`),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5173,
    },
  },
});

function copyPageTemplate(pageName) {
  const srcTemplate = path.join(process.cwd(), `src/pages/${pageName}/index.vue`);
  const destTemplate = path.join(
    process.cwd(),
    `backend/views/pages/${pageName}/index.html`
  );

  if (fs.existsSync(srcTemplate)) {
    const content = fs.readFileSync(srcTemplate, 'utf-8');
    const backendDir = path.dirname(destTemplate);
    fs.mkdirSync(backendDir, { recursive: true });
    fs.writeFileSync(destTemplate, content, 'utf-8');
    console.log(`✅ Copied template: ${pageName}`);
  }
}
```

### 3.4 Create Per-Page Entry Points

Each page needs its own Vue app instance entry point:

#### `src/pages/main/main.js` (NEW)

```javascript
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

// Create independent Vue app for this page
const app = createApp(App);
app.use(createPinia());

// Mount to #app element (set by Nunjucks template)
const appElement = document.getElementById('app');
if (appElement) {
  app.mount(appElement);
  console.log('✅ Main page app mounted');
} else {
  console.warn('⚠️  #app element not found');
}
```

#### `src/pages/contact/main.js` (NEW)

```javascript
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

#### `src/pages/about/main.js` (NEW)

```javascript
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

### 3.5 Update vite.config.js for Multi-Entry Build

```javascript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'url';
import path from 'path';
import fs from 'fs';

export default defineConfig({
  plugins: [vue()],
  
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
    },
  },
  
  build: {
    outDir: path.join(process.cwd(), 'backend/public/assets'),
    emptyOutDir: true,
    manifest: true,
    
    rollupOptions: {
      input: {
        // Each page = separate entry point
        main: path.resolve(__dirname, 'src/pages/main/main.js'),
        contact: path.resolve(__dirname, 'src/pages/contact/main.js'),
        about: path.resolve(__dirname, 'src/pages/about/main.js'),
      },
      
      output: {
        // Organize output by page name
        entryFileNames: 'pages/[name]/[name]-[hash].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  
  server: {
    port: 5173,
    strictPort: false,
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5173,
    },
  },
});
```

**Build Output**:
```
backend/public/assets/
├── pages/
│   ├── main/
│   │   └── main-a1b2c3d4.js
│   ├── contact/
│   │   └── contact-e5f6g7h8.js
│   └── about/
│       └── about-i9j0k1l2.js
├── chunks/
│   ├── shared-j3k4l5m6.js   # Shared code
│   ├── vue-n7o8p9q0.js      # Vue framework
└── assets/
    └── style-r1s2t3u4.css
```

### 3.6 Create Shared Page Templates

#### `backend/views/layouts/page.html` (NEW)

```nunjucks
{% extends "layouts/base.html" %}

{% block scripts %}
<!-- Mount point for Vue app -->
<div id="app" data-page="{{ pageName }}" data-props="{{ pageProps | safe }}"></div>

<!-- Load page-specific app bundle -->
{% if isDev %}
  <!-- Development: Vite serves the source -->
  <script type="module" src="/@vite/client"></script>
  <script type="module" src="/src/pages/{{ pageName }}/main.js"></script>
{% else %}
  <!-- Production: Load built bundle -->
  <script type="module" src="/assets/pages/{{ pageName }}/{{ pageName }}-[hash].js"></script>
{% endif %}
{% endblock %}
```

### 3.7 Update Individual Page Templates

#### `backend/views/pages/main/index.html`

```nunjucks
{% extends "layouts/page.html" %}

{% block head %}
    <meta name="description" content="{{ description }}">
{% endblock %}

{% block content %}
<h1>{{ pageTitle }}</h1>
<p class="lead">{{ leadText }}</p>

<!-- Vue app takes over below -->
{% endblock %}
```

#### `backend/views/pages/contact/index.html`

```nunjucks
{% extends "layouts/page.html" %}

{% block content %}
<h1>Contact Us</h1>
<!-- Vue app will render form -->
{% endblock %}
```

### ✅ Phase 3 Checklist
- [ ] `backend/plugins/vite-dev.js` created
- [ ] `backend/plugins/nunjucks.js` updated
- [ ] `vite.config.js` enhanced
- [ ] `src/main.js` created
- [ ] Test: `npm run dev:full` works
- [ ] Test: HMR updates work
- [ ] Test: Vue components load

---

## Phase 4: State Management & Components (Days 8-10)

### Goal
Set up Pinia store and shared Vue components.

### 4.1 Create Pinia Store

#### `src/stores/index.js`

```javascript
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import apiClient from '@/utils/api-client.js';

export const useMainStore = defineStore('main', () => {
  const user = ref(null);
  const isLoading = ref(false);
  const error = ref(null);

  const isAuthenticated = computed(() => !!user.value);

  async function fetchUser() {
    isLoading.value = true;
    error.value = null;
    try {
      user.value = await apiClient.get('/users/me');
    } catch (err) {
      error.value = err.message;
    } finally {
      isLoading.value = false;
    }
  }

  function logout() {
    user.value = null;
  }

  return {
    user,
    isLoading,
    error,
    isAuthenticated,
    fetchUser,
    logout,
  };
});
```

### 4.2 Create Shared Components

#### `src/components/Header.vue`

```vue
<template>
  <header class="header">
    <div class="container">
      <div class="logo">
        <h1>{{ appName }}</h1>
      </div>
      <Navigation />
      <div class="user-menu">
        <span v-if="mainStore.user">{{ mainStore.user.name }}</span>
        <button v-else @click="navigateTo('/login')">Login</button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { useMainStore } from '@/stores/index.js';
import Navigation from './Navigation.vue';

const mainStore = useMainStore();
const appName = 'My App';

function navigateTo(path) {
  window.location.href = path;
}
</script>

<style scoped>
.header {
  background: #f5f5f5;
  padding: 1rem 0;
  border-bottom: 1px solid #ddd;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 1rem;
}

.logo h1 {
  margin: 0;
  font-size: 1.5rem;
}

.user-menu {
  display: flex;
  gap: 1rem;
  align-items: center;
}
</style>
```

#### `src/components/Navigation.vue`

```vue
<template>
  <nav class="navigation">
    <ul>
      <li><a href="/">Home</a></li>
      <li><a href="/about">About</a></li>
      <li><a href="/contact">Contact</a></li>
    </ul>
  </nav>
</template>

<style scoped>
.navigation ul {
  list-style: none;
  display: flex;
  gap: 2rem;
  margin: 0;
  padding: 0;
}

.navigation a {
  text-decoration: none;
  color: #333;
  font-weight: 500;
  transition: color 0.2s;
}

.navigation a:hover {
  color: #007bff;
}
</style>
```

#### `src/components/Footer.vue`

```vue
<template>
  <footer class="footer">
    <div class="container">
      <p>&copy; {{ year }} {{ appName }}. All rights reserved.</p>
    </div>
  </footer>
</template>

<script setup>
const year = new Date().getFullYear();
const appName = 'My App';
</script>

<style scoped>
.footer {
  background: #f5f5f5;
  border-top: 1px solid #ddd;
  padding: 2rem 0;
  margin-top: 4rem;
  text-align: center;
}

.footer p {
  margin: 0;
  color: #666;
}
</style>
```

### 4.3 Update Existing Pages to Use Vue

#### `src/pages/main/index.vue`

```vue
<template>
  <div class="page">
    <Header />
    
    <main>
      <section class="hero">
        <h1>{{ pageTitle }}</h1>
        <p class="lead">{{ leadText }}</p>
      </section>

      <section class="features">
        <h2>Key Features</h2>
        <div class="feature-grid">
          <div v-for="feature in features" :key="feature.title" class="feature-card">
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
          </div>
        </div>
      </section>

      <section v-if="mainStore.isAuthenticated" class="welcome">
        <h2>Welcome, {{ mainStore.user.name }}!</h2>
      </section>
    </main>

    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useMainStore } from '@/stores/index.js';
import Header from '@/components/Header.vue';
import Footer from '@/components/Footer.vue';
import apiClient from '@/utils/api-client.js';

const mainStore = useMainStore();

const pageTitle = ref('Welcome to Our Amazing App');
const leadText = ref('Building fast and scalable web applications with Fastify and Vue');
const features = ref([
  {
    title: 'High Performance',
    description: 'Blazing fast response times with Fastify\'s optimized architecture.',
  },
  {
    title: 'Modern Frontend',
    description: 'Interactive UI with Vue 3 and Vite hot-reloading.',
  },
  {
    title: 'Dependency Injection',
    description: 'Clean and maintainable code with our custom DI container.',
  },
]);

onMounted(async () => {
  // Hydrate data from server-rendered props if available
  const appElement = document.getElementById('app');
  if (appElement?.dataset.props) {
    try {
      const props = JSON.parse(appElement.dataset.props);
      if (props.pageTitle) pageTitle.value = props.pageTitle;
      if (props.leadText) leadText.value = props.leadText;
      if (props.features) features.value = props.features;
    } catch (error) {
      console.warn('Failed to hydrate props:', error);
    }
  }

  // Load user data
  try {
    await mainStore.fetchUser();
  } catch (error) {
    console.log('User not authenticated');
  }
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

main {
  flex: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  width: 100%;
}

.hero {
  text-align: center;
  margin: 2rem 0;
}

.hero h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.lead {
  font-size: 1.2rem;
  color: #666;
  margin-bottom: 2rem;
}

.features {
  margin: 4rem 0;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 2rem;
  margin-top: 2rem;
}

.feature-card {
  padding: 1.5rem;
  background: #f9f9f9;
  border-radius: 8px;
  border: 1px solid #eee;
  transition: box-shadow 0.2s;
}

.feature-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.feature-card h3 {
  margin-top: 0;
}

.welcome {
  background: #e8f5e9;
  padding: 2rem;
  border-radius: 8px;
  margin: 2rem 0;
}
</style>
```

#### `src/pages/contact/index.vue`

```vue
<template>
  <div class="page">
    <Header />
    
    <main>
      <h1>Contact Us</h1>
      <form @submit.prevent="submitForm">
        <div class="form-group">
          <label for="name">Name:</label>
          <input v-model="form.name" type="text" id="name" required />
        </div>

        <div class="form-group">
          <label for="email">Email:</label>
          <input v-model="form.email" type="email" id="email" required />
        </div>

        <div class="form-group">
          <label for="message">Message:</label>
          <textarea v-model="form.message" id="message" required></textarea>
        </div>

        <button type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Sending...' : 'Send' }}
        </button>
      </form>

      <div v-if="successMessage" class="success">
        {{ successMessage }}
      </div>
      <div v-if="errorMessage" class="error">
        {{ errorMessage }}
      </div>
    </main>

    <Footer />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Header from '@/components/Header.vue';
import Footer from '@/components/Footer.vue';
import apiClient from '@/utils/api-client.js';

const form = ref({
  name: '',
  email: '',
  message: '',
});

const isSubmitting = ref(false);
const successMessage = ref('');
const errorMessage = ref('');

async function submitForm() {
  isSubmitting.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    await apiClient.post('/contact', form.value);
    successMessage.value = 'Message sent successfully!';
    form.value = { name: '', email: '', message: '' };
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

main {
  flex: 1;
  max-width: 600px;
  margin: 2rem auto;
  padding: 2rem;
  width: 100%;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

input,
textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: inherit;
  font-size: 1rem;
}

textarea {
  resize: vertical;
  min-height: 120px;
}

button {
  background: #007bff;
  color: white;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
}

button:hover:not(:disabled) {
  background: #0056b3;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.success {
  background: #d4edda;
  border: 1px solid #c3e6cb;
  color: #155724;
  padding: 1rem;
  border-radius: 4px;
  margin-top: 1rem;
}

.error {
  background: #f8d7da;
  border: 1px solid #f5c6cb;
  color: #721c24;
  padding: 1rem;
  border-radius: 4px;
  margin-top: 1rem;
}
</style>
```

### ✅ Phase 4 Checklist
- [ ] Pinia store created
- [ ] Shared components created
- [ ] Pages updated to use Vue components
- [ ] Test: HMR works on component changes
- [ ] Test: Store state persists across navigation
- [ ] Test: Components render correctly

---

## Phase 5: API Integration (Days 11-12)

### Goal
Set up backend API routes and frontend API communication.

### 5.1 Create API Routes

#### `backend/routes/api/contact.js`

```javascript
export default async function contactApi(fastify) {
  fastify.post('/contact', async (request, reply) => {
    const { name, email, message } = request.body;

    // Validate input
    if (!name || !email || !message) {
      return reply.status(400).send({
        error: 'Name, email, and message are required',
      });
    }

    try {
      // TODO: Send email or save to database
      fastify.log.info(`Contact form submitted: ${email}`);

      return {
        success: true,
        message: 'Thank you for your message. We\'ll get back to you soon!',
      };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: 'Failed to process contact form',
      });
    }
  });
}
```

#### `backend/routes/api/users.js`

```javascript
export default async function usersApi(fastify) {
  fastify.get('/users', async (request, reply) => {
    return {
      users: [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ],
    };
  });

  fastify.get('/users/me', async (request, reply) => {
    // Check if user is authenticated
    if (!request.user) {
      return reply.status(401).send({
        error: 'Unauthorized',
      });
    }

    return request.user;
  });
}
```

### 5.2 Create Vue Composables

#### `src/composables/useApi.js`

```javascript
import { ref } from 'vue';
import apiClient from '@/utils/api-client.js';

export function useApi(endpoint, options = {}) {
  const data = ref(null);
  const isLoading = ref(false);
  const error = ref(null);

  async function fetch(...args) {
    isLoading.value = true;
    error.value = null;

    try {
      data.value = await apiClient.get(endpoint, ...args);
    } catch (err) {
      error.value = err.message;
    } finally {
      isLoading.value = false;
    }
  }

  if (options.immediate) {
    fetch();
  }

  return { data, isLoading, error, fetch };
}
```

#### `src/composables/useForm.js`

```javascript
import { ref } from 'vue';
import apiClient from '@/utils/api-client.js';

export function useForm(initialData = {}) {
  const form = ref({ ...initialData });
  const isSubmitting = ref(false);
  const error = ref(null);

  async function submit(endpoint, method = 'POST') {
    isSubmitting.value = true;
    error.value = null;

    try {
      const result = await apiClient[method.toLowerCase()](endpoint, form.value);
      return result;
    } catch (err) {
      error.value = err.message;
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  function reset() {
    form.value = { ...initialData };
    error.value = null;
  }

  return { form, isSubmitting, error, submit, reset };
}
```

### ✅ Phase 5 Checklist
- [ ] API routes created
- [ ] Composables created
- [ ] Test: Frontend calls backend APIs
- [ ] Test: Data flows correctly
- [ ] Test: Error handling works

---

## Phase 6: Production Build & Optimization (Days 13-14)

### Goal
Prepare for production deployment with optimized builds.

### 6.1 Update Build Process

#### `backend/utils/build-helper.js` (NEW)

```javascript
import fs from 'fs';
import path from 'path';

export function loadManifest() {
  const manifestPath = path.join(process.cwd(), 'backend/public/assets/manifest.json');

  if (!fs.existsSync(manifestPath)) {
    console.warn('⚠️  Manifest not found. Run vite build first.');
    return null;
  }

  return JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
}

export function getAssetUrl(entryName, manifest) {
  if (!manifest || !manifest[entryName]) {
    return null;
  }

  const entry = manifest[entryName];
  return `/assets/${entry.file}`;
}

export function getAssetImports(manifest) {
  const imports = {};

  if (manifest) {
    Object.entries(manifest).forEach(([name, entry]) => {
      if (entry.file) {
        imports[name] = `/assets/${entry.file}`;
      }
    });
  }

  return imports;
}
```

### 6.2 Update Nunjucks Plugin for Production

Update `backend/plugins/nunjucks.js` to use manifest in production:

```javascript
// Add this to globals
globals: {
  // ... existing globals ...
  getAssetUrl: (entryName) => {
    if (process.env.NODE_ENV === 'production' && fastify.viteManifest) {
      return getAssetUrl(entryName, fastify.viteManifest);
    }
    return null;
  },
}
```

### 6.3 Add Production Build Script

Update `package.json`:

```json
{
  "scripts": {
    "build": "npm run build:vite && npm run build:backend",
    "build:vite": "vite build",
    "build:backend": "echo 'Backend ready for production'",
    "start": "NODE_ENV=production node backend/index.js"
  }
}
```

### ✅ Phase 6 Checklist
- [ ] Build helper utilities created
- [ ] Production build tested
- [ ] Manifest loading verified
- [ ] Test: `npm run build` completes successfully
- [ ] Test: Production build loads assets correctly

---

## Phase 7: Testing & Documentation (Days 15-16)

### Goal
Add tests and complete documentation.

### 7.1 Add Testing Dependencies

```bash
npm install -D vitest @vue/test-utils happy-dom
```

### 7.2 Create Example Test

#### `src/components/__tests__/Header.spec.js`

```javascript
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import Header from '../Header.vue';

describe('Header Component', () => {
  it('renders header', () => {
    const wrapper = mount(Header);
    expect(wrapper.exists()).toBe(true);
  });

  it('displays app name', () => {
    const wrapper = mount(Header);
    expect(wrapper.text()).toContain('My App');
  });
});
```

### 7.3 Add Missing Documentation

Create these files in `docs/frontend/`:
- `04-auto-route-discovery.md` - Deep dive on route loading
- `05-vite-integration.md` - Dev/Prod Vite setup
- `06-migration-guide.md` - Step-by-step implementation
- `07-api-reference.md` - API documentation
- `08-deployment-guide.md` - Production deployment

### ✅ Phase 7 Checklist
- [ ] Testing framework installed
- [ ] Example tests written
- [ ] Documentation completed
- [ ] README updated
- [ ] All phases completed ✅

---

## Success Criteria

After completing all phases, verify:

- ✅ Run `npm run dev:full` → Both servers start
- ✅ Add page to `backend/views/pages/` → Auto-registered
- ✅ Modify `.vue` file → HMR updates instantly
- ✅ Run `npm run build` → Single command builds everything
- ✅ Frontend calls `/api/*` → Clean JSON responses
- ✅ All existing pages still work
- ✅ No breaking changes to existing code

## Timeline Summary

```
Week 1:
 └─ Days 1-2: Phase 1 (Foundation)
 └─ Days 3-4: Phase 2 (Auto Routes)
 └─ Days 5-7: Phase 3 (Vite)

Week 2:
 └─ Days 8-10: Phase 4 (State Management)
 └─ Days 11-12: Phase 5 (API)
 └─ Days 13-14: Phase 6 (Production)
 └─ Days 15-16: Phase 7 (Testing & Docs)
```

**Estimated Total**: 2-3 weeks (depending on team size and experience)

## Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Breaking existing routes | Keep backward compatibility, test all existing pages |
| Vite dev server issues | Fallback to manual assets if Vite fails |
| Large bundle size | Implement code splitting and lazy loading |
| Performance regression | Add monitoring and performance tests |
| Team learning curve | Provide comprehensive documentation and examples |

---

**Next**: Read [03-technical-specifications.md](03-technical-specifications.md) for deeper technical details.
