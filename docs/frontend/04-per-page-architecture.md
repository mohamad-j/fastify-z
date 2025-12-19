# Per-Page Independent Apps Architecture

## Overview

Each page in your application is a **completely independent frontend app** with its own:
- Entry point (`main.js`)
- Root component (`index.vue`)
- State management (optional Pinia store)
- API client functions (`api.js`)
- Styles (`styles.css`)

This is similar to how **Next.js pages** work - each page is like its own small application.

## File Structure

```
src/pages/
├── main/                  # Main page app
│   ├── main.js           # ← Entry point
│   ├── index.vue         # Root component
│   ├── api.js            # API calls specific to this page
│   ├── styles.css        # Page-specific styles
│   └── composables/      # Page-specific Vue composables
│       └── useHomeData.js
│
├── contact/              # Contact page app
│   ├── main.js           # ← Entry point
│   ├── index.vue         # Root component
│   ├── api.js
│   └── styles.css
│
└── about/                # About page app
    ├── main.js           # ← Entry point
    ├── index.vue         # Root component
    ├── api.js
    └── styles.css
```

## How It Works

### 1. Backend Renders HTML

```javascript
// backend/views/pages/main/service.js
export default {
  url: '/',
  handler: async (request, reply) => {
    const data = await fetchPageData();
    
    return reply.render('pages/main/index.html', {
      pageName: 'main',
      pageTitle: 'Home',
      pageProps: JSON.stringify(data),
    });
  }
};
```

### 2. Nunjucks Template Mounts Vue App

```nunjucks
<!-- backend/views/pages/main/index.html -->
{% extends "layouts/base.html" %}

{% block content %}
  <h1>{{ pageTitle }}</h1>
  
  <!-- Vue app mounts here -->
  <div id="app" data-page="{{ pageName }}" data-props="{{ pageProps | safe }}"></div>
{% endblock %}

{% block scripts %}
  <!-- Development: Vite serves source -->
  {% if isDev %}
    <script type="module" src="/@vite/client"></script>
    <script type="module" src="/src/pages/{{ pageName }}/main.js"></script>
  {% else %}
    <!-- Production: Pre-built bundle -->
    <script type="module" src="/assets/pages/{{ pageName }}/{{ pageName }}.js"></script>
  {% endif %}
{% endblock %}
```

### 3. Vue App Initializes

```javascript
// src/pages/main/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

// Create independent app instance
const app = createApp(App);
app.use(createPinia()); // Each page has own store
app.mount('#app');
```

### 4. Vue Component Hydrates

```vue
<!-- src/pages/main/index.vue -->
<template>
  <div class="page">
    <Header />
    <main>
      <h2>Welcome!</h2>
      <p>{{ message }}</p>
    </main>
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useMainStore } from '@shared/stores/index.js';

const mainStore = useMainStore();
const message = ref('Loading...');

onMounted(async () => {
  // Hydrate data from server-rendered props
  const appElement = document.getElementById('app');
  if (appElement?.dataset.props) {
    try {
      const props = JSON.parse(appElement.dataset.props);
      message.value = props.message;
    } catch (error) {
      console.warn('Failed to hydrate:', error);
    }
  }

  // Fetch fresh data
  await mainStore.fetchPageData();
});
</script>
```

## Building Multiple Pages

### Development Mode

Each page builds separately and is served via Vite's dev server:

```bash
npm run dev:full

# Fastify runs on port 3000
# Vite runs on port 5173
# Requests to pages trigger Vite to serve the page's main.js
```

### Production Mode

All pages build into a single optimized output:

```bash
npm run build

# vite.config.js builds all entry points:
# src/pages/main/main.js     → assets/pages/main/main-abc123.js
# src/pages/contact/main.js  → assets/pages/contact/contact-def456.js
# src/pages/about/main.js    → assets/pages/about/about-ghi789.js
# shared code                → assets/vendor-jkl012.js
```

## Shared Code Between Pages

### Global Styles

```css
/* src/shared/styles/global.css */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
```

Import in all pages:

```javascript
// src/pages/main/main.js
import '@shared/styles/global.css';
import App from './index.vue';
```

### Shared Components

