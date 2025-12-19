# Server Data Integration Pattern

## Overview

This document explains how to pass data from your Fastify backend to frontend templates and Vue components. The pattern enables both **server-side rendering (SSR) with Nunjucks** and **client-side reactivity with Vue**.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        REQUEST FLOW                              │
└─────────────────────────────────────────────────────────────────┘

1. Browser Request
   ↓
2. Fastify Route Handler (service.js)
   │ Define data in appConfig
   │ Pass to template via reply.render()
   ↓
3. Nunjucks Template (index.html)
   │ Render SSR content (visible immediately)
   │ Inject data into window.__PAGE_DATA__
   ↓
4. Browser DOM Ready
   │ Vue app mounts
   │ Accesses window.__PAGE_DATA__
   ↓
5. Vue Component (index.vue)
   │ Uses server data via computed property
   │ Handles client-side reactivity and interactions
   ↓
6. User Interaction
   │ Vue manages state updates
   │ Component re-renders reactively
```

## Step-by-Step Implementation

### Step 1: Define Data in service.js

```javascript
// backend/views/pages/[pageName]/service.js

const appConfig = {
  // Basic page info
  title: 'Page Title',
  pageTitle: 'Page Display Title',
  leadText: 'Introductory text',
  
  // Array of items (common pattern)
  features: [
    { id: 1, title: 'Feature 1', description: 'Details...' },
    { id: 2, title: 'Feature 2', description: 'Details...' },
  ],
  
  // Any other data structure
  metadata: {
    author: 'Team',
    created: '2024-01-01',
  }
};

export default {
  url: '/page-path',
  method: 'GET',
  async handler(request, reply) {
    // Optional: Fetch dynamic data
    // const data = await this.di.SomeService.getData();
    
    return reply.render('pages/[pageName]/index.html', {
      ...appConfig,
      pageName: '[pageName]',
      // IMPORTANT: Convert to JSON string for Vue to consume
      pageProps: JSON.stringify(appConfig),
      // Can also pass individual values for template rendering
      featureCount: appConfig.features.length,
    });
  },
};
```

### Step 2: Use Data in Nunjucks Template (SSR)

```html
<!-- backend/views/pages/[pageName]/index.html -->

{% extends "layouts/base.html" %}

{% block content %}
<main class="page-main">
  <!-- Title from appConfig -->
  <h1>{{ pageTitle }}</h1>
  <p class="lead">{{ leadText }}</p>
  
  <!-- List items from appConfig.features array (Server-Side Rendering) -->
  <section class="features-grid">
    {% for feature in features %}
      <div class="feature-card">
        <h3>{{ feature.title }}</h3>
        <p>{{ feature.description }}</p>
      </div>
    {% endfor %}
  </section>
  
  <!-- Mount point for Vue component -->
  <div id="app"></div>
  
  <!-- Inject server data into window for Vue access -->
  <script>
    window.__PAGE_DATA__ = {{ pageProps | safe }};
    console.log('📦 Page Data:', window.__PAGE_DATA__);
  </script>
</main>
{% endblock %}
```

### Step 3: Access Data in Vue Component (CSR)

```vue
<!-- src/pages/[pageName]/index.vue -->

<script setup>
import { computed } from 'vue';

// Access server data that was injected into window
const serverData = computed(() => window.__PAGE_DATA__ || null);

// Computed property to check if data exists
const hasData = computed(() => !!serverData.value);

// Log for debugging
if (serverData.value) {
  console.log('✅ Vue received server data:', serverData.value);
}
</script>

<template>
  <div class="vue-app">
    <!-- Show server data if available -->
    <section v-if="hasData" class="server-data-section">
      <h2>{{ serverData.pageTitle }}</h2>
      <p>{{ serverData.leadText }}</p>
      
      <!-- Access array from server data -->
      <div class="features-list">
        <div 
          v-for="feature in serverData.features" 
          :key="feature.title"
          class="feature-item"
        >
          <h4>{{ feature.title }}</h4>
          <p>{{ feature.description }}</p>
        </div>
      </div>
    </section>
    
    <!-- Fallback if data not available -->
    <div v-else class="loading">
      Loading page data...
    </div>
  </div>
</template>

<style scoped>
.vue-app {
  padding: 2rem;
}

.server-data-section {
  margin: 2rem 0;
}

.features-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
  margin-top: 2rem;
}

.feature-item {
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #f9f9f9;
}
</style>
```

## Complete Working Example

### Main Page Service (service.js)
**Location**: `backend/views/pages/main/service.js`

```javascript
const appConfig = {
  title: 'Home - My App',
  pageTitle: '🚀 Welcome to Our App',
  leadText: 'Fast, scalable web applications',
  features: [
    { title: 'Feature 1', description: 'Description...' },
    { title: 'Feature 2', description: 'Description...' },
  ],
};

export default {
  url: '/',
  method: 'GET',
  handler(request, reply) {
    return reply.render('pages/main/index.html', {
      ...appConfig,
      pageName: 'main',
      pageProps: JSON.stringify(appConfig),
    });
  },
};
```

### Template (index.html)
**Location**: `backend/views/pages/main/index.html`

```html
{% extends "layouts/base.html" %}

{% block content %}
<main>
  <h1>{{ pageTitle }}</h1>
  
  <!-- SSR: Server renders this -->
  <div class="features">
    {% for feature in features %}
      <div class="card">
        <h3>{{ feature.title }}</h3>
        <p>{{ feature.description }}</p>
      </div>
    {% endfor %}
  </div>
  
  <div id="app"></div>
  
  <script>
    window.__PAGE_DATA__ = {{ pageProps | safe }};
  </script>
