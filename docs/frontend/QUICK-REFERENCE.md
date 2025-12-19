# Quick Reference: Per-Page Architecture

## One-Page Visual Guide

```
═══════════════════════════════════════════════════════════════════════════════
                         YOUR PROJECT STRUCTURE
═══════════════════════════════════════════════════════════════════════════════

BROWSER REQUEST: User visits http://localhost:3000/
                                    ↓
FASTIFY SERVER: Routes -> backend/views/pages/main/service.js
                                    ↓
SERVICE.JS:     Fetch data + render Nunjucks template
                                    ↓
NUNJUCKS:       Render backend/views/pages/main/index.html with:
                - Server-rendered content
                - Mount point: <div id="app" data-props="{...}"></div>
                - Script tag: <script src="/assets/pages/main/main-abc123.js"></script>
                                    ↓
BROWSER:        Load Vue component at src/pages/main/main.js
                                    ↓
MAIN.JS:        import { createApp } from 'vue'
                import App from './index.vue'
                const app = createApp(App)
                app.mount('#app')
                                    ↓
INDEX.VUE:      Vue component renders <template>...</template>
                                    ↓
USER SEES:      Fully interactive page with hot-reload in dev!

═══════════════════════════════════════════════════════════════════════════════
```

## File Structure at a Glance

```
Project Root
│
├─ src/pages/main/              ← PAGE 1
│  ├─ main.js                   ← Entry point (builds to assets/pages/main/main.js)
│  ├─ index.vue                 ← Root component
│  ├─ api.js                    ← API client functions for this page
│  └─ styles.css                ← Styles (imported in main.js)
│
├─ src/pages/contact/           ← PAGE 2
│  ├─ main.js                   ← Entry point (builds to assets/pages/contact/contact.js)
│  ├─ index.vue
│  ├─ api.js
│  └─ styles.css
│
├─ src/pages/about/             ← PAGE 3
│  ├─ main.js                   ← Entry point (builds to assets/pages/about/about.js)
│  ├─ index.vue
│  ├─ api.js
│  └─ styles.css
│
├─ src/shared/                  ← SHARED CODE (optional)
│  ├─ components/               ← Reusable components (Header, Footer, etc)
│  ├─ stores/                   ← Shared Pinia stores
│  ├─ composables/              ← Shared Vue composables
│  ├─ utils/                    ← Shared functions (api-client, format, etc)
│  └─ styles/
│      └─ global.css            ← Global styles (imported in each page main.js)
│
├─ backend/views/pages/
│  ├─ main/
│  │  ├─ index.html             ← Nunjucks template for main page
│  │  └─ service.js             ← Backend data/logic
│  ├─ contact/
│  │  ├─ index.html             ← Nunjucks template for contact page
│  │  └─ service.js
│  └─ about/
│     ├─ index.html             ← Nunjucks template for about page
│     └─ service.js
│
└─ backend/public/assets/
   ├─ pages/main/main-abc123.js      ← Built bundle 1 (only for main page)
   ├─ pages/contact/contact-def456.js ← Built bundle 2 (only for contact page)
   ├─ pages/about/about-ghi789.js     ← Built bundle 3 (only for about page)
   ├─ vendor-jkl012.js                ← Shared code (Vue, Pinia, utilities)
   └─ style-mno345.css                ← Global styles
```

## Development Workflow

```
npm run dev:full

↓ Starts 2 servers:

┌─────────────────────────────┐     ┌─────────────────────────────┐
│   Fastify (Port 3000)       │     │   Vite Dev (Port 5173)      │
├─────────────────────────────┤     ├─────────────────────────────┤
│ • Serves pages via routes   │     │ • Serves /src/ files        │
│ • Renders Nunjucks templates│     │ • Hot reload on change      │
│ • Manages backend logic     │     │ • WebSocket for HMR         │
│ • Serves static assets      │     │ • Instant component updates │
└─────────────────────────────┘     └─────────────────────────────┘
        ↑ User connects here              Middleware link ↑
```

## Adding a New Page (4 Steps)