```vue
<!-- src/shared/components/Header.vue -->
<template>
  <header>
    <h1>My App</h1>
  </header>
</template>
```

Use in page components:

```vue
<!-- src/pages/main/index.vue -->
<script setup>
import Header from '@shared/components/Header.vue';
</script>

<template>
  <div>
    <Header />
    <!-- page content -->
  </div>
</template>
```

### Shared State (Pinia)

```javascript
// src/shared/stores/index.js
import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useMainStore = defineStore('main', () => {
  const user = ref(null);
  
  return { user };
});
```

Use in any page:

```vue
<script setup>
import { useMainStore } from '@shared/stores/index.js';

const mainStore = useMainStore();
</script>
```

### Shared Utilities

```javascript
// src/shared/utils/api-client.js
export async function fetchData(endpoint) {
  const response = await fetch(`/api${endpoint}`);
  return response.json();
}
```

Use in any page:

```javascript
// src/pages/main/api.js
import { fetchData } from '@shared/utils/api-client.js';

export async function getMainPageData() {
  return fetchData('/pages/main/data');
}
```

## Page-Specific vs Shared

### Page-Specific (Keep in `src/pages/pageName/`)

```
src/pages/main/
├── main.js                 # Entry point (specific)
├── index.vue               # Root component (specific)
├── api.js                  # Page's unique API calls
└── composables/
    └── useHomeAnimation.js # Only for this page
```

### Shared (Move to `src/shared/`)

```
src/shared/
├── components/
│   ├── Header.vue          # Used by multiple pages
│   ├── Footer.vue          # Used by multiple pages
│   └── Button.vue          # Reusable component
├── stores/
│   └── user.js             # User state (all pages need it)
├── composables/
│   └── useApi.js           # Reusable API logic
└── utils/
    └── format.js           # String formatting utilities
```

## API Routing Pattern

### Per-Page API Endpoints

Organize backend APIs to match frontend pages:

```
backend/routes/api/
├── pages/
│   ├── main.js      # GET /api/pages/main/* endpoints
│   ├── contact.js   # GET /api/pages/contact/* endpoints
│   └── about.js     # GET /api/pages/about/* endpoints
└── shared/
    ├── users.js     # GET /api/users/* - used by all pages
    └── posts.js     # GET /api/posts/* - used by all pages
```

### Frontend Page API Client

```javascript
// src/pages/main/api.js
import { fetchData } from '@shared/utils/api-client.js';

export async function getMainPageData() {
  return fetchData('/pages/main/data');
}

export async function saveMainPageSettings(settings) {
  const response = await fetch('/api/pages/main/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return response.json();
}
```

### Backend Page API Route

```javascript
// backend/routes/api/pages/main.js
export default async function(fastify) {
  fastify.get('/pages/main/data', async (request, reply) => {
    const data = {
      title: 'Main Page',
      features: [...],
    };
    return data;
  });

  fastify.post('/pages/main/settings', async (request, reply) => {
    const settings = request.body;
    // Save settings
    return { success: true };
  });
}
```

## Migration Path from Current Setup

If you currently have a single `main.js`, here's how to migrate:

### Current Structure (Old)
```
src/
├── main.js                # Single entry
├── pages/
│   ├── main/index.vue
│   └── contact/index.vue
```

### New Structure
```
src/
├── pages/
│   ├── main/
│   │   ├── main.js        # Copy the initialization from old main.js
│   │   ├── index.vue
│   │   └── api.js
│   └── contact/
│       ├── main.js        # Create new entry point
│       ├── index.vue
│       └── api.js
├── shared/                # Move shared code here
│   ├── components/
│   ├── stores/
│   └── utils/
```

### Steps to Migrate

1. **Create per-page entry points**
   ```javascript
   // src/pages/main/main.js
   import { createApp } from 'vue';
   import { createPinia } from 'pinia';
   import App from './index.vue';
   
   const app = createApp(App);
   app.use(createPinia());
   app.mount('#app');
   ```

2. **Move shared code to `src/shared/`**
   - Move components to `src/shared/components/`
   - Move stores to `src/shared/stores/`
   - Move utilities to `src/shared/utils/`

3. **Update imports in page components**
   ```vue
   <!-- Was: import Header from '@/components/Header.vue' -->
   <!-- Now: -->
   <script setup>
   import Header from '@shared/components/Header.vue';
   </script>
   ```