</main>
{% endblock %}
```

### Vue Component (index.vue)
**Location**: `src/pages/main/index.vue`

```vue
<script setup>
import { computed } from 'vue';

const serverData = computed(() => window.__PAGE_DATA__ || null);
</script>

<template>
  <div v-if="serverData">
    <h2>{{ serverData.pageTitle }}</h2>
    <p>{{ serverData.leadText }}</p>
    <ul>
      <li v-for="f in serverData.features" :key="f.title">
        {{ f.title }}: {{ f.description }}
      </li>
    </ul>
  </div>
</template>
```

## Data Flow Patterns

### Pattern 1: Simple Value Binding

```javascript
// service.js
reply.render('...', {
  userName: 'John Doe',
  pageProps: JSON.stringify({ userName: 'John Doe' }),
});

// index.html (Nunjucks)
<h1>Welcome, {{ userName }}!</h1>

// index.vue (Vue)
<h1>Welcome, {{ serverData.userName }}!</h1>
```

### Pattern 2: Array Rendering

```javascript
// service.js
const items = [
  { id: 1, name: 'Item 1' },
  { id: 2, name: 'Item 2' },
];
reply.render('...', {
  items,
  pageProps: JSON.stringify({ items }),
});

// index.html (Nunjucks - Server-side)
{% for item in items %}
  <div>{{ item.name }}</div>
{% endfor %}

// index.vue (Vue - Client-side)
<div v-for="item in serverData.items" :key="item.id">
  {{ item.name }}
</div>
```

### Pattern 3: Nested Objects

```javascript
// service.js
const pageData = {
  user: { name: 'John', role: 'Admin' },
  settings: { theme: 'dark', lang: 'en' },
};
reply.render('...', {
  pageProps: JSON.stringify(pageData),
});

// index.vue
<div v-if="serverData">
  <p>User: {{ serverData.user.name }}</p>
  <p>Theme: {{ serverData.settings.theme }}</p>
</div>
```

### Pattern 4: Conditional Rendering

```javascript
// service.js
const user = await this.di.UserService.getUser();
reply.render('...', {
  isLoggedIn: !!user,
  user,
  pageProps: JSON.stringify({ isLoggedIn: !!user, user }),
});

// index.html (Nunjucks)
{% if isLoggedIn %}
  <p>Welcome back, {{ user.name }}!</p>
{% endif %}

// index.vue
<div v-if="serverData?.isLoggedIn">
  Welcome back, {{ serverData.user.name }}!
</div>
```

## Best Practices

### ✅ DO

1. **Define data in appConfig object** for easy management
   ```javascript
   const appConfig = { title: '...', data: [...] };
   ```

2. **Always stringify for Vue** when passing complex data
   ```javascript
   pageProps: JSON.stringify(appConfig)
   ```

3. **Use `| safe` in Nunjucks** to avoid escaping JSON
   ```html
   window.__PAGE_DATA__ = {{ pageProps | safe }};
   ```

4. **Default to null** in Vue computed property for safety
   ```javascript
   const serverData = computed(() => window.__PAGE_DATA__ || null);
   ```

5. **Check for null** before accessing in templates
   ```html
   <div v-if="serverData">{{ serverData.title }}</div>
   ```

### ❌ DON'T

1. **Don't mix multiple data injection methods**
   - Stick to `window.__PAGE_DATA__` pattern

2. **Don't forget to stringify** complex objects
   - Plain objects won't serialize correctly in HTML

3. **Don't skip the `| safe` filter** in templates
   - JSON will be HTML-escaped and won't parse

4. **Don't pass circular references**
   - They can't be stringified

5. **Don't assume data exists** in Vue
   - Always check with v-if before accessing

## Debugging

### Check Server Data in Browser

```javascript
// Open DevTools Console
console.log('Server data:', window.__PAGE_DATA__);

// Inspect individual properties
console.log('Title:', window.__PAGE_DATA__.pageTitle);
console.log('Features:', window.__PAGE_DATA__.features);
```

### Add Logging in Vue

```vue
<script setup>
const serverData = computed(() => {
  const data = window.__PAGE_DATA__ || null;
  if (data) {
    console.log('✅ Server data received:', data);
  } else {
    console.warn('⚠️ No server data available');
  }
  return data;
});
</script>
```

### Verify Nunjucks Rendering

1. View page source (Ctrl+U) - should see rendered content
2. Check Network tab - XHR requests show response data
3. Search for `__PAGE_DATA__` in page source - verify JSON is present

## Advanced: Type-Safe Data (Optional TypeScript)

```typescript
// types/page-data.ts
export interface PageData {
  title: string;
  pageTitle: string;
  leadText: string;
  features: Feature[];
  metadata: {
    author: string;
    version: string;
  };
}

export interface Feature {
  title: string;
  description: string;
}

// service.js
const appConfig: PageData = { ... };

// index.vue with TypeScript
<script setup lang="ts">
import type { PageData } from '@/types/page-data';

declare global {
  interface Window {
    __PAGE_DATA__?: PageData;
  }
}

const serverData = computed<PageData | null>(() => window.__PAGE_DATA__ || null);
</script>
```

## File References

- Template: [backend/views/pages/main/index.html](../../backend/views/pages/main/index.html)
- Service: [backend/views/pages/main/service.js](../../backend/views/pages/main/service.js)
- Component: [src/pages/main/index.vue](../../src/pages/main/index.vue)
- Entry: [src/pages/main/main.js](../../src/pages/main/main.js)

## Next Steps

1. ✅ View page in browser - see rendered features
2. ✅ Open DevTools - check `window.__PAGE_DATA__`
3. ✅ Inspect Network - verify page props in response
4. ✅ Apply to other pages - use same pattern
5. ✅ Extend with API calls - fetch dynamic data
