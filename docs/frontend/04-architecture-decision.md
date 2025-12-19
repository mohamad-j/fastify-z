# Architecture Decision: Per-Page vs Single Entry Point

## Summary

You raised an excellent point: **using one shared `main.js` for all pages is not optimal**. Instead, each page should have its own `main.js` entry point, making each page a completely independent frontend app.

This document compares the two approaches and explains why per-page is better.

## Comparison

### Single Entry Point (`src/main.js`)

```javascript
// OLD APPROACH
import { createApp } from 'vue';
import App from './App.vue';  // Not your structure

const app = createApp(App);
app.mount('#app');
```

**Problems:**
- ❌ All pages share one Vue instance
- ❌ All pages load all frameworks (Vue, state, etc)
- ❌ Hard to use different frameworks on different pages
- ❌ State management couples all pages
- ❌ Larger bundle size per page
- ❌ Doesn't work with your current page-based structure

---

### Per-Page Entry Points (`src/pages/pageName/main.js`) ✅ RECOMMENDED

```javascript
// NEW APPROACH - Each page has its own entry
// src/pages/main/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

```javascript
// src/pages/contact/main.js - INDEPENDENT!
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

**Benefits:**
- ✅ Each page is completely independent
- ✅ Each page loads only what it needs
- ✅ Different pages can use different frameworks
- ✅ Smaller bundle per page
- ✅ Natural code splitting
- ✅ Aligns with your current page structure
- ✅ Works with Vite's multi-entry build system

## Real-World Example

### Your Current Vite Setup (Already Multi-Page!)

You already have build scripts like:
```json
{
  "scripts": {
    "dev:vite:main": "npm_config_page=main vite",
    "dev:vite:contact": "npm_config_page=contact vite",
    "vite:build:main": "npm_config_page=main vite build",
    "vite:build:contact": "npm_config_page=contact vite build"
  }
}
```

This is already multi-page thinking! Per-page entry points align perfectly with this.

### New Unified Vite Config

Instead of separate build commands, Vite can build all pages at once:

```javascript
// vite.config.js
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: 'src/pages/main/main.js',
        contact: 'src/pages/contact/main.js',
        about: 'src/pages/about/main.js',
      },
      output: {
        entryFileNames: 'pages/[name]/[name]-[hash].js',
      },
    },
  },
});
```

Build once: `npm run build`

Output:
```
assets/
├── pages/
│   ├── main/main-abc123.js
│   ├── contact/contact-def456.js
│   └── about/about-ghi789.js
├── vendor-xyz789.js       # Shared Vue/Pinia
└── style-pqr012.css
```

## Framework Freedom

### Single Entry Point
```
All pages → Vue only
  ├─ Main page
  ├─ Contact page (forced Vue)
  ├─ Dashboard page (forced Vue)
  └─ API page (forced Vue - wasteful!)
```

### Per-Page Entry Points
```
Pages → Choose best tool for each

├─ main/main.js → Vue (interactive dashboard)
├─ contact/main.js → React (complex form)
├─ about/main.js → Vanilla JS (simple text)
└─ api-docs/main.js → No framework at all
```

## Bundle Size Impact

### Single Entry Point
```
Every page loads: Vue + Pinia + all features

main.js → 45KB (for EVERY page)
  ├─ Vue framework: 20KB
  ├─ Pinia store: 5KB
  ├─ shared components: 10KB
  ├─ main page code: 7KB
  ├─ contact page code: 2KB (unused!)
  └─ about page code: 1KB (unused!)
```

### Per-Page Entry Points
```
Each page loads only what it needs

assets/pages/
├── main/main.js → 27KB (used)
│   ├─ Vue: 20KB
│   ├─ Pinia: 5KB
│   └─ page code: 2KB
├── contact/contact.js → 32KB (used)
│   ├─ React: 25KB
│   └─ page code: 7KB
└── about/about.js → 8KB (used)
    └─ page code: 8KB

vendor.js → 12KB (shared utilities)
```

**Result**: Users load smaller bundles per page!

## Scalability Example

### Adding a 4th page

#### Old Approach (Single Entry)
1. Add page to router
2. Recompile entire app
3. All users download new 47KB bundle