4. **Update vite.config.js** to build multiple entry points:
   ```javascript
   build: {
     rollupOptions: {
       input: {
         main: resolve(__dirname, 'src/pages/main/main.js'),
         contact: resolve(__dirname, 'src/pages/contact/main.js'),
       },
     },
   }
   ```

5. **Update template scripts** to point to per-page bundles:
   ```nunjucks
   <!-- Was: <script src="/assets/main.js"></script> -->
   <!-- Now: -->
   <script src="/assets/pages/{{ pageName }}/{{ pageName }}.js"></script>
   ```

## Benefits

### For Developers
- ✅ **Clear structure** - Know exactly where page code lives
- ✅ **Easy to add pages** - Copy existing page folder
- ✅ **No conflicts** - Different pages don't interfere
- ✅ **Better tooling** - VSCode knows entry points per page
- ✅ **Faster builds** - Parallel page building possible

### For Users
- ✅ **Smaller bundles** - Only load needed code
- ✅ **Better caching** - Page updates don't invalidate others
- ✅ **Faster page loads** - Per-page optimization
- ✅ **Better performance** - No unused framework code

### For Teams
- ✅ **Parallel development** - Teams work on different pages
- ✅ **Less merge conflicts** - Each page has own files
- ✅ **Framework flexibility** - Use best tool for each page
- ✅ **Scalability** - Structure grows with project

## Best Practices

### ✅ DO

- Keep page-specific code in `src/pages/pageName/`
- Move code to `src/shared/` when used by 2+ pages
- Use page-specific stores for page state
- Use shared stores only for app-wide state (user, theme)
- Import shared code via `@shared/` alias

### ❌ DON'T

- Add all code to `src/shared/` by default
- Keep page-specific components in `src/shared/`
- Have each page import from other pages
- Create circular dependencies between pages
- Use a single large entry point

## Example: Adding a New Page

To add a new page called "dashboard":

### 1. Create page directory
```bash
mkdir -p src/pages/dashboard
```

### 2. Create entry point
```javascript
// src/pages/dashboard/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

### 3. Create component
```vue
<!-- src/pages/dashboard/index.vue -->
<template>
  <div>
    <h1>Dashboard</h1>
  </div>
</template>
```

### 4. Create API client
```javascript
// src/pages/dashboard/api.js
export async function getDashboardData() {
  const res = await fetch('/api/pages/dashboard/data');
  return res.json();
}
```

### 5. Create backend route
```javascript
// backend/views/pages/dashboard/service.js
export default {
  url: '/dashboard',
  handler: async (request, reply) => {
    const data = await fetchDashboardData();
    return reply.render('pages/dashboard/index.html', {
      pageName: 'dashboard',
      pageProps: JSON.stringify(data),
    });
  }
};
```

### 6. Create backend template
```nunjucks
<!-- backend/views/pages/dashboard/index.html -->
{% extends "layouts/page.html" %}

{% block content %}
<h1>Dashboard</h1>
<!-- Vue component takes over here -->
{% endblock %}
```

### 7. Add to vite.config.js
```javascript
// In rollupOptions.input:
{
  dashboard: resolve(__dirname, 'src/pages/dashboard/main.js'),
}
```

Done! The new page is automatically discovered and works like the others.

## Troubleshooting

### Page doesn't load?
1. Check that `src/pages/pageName/main.js` exists
2. Check that `#app` div exists in template
3. Check browser console for errors
4. Verify backend route is registered

### Styles not applying?
1. Import styles in `main.js`: `import './styles.css'`
2. Check vite.config.js assetFileNames pattern
3. Ensure styles aren't scoped incorrectly

### State not shared?
1. Check store is created in `src/shared/stores/`
2. Check Pinia is registered: `app.use(createPinia())`
3. Avoid multiple Pinia instances per page

### Bundle too large?
1. Check for duplicate dependencies between pages
2. Use code splitting for shared libraries
3. Lazy load components with `defineAsyncComponent`
4. Tree-shake unused code

---

**Next**: See [02-implementation-plan.md](02-implementation-plan.md) Phase 3 for detailed setup instructions.