```
Step 1: Create frontend app
├─ src/pages/dashboard/main.js         (copy from existing page)
├─ src/pages/dashboard/index.vue       (create component)
├─ src/pages/dashboard/api.js          (create API functions)
└─ src/pages/dashboard/styles.css      (create styles)

Step 2: Create backend route
├─ backend/views/pages/dashboard/service.js   (create service)
└─ backend/views/pages/dashboard/index.html   (create template)

Step 3: Update vite.config.js
└─ Add: dashboard: 'src/pages/dashboard/main.js' to input

Step 4: Done! 🎉
└─ Fastify auto-discovers route
└─ Vite builds the page
└─ Page works like others
```

## Build Output

### Development
```bash
npm run dev:full

Output:
✅ Fastify running at http://localhost:3000
✅ Vite dev server at http://localhost:5173
✅ Pages discovered: main, contact, about
✅ HMR enabled - edit src/pages/*/index.vue → see changes instantly
```

### Production
```bash
npm run build

Output:
backend/public/assets/
├─ pages/
│  ├─ main/main-[hash].js       (includes Vue, Pinia, page code)
│  ├─ contact/contact-[hash].js (includes React or Vue, page code)
│  └─ about/about-[hash].js     (includes page code only)
├─ vendor-[hash].js             (shared Vue, Pinia, utilities)
└─ style-[hash].css             (global styles)
```

## Import Examples

### In a Page Component

```vue
<!-- src/pages/main/index.vue -->
<script setup>
// Import from shared code
import Header from '@shared/components/Header.vue';
import { useMainStore } from '@shared/stores/index.js';
import { fetchApi } from '@shared/utils/api-client.js';

// Import from current page
import { getPageData } from './api.js';
import { useAnimation } from './composables/useAnimation.js';
</script>
```

### In Page API

```javascript
// src/pages/main/api.js
import { fetchApi } from '@shared/utils/api-client.js';

export async function getMainPageData() {
  return fetchApi('/api/pages/main/data');
}
```

### In Page Main.js

```javascript
// src/pages/main/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

// Import styles
import '@shared/styles/global.css';
import './styles.css';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
```

## Documentation Files

| File | Purpose | Read Time |
|------|---------|-----------|
| [README.md](README.md) | Overview of all docs | 5 min |
| [04-architecture-decision.md](04-architecture-decision.md) | Why per-page is better | 10 min |
| [04-per-page-architecture.md](04-per-page-architecture.md) | How per-page works | 20 min |
| [01-solution-architecture.md](01-solution-architecture.md) | Complete architecture | 15 min |
| [02-implementation-plan.md](02-implementation-plan.md) | Step-by-step setup | 45 min |
| [03-technical-specifications.md](03-technical-specifications.md) | Deep technical details | 30 min |

## Common Questions

### Q: Can pages use different frameworks?
**A:** Yes! One page Vue, one React, one vanilla JS - all work together.

### Q: How do pages share state?
**A:** Use Pinia stores in `src/shared/stores/`. Each page gets same store instance.

### Q: What if I change a shared component?
**A:** Both the component file and all pages using it rebuild. Vite handles it.

### Q: Why separate main.js per page?
**A:** So each page has its own Vue instance, bundle, and lifecycle. True independence.

### Q: Can't I use code from page A in page B?
**A:** Not directly. Put shared code in `src/shared/` and import from both pages.

### Q: How big are the bundles?
**A:** Usually 8-32KB per page (varies by framework). Compare to 45KB+ with single entry.

## Quick Commands

```bash
# Development
npm run dev:full              # Start both servers

# Build
npm run build                 # Build all pages

# Production
npm start                     # Run production server

# View built files
ls backend/public/assets/pages/
```

## Decision: Why You Were Right ✅

### Your Question:
> "Isn't it better to have own main.js file for every page?"

### Our Answer:
**Absolutely! And here's why:**

1. **True Independence**: Each page is its own app
2. **Smaller Bundles**: Each page loads only what it needs
3. **Framework Freedom**: Use Vue/React/Svelte/vanilla per page
4. **Natural Scaling**: Add pages without affecting others
5. **Backend Symmetry**: Mirrors your `backend/views/pages/` structure

### The Architecture We Implemented:
```
✅ Per-page entry points (main.js)
✅ Independent Vue instances
✅ Optional shared code
✅ Vite multi-entry build
✅ Perfect backend/frontend alignment
```

---

**Ready to implement?** → [02-implementation-plan.md](02-implementation-plan.md)