#### New Approach (Per-Page)
1. Create `src/pages/features/main.js`
2. Vite builds only the new page
3. Only users visiting that page download new bundle
4. Other pages unaffected

## Your Structure Advantages

Your backend already separates pages:

```
backend/views/pages/
├── main/
│   ├── index.html       ← SSR template
│   └── service.js       ← Backend logic
├── contact/
│   ├── index.html
│   └── service.js
└── about/
    ├── index.html
    └── service.js
```

With per-page frontend apps, it mirrors perfectly:

```
src/pages/
├── main/
│   ├── main.js          ← Frontend app entry
│   ├── index.vue        ← Vue component
│   └── api.js           ← Frontend logic
├── contact/
│   ├── main.js
│   ├── index.vue
│   └── api.js
└── about/
    ├── main.js
    ├── index.vue
    └── api.js
```

**Frontend mirrors backend = developer heaven!**

## Shared Code Still Works

With per-page structure, you can still share code:

```
src/
├── shared/
│   ├── components/      # Use in multiple pages
│   │   ├── Header.vue
│   │   └── Button.vue
│   ├── stores/          # Shared state
│   │   └── user.js
│   └── utils/           # Shared functions
│       └── api-client.js
│
└── pages/
    ├── main/
    │   ├── main.js
    │   └── index.vue
    │       ↓ uses @shared/components/Header.vue
    │       ↓ uses @shared/stores/user.js
    ├── contact/
    │   ├── main.js
    │   └── index.vue
    │       ↓ uses @shared/components/Header.vue
    │       ↓ uses @shared/stores/user.js
    └── about/
        ├── main.js
        └── index.vue
```

**Best of both worlds!**

## Migration Path

If you had a single `src/main.js`, here's how to migrate:

### Step 1: Create per-page entry points

```javascript
// src/pages/main/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

### Step 2: Move shared code to `src/shared/`

```
Before:
src/
├── main.js
├── components/    ← move shared to src/shared/
├── stores/        ← move shared to src/shared/
└── pages/

After:
src/
├── shared/
│   ├── components/
│   ├── stores/
│   └── utils/
└── pages/
    ├── main/
    │   ├── main.js    ← new entry
    │   └── index.vue
    ├── contact/
    │   ├── main.js    ← new entry
    │   └── index.vue
    └── about/
        ├── main.js    ← new entry
        └── index.vue
```

### Step 3: Update vite.config.js

```javascript
build: {
  rollupOptions: {
    input: {
      main: 'src/pages/main/main.js',
      contact: 'src/pages/contact/main.js',
      about: 'src/pages/about/main.js',
    },
  },
}
```

### Step 4: Update templates

```nunjucks
<!-- backend/views/pages/main/index.html -->
<div id="app" data-page="main"></div>
<script src="/assets/pages/main/main-abc123.js"></script>
```

## Comparison Table

| Feature | Single main.js | Per-Page main.js |
|---------|---|---|
| **Framework flexibility** | ❌ Vue only | ✅ Any framework |
| **Bundle size** | ❌ Large per page | ✅ Minimal per page |
| **Code coupling** | ❌ High | ✅ Zero |
| **Scalability** | ❌ Hard | ✅ Easy |
| **Development experience** | ❌ Confusing | ✅ Clear |
| **Build speed** | ❌ Slow | ✅ Fast |
| **Parallel development** | ❌ Hard | ✅ Easy |
| **Adding new pages** | ❌ 2-3 steps | ✅ 1 step (copy folder) |
| **Shared code** | ✅ Works | ✅ Works better |
| **Vite alignment** | ❌ Against flow | ✅ With flow |

## Recommendation

**Use Per-Page Entry Points** because:

1. ✅ Your project already has page-based backend structure
2. ✅ Each page is truly independent (your insight)
3. ✅ Aligns with Vite's multi-entry capabilities
4. ✅ Smaller, faster bundles per page
5. ✅ Teams can work on different pages in parallel
6. ✅ Future-proof for adding React, Svelte, etc.
7. ✅ Natural code organization mirrors backend

---

**See**: [04-per-page-architecture.md](04-per-page-architecture.md) for detailed implementation guide.
