# Technical Specifications: Advanced Implementation Details

## Table of Contents
1. [Auto Route Discovery Algorithm](#auto-route-discovery-algorithm)
2. [Vite Integration Architecture](#vite-integration-architecture)
3. [State Management Pattern](#state-management-pattern)
4. [API Communication Protocol](#api-communication-protocol)
5. [Build & Deployment Process](#build--deployment-process)
6. [Performance Optimization](#performance-optimization)
7. [Security Considerations](#security-considerations)

---

## Auto Route Discovery Algorithm

### Overview
The auto-route discovery system scans `backend/views/pages/*/service.js` files and automatically registers routes with Fastify without manual configuration.

### Algorithm Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Application Startup (backend/index.js)                      │
└─────────────────────────┬───────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Load plugins (routes-loader.js triggers)                    │
└─────────────────────────┬───────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ discoverPages() → Read /backend/views/pages/*/service.js    │
└─────────────────────────┬───────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ For each service.js:                                        │
│ • Import module dynamically                                 │
│ • Validate configuration                                    │
│ • Extract metadata                                          │
└─────────────────────────┬───────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ registerPage() → Add route to Fastify                       │
│ • HTTP method (GET, POST, etc.)                             │
│ • URL path                                                  │
│ • Handler function                                          │
│ • Optional schema validation                                │
│ • Optional middleware                                       │
└─────────────────────────┬───────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ [DEV MODE] Watch for new/changed service.js files          │
│ • chokidar monitors directory                               │
│ • On add: Register new page                                 │
│ • On change: Log notification (restart required)            │
│ • On delete: Remove from filesystem                         │
└─────────────────────────────────────────────────────────────┘
```

### Implementation Details

#### Route Configuration Schema

```typescript
interface PageServiceExport {
  // Required
  url: string;                          // e.g., '/', '/about', '/users/:id'
  method?: 'GET' | 'POST' | ...;        // Default: GET
  handler: FastifyHandler;               // (request, reply) => void | object

  // Optional
  schema?: {
    params?: JSONSchema;                // URL parameters validation
    querystring?: JSONSchema;           // Query string validation
    body?: JSONSchema;                  // Request body validation
    response?: { [statusCode]: JSONSchema };
  };
  preHandler?: FastifyHook | FastifyHook[];  // Middleware hooks
  
  // Metadata (optional)
  title?: string;                       // Page title for nav
  description?: string;                 // Page description
  requiresAuth?: boolean;               // Authentication required
  roles?: string[];                     // Required roles
}
```

#### Example Page Service

```javascript
// backend/views/pages/users/service.js
export default {
  url: '/users/:id',
  method: 'GET',
  schema: {
    params: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', pattern: '^[0-9]+$' }
      }
    }
  },
  preHandler: [authGuard, rateLimiter],
  async handler(request, reply) {
    const userId = request.params.id;
    const user = await this.di.UserService.findById(userId);

    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    return reply.render('pages/users/index.html', {
      title: `User: ${user.name}`,
      pageName: 'users',
      pageProps: JSON.stringify(user),
      user,
    });
  }
};
```

#### Error Handling in Discovery

```javascript
// backend/plugins/routes-loader.js - Error scenarios

// Scenario 1: Missing handler
// ❌ Error: "Page users: Missing or invalid handler"
export default { url: '/' }; // Missing handler

// Scenario 2: Missing URL
// ❌ Error: "Page users: Missing URL"
export default { handler: () => {} };

// Scenario 3: Invalid HTTP method
// ❌ Error: "Page users: Invalid HTTP method"
export default {
  url: '/',
  method: 'INVALID',
  handler: () => {}
};

// Scenario 4: Handler is not a function
// ❌ Error: "Page users: Missing or invalid handler"
export default {
  url: '/',
  handler: 'not a function'
};
```

### File Watching (Development Mode)

```javascript
// Using chokidar for efficient file monitoring
const watcher = chokidar.watch(`${pagesDir}/*/service.js`, {
  // Ignore common non-source files
  ignored: /(^|[\/\\])\.|node_modules/,
  
  // Keep watcher active
  persistent: true,
  
  // Wait 100ms after file write before triggering
  awaitWriteThreshold: 100,
  
  // Skip initial scan (already done)
  ignoreInitial: true,
});

// Events:
watcher.on('add', filePath => {
  // New page added → Register immediately
});

watcher.on('change', filePath => {
  // Existing page changed → Notify user (restart needed)
  // Note: Can't hot-reload backend code without restart
});

watcher.on('unlink', filePath => {
  // Page deleted → Log notification
});
```

### Recursive Route Discovery

Support for nested pages:

```
backend/views/pages/
├── main/
│   ├── index.html
│   └── service.js            → GET /
│
├── admin/
│   ├── dashboard/
│   │   ├── index.html
│   │   └── service.js        → GET /admin/dashboard
│   │
│   ├── users/
│   │   ├── index.html
│   │   └── service.js        → GET /admin/users
│   │
│   └── service.js (if exists) → Catches /admin
│
└── api/
    └── v1/
        ├── posts/
        │   └── service.js    → GET /api/v1/posts
```

**Implementation**: The `discoverPages()` function recursively scans directories and extracts the URL path from the directory structure.

---

## Vite Integration Architecture

### Dual-Mode Development

#### Development Mode (npm run dev:full)

```
Client Request
     ↓
  Fastify (Port 3000)
     ↓
Vite Dev Middleware
     ↓
Nunjucks Template Engine
     ├─ Renders HTML with injected Vite scripts
     └─ Includes: <script src="/@vite/client"></script>
     ↓
Browser receives HTML
     ↓
Vite Client connects (WebSocket)
     ├─ HMR (Hot Module Replacement)
     └─ Live updates without refresh
     ↓
Vue Component loads from Dev Server
     ↓
Hydration & Interactive State
```

#### Production Mode (npm start)

```
Client Request
     ↓
  Fastify (Port 3000)
     ↓
Nunjucks Template Engine
     ├─ Renders static HTML
     └─ References pre-built assets
     ↓
Browser receives HTML
     ↓
Loads bundled Vue JS
     ↓
Mounts components (no HMR needed)
```

### Vite Configuration Strategy

#### Multi-Entry Build

The current setup uses environment variables to select which page to build:

```bash
npm_config_page=main vite build  # Builds src/pages/main/index.vue
npm_config_page=contact vite build  # Builds src/pages/contact/index.vue
```

**Limitation**: Requires separate builds per page, leading to duplicate code.

**Improved Approach** (Recommended for future):

```javascript
// vite.config.js - Single unified build
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/pages/main/index.vue'),
        contact: resolve(__dirname, 'src/pages/contact/index.vue'),
        about: resolve(__dirname, 'src/pages/about/index.vue'),
      },
      output: {
        entryFileNames: 'pages/[name]/[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
```

This generates:
```
dist/
├── pages/
│   ├── main/main.js
│   ├── contact/contact.js
│   └── about/about.js
├── chunks/
│   ├── shared-abc123.js    # Shared between pages
│   ├── vendor-def456.js
└── assets/
    ├── style-xyz789.css
```

### HMR (Hot Module Replacement) Flow

```
Client Browser                    Fastify (Dev Server)
     │                                   │
     │  ─ Make Request                   │
     ├──────────────────────────────────→│
     │                                   │
     │  ← HTML + Vite Client             │
     │←──────────────────────────────────┤
     │                                   │
     │  (Vite client script runs)        │
     │                                   │
     │  ─ WebSocket Connection           │
     ├──────────────────────────────────→│
     │   ws://localhost:5173             │
     │                                   │
     │                                   │ (Dev makes changes)
     │                                   │ src/pages/main/index.vue
     │                                   │
     │  ← HMR Update Message             │
     │←──────────────────────────────────┤
     │   {                               │
     │     type: 'update',               │
     │     event: 'vue-reload',          │
     │     path: '/src/pages/main'       │
     │   }                               │
     │                                   │
     │  (Vue component hot-updates)      │
     │  → Re-render without refresh      │
```

### Asset Serving Strategy

#### Development
- Vite dev server serves source files directly
- No bundling
- Fast rebuild on change
- Source maps for debugging

#### Production
- Pre-built assets in `backend/public/assets/`
- Cache-busted filenames: `main-a1b2c3d4.js`
- Static serving with long cache headers
- Optional CDN delivery

---

## State Management Pattern

### Pinia Store Architecture

```
┌──────────────────────────────────────┐
│      Vue Components                  │
│  (src/pages/*/index.vue)             │
└────────────────┬─────────────────────┘
                 │
            Pinia Actions
                 │
    ┌────────────┴────────────┐
    ↓                         ↓
┌─────────────┐         ┌──────────┐
│ useMainStore│         │useUserStore
│             │         │
│ • user      │         │ • users[]
│ • settings  │         │ • selected
│ • theme     │         │ • loading
│             │         │
│ Actions:    │         │ Actions:
│ - fetchUser │         │ - fetchUsers
│ - logout    │         │ - selectUser
│ - setTheme  │         │ - updateUser
└─────────────┘         └──────────┘
    │                         │
    └────────────┬────────────┘
                 ↓
      ┌──────────────────────┐
      │   API Communication  │
      │  (src/utils/api.js)  │
      │                      │
      │ • GET /api/*         │
      │ • POST /api/*        │
      │ • Error handling     │
      └──────────────────────┘
                 │
                 ↓
      ┌──────────────────────┐
      │  Fastify Backend     │
      │  (Port 3000)         │
      │                      │
      │ Routes:              │
      │ • GET /api/users     │
      │ • POST /api/contact  │
      └──────────────────────┘
```

### Store Definition Pattern

```javascript
// src/stores/user.js
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useUserStore = defineStore('user', () => {
  // State
  const users = ref([]);
  const selectedUserId = ref(null);
  const isLoading = ref(false);
  const error = ref(null);

  // Computed
  const selectedUser = computed(() =>
    users.value.find(u => u.id === selectedUserId.value)
  );

  const userCount = computed(() => users.value.length);

  // Actions
  async function fetchUsers() {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await fetch('/api/users');
      if (!response.ok) throw new Error(response.statusText);

      users.value = await response.json();
    } catch (err) {
      error.value = err.message;
    } finally {
      isLoading.value = false;
    }
  }

  function selectUser(userId) {
    selectedUserId.value = userId;
  }

  function clearSelection() {
    selectedUserId.value = null;
  }

  return {
    // State
    users,
    selectedUserId,
    isLoading,
    error,

    // Computed
    selectedUser,
    userCount,

    // Actions
    fetchUsers,
    selectUser,
    clearSelection,
  };
});
```

### Usage in Components

```vue
<script setup>
import { useUserStore } from '@/stores/user.js';

const userStore = useUserStore();

// Direct access to state
console.log(userStore.users);
console.log(userStore.isLoading);

// Computed properties
console.log(userStore.selectedUser);
console.log(userStore.userCount);

// Actions
await userStore.fetchUsers();
userStore.selectUser(1);
</script>

<template>
  <div v-if="userStore.isLoading">Loading...</div>
  <div v-else-if="userStore.error">{{ userStore.error }}</div>
  <div v-else>
    <p>Total users: {{ userStore.userCount }}</p>
    <div v-for="user in userStore.users" :key="user.id">
      {{ user.name }}
    </div>
  </div>
</template>
```

---

## API Communication Protocol

### Request/Response Format

#### Standard REST Endpoint

```javascript
// Backend: backend/routes/api/posts.js
export default async function(fastify) {
  // GET /api/posts?page=1&limit=10&sort=created_at
  fastify.get('/posts', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          sort: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: { type: 'object' },
            },
            pagination: { type: 'object' },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { page = 1, limit = 10, sort = 'created_at' } = request.query;
    
    const posts = await fastify.db.posts.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sort]: 'asc' },
    });

    const total = await fastify.db.posts.count();

    return {
      data: posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  });
}
```

#### Frontend API Usage

```javascript
// src/composables/useApi.js
import { ref } from 'vue';

export function usePosts(options = {}) {
  const posts = ref([]);
  const isLoading = ref(false);
  const error = ref(null);
  const pagination = ref(null);

  async function fetchPosts(page = 1, limit = 10) {
    isLoading.value = true;
    error.value = null;

    try {
      const query = new URLSearchParams({ page, limit });
      const response = await fetch(`/api/posts?${query}`);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      posts.value = result.data;
      pagination.value = result.pagination;
    } catch (err) {
      error.value = err.message;
    } finally {
      isLoading.value = false;
    }
  }

  return { posts, isLoading, error, pagination, fetchPosts };
}
```

### Error Handling Pattern

#### Standardized Error Response

```javascript
// All API errors follow this format:
{
  statusCode: 400,
  error: 'Bad Request',
  message: 'Invalid input: email is required',
  validation?: {
    body: [
      {
        path: '.email',
        message: 'must be string',
      },
    ],
  },
}
```

#### Frontend Error Handler

```javascript
// src/utils/error-handler.js
export class ApiError extends Error {
  constructor(response) {
    super(response.message);
    this.status = response.statusCode;
    this.code = response.error;
    this.validation = response.validation;
  }

  isValidation() {
    return this.status === 400 && this.validation;
  }

  getFieldErrors(field) {
    if (!this.validation) return [];
    return this.validation[field] || [];
  }
}

export async function handleApiResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(data);
  }

  return data;
}

// Usage:
try {
  const data = await fetch('/api/users').then(handleApiResponse);
} catch (err) {
  if (err instanceof ApiError) {
    if (err.isValidation()) {
      // Show validation errors
      const emailErrors = err.getFieldErrors('body');
    } else {
      // Show error message
      console.error(err.message);
    }
  }
}
```

### Authentication Pattern

#### Token-Based Auth

```javascript
// src/stores/auth.js
export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('auth_token'));
  const user = ref(null);

  async function login(email, password) {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    token.value = data.token;
    user.value = data.user;

    // Store token
    localStorage.setItem('auth_token', data.token);
  }

  async function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('auth_token');
  }

  return { token, user, login, logout };
});

// Add token to API requests
fetch('/api/protected', {
  headers: {
    'Authorization': `Bearer ${authStore.token}`,
  },
});
```

---

## Build & Deployment Process

### Local Development Build

```bash
# Full development setup
npm run dev:full

# This runs:
# • Fastify server on port 3000
# • Vite dev server on port 5173
# • File watchers for both backend and frontend
```

### Production Build Process

```bash
# Build frontend
npm run build

# Steps:
# 1. Vite bundles all Vue components
# 2. Generates dist/manifest.json with asset mapping
# 3. Copies built assets to backend/public/assets/
# 4. Creates optimized, cache-busted files

# Then start server
npm start

# Fastify serves:
# • Nunjucks-rendered HTML (from backend/views/)
# • Built Vue bundles (from backend/public/assets/)
# • API endpoints
```

### Docker Deployment

#### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN npm install -g pnpm && pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build frontend
RUN npm run build

# Expose port
EXPOSE 3000

# Start server
CMD ["npm", "start"]
```

#### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      PORT: 3000
    volumes:
      - ./data:/app/data
```

---

## Performance Optimization

### Code Splitting Strategy

```javascript
// vite.config.js - Intelligent chunk splitting
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vendor code in separate chunk
          if (id.includes('node_modules')) {
            if (id.includes('vue')) {
              return 'vue';
            }
            return 'vendor';
          }

          // Shared utilities
          if (id.includes('src/utils') || id.includes('src/composables')) {
            return 'shared';
          }

          // Page-specific chunks
          if (id.includes('src/pages')) {
            const match = id.match(/\/pages\/([^/]+)\//);
            if (match) {
              return `page-${match[1]}`;
            }
          }
        },
      },
    },
  },
});
```

**Result**:
```
dist/
├── pages/
│   ├── main-abc123.js      (Page-specific)
│   └── contact-def456.js   (Page-specific)
├── vendor-xyz789.js        (Shared vendors)
├── shared-pqr012.js        (Shared utilities)
├── vue-stu345.js           (Vue framework)
└── style-vwx678.css        (Global styles)
```

### Lazy Loading Components

```vue
<template>
  <div>
    <Header />
    
    <Suspense>
      <template #default>
        <UserList />
      </template>
      <template #fallback>
        <div>Loading...</div>
      </template>
    </Suspense>
  </div>
</template>

<script setup>
import { defineAsyncComponent } from 'vue';
import Header from '@/components/Header.vue';

// Only loads when needed
const UserList = defineAsyncComponent(() =>
  import('@/components/UserList.vue')
);
</script>
```

### Caching Strategy

```javascript
// backend/index.js
import fastifyStatic from '@fastify/static';

app.register(fastifyStatic, {
  root: join(__dirname, 'public'),
  prefix: '/public/',
  constraints: {},
  // Long cache for hashed assets
  maxAge: process.env.NODE_ENV === 'production' ? '1y' : '1h',
});

// Set cache headers
app.addHook('onSend', (request, reply, payload, done) => {
  // Cache busted assets (contain hash)
  if (request.url.includes('-[a-f0-9]{8}')) {
    reply.cache('1y');
  }
  // HTML pages (no cache)
  else if (request.url.endsWith('.html') || !request.url.includes('.')) {
    reply.cache('0');
  }
  done(null, payload);
});
```

---

## Security Considerations

### Content Security Policy (CSP)

```javascript
// backend/plugins/security.js
import fp from 'fastify-plugin';

export default fp(async (fastify) => {
  fastify.addHook('onSend', (request, reply, payload, done) => {
    const isDev = process.env.NODE_ENV !== 'production';

    const csp = isDev
      ? // Development: Allow Vite dev server
        "default-src 'self' ws://localhost:5173 http://localhost:5173; " +
        "script-src 'self' 'unsafe-inline' http://localhost:5173; " +
        "style-src 'self' 'unsafe-inline' http://localhost:5173"
      : // Production: Strict CSP
        "default-src 'self'; " +
        "script-src 'self'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data: https:; " +
        "font-src 'self'";

    reply.header('Content-Security-Policy', csp);
    done(null, payload);
  });
});
```

### CSRF Protection

```javascript
// backend/plugins/csrf.js
import fp from 'fastify-plugin';
import csrf from '@fastify/csrf-protection';

export default fp(async (fastify) => {
  fastify.register(csrf, {
    sessionPlugin: '@fastify/session',
  });

  // Middleware for non-safe methods
  fastify.addHook('onRequest', async (request, reply) => {
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
      await request.csrfProtection();
    }
  });
});
```

### Input Validation

```javascript
// All API endpoints should validate input
fastify.post('/api/users', {
  schema: {
    body: {
      type: 'object',
      required: ['name', 'email', 'password'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          maxLength: 100,
        },
        email: {
          type: 'string',
          format: 'email',
        },
        password: {
          type: 'string',
          minLength: 8,
          pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)',
        },
      },
    },
  },
}, async (request, reply) => {
  // Input is automatically validated by Fastify
  // Invalid input returns 400 with validation errors
});
```

### Secrets Management

```bash
# .env (in .gitignore)
DATABASE_URL=postgresql://user:pass@localhost/db
API_KEY=secret-key
JWT_SECRET=another-secret

# .env.example (in git)
DATABASE_URL=
API_KEY=
JWT_SECRET=
```

```javascript
// Load env variables
import dotenv from 'dotenv';
dotenv.config();

const dbUrl = process.env.DATABASE_URL;
```

---

## Monitoring & Debugging

### Logging Strategy

```javascript
// All requests logged
fastify.addHook('onRequest', async (request, reply) => {
  fastify.log.info({
    method: request.method,
    url: request.url,
    ip: request.ip,
    timestamp: new Date().toISOString(),
  });
});

// All errors logged
fastify.setErrorHandler((error, request, reply) => {
  fastify.log.error({
    error: error.message,
    stack: error.stack,
    url: request.url,
    method: request.method,
  });

  reply.status(error.statusCode || 500).send({
    error: 'Internal Server Error',
  });
});
```

### Performance Monitoring

```javascript
// Track request duration
fastify.addHook('onRequest', async (request) => {
  request.startTime = Date.now();
});

fastify.addHook('onResponse', async (request, reply) => {
  const duration = Date.now() - request.startTime;

  if (duration > 1000) {
    fastify.log.warn(`Slow request: ${request.url} took ${duration}ms`);
  }
});
```

---

**Next**: Start Phase 1 from [02-implementation-plan.md](02-implementation-plan.md)
