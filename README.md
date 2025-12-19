# 🚀 Nestless Fastify - Full-Stack Vue + Fastify Application

A modern, high-performance full-stack web application built with **Vue.js 3**, **Fastify**, and **Vite**. Features intelligent development tools, real-time hot reloading, and advanced metrics monitoring.

## ✨ Features

### Core Framework
- ⚡ **Fastify Backend** - High-performance HTTP server
- 🖖 **Vue.js 3** - Progressive frontend framework
- 📦 **Vite** - Ultra-fast build tool and dev server
- 🎨 **Nunjucks Templates** - Server-side template rendering
- 📝 **Multi-page Architecture** - Auto-discovered pages and routes

### Development Experience
- 🔄 **Custom Hot Reload System** - File change detection without nodemon
- 🔌 **WebSocket Communication** - Real-time dev notifications
- 🛠️ **Dev Tools Widget** - Advanced debugging panel in-browser
- 📊 **Request Metrics** - Real-time API performance monitoring
- 🎯 **Intelligent Reload Logic** - Smart page vs. server reloads

### Advanced Features
- 🔐 **Dependency Injection** - Built-in DI container
- 🔌 **Plugin System** - Auto-loadable plugins
- 🛣️ **Auto-discoverable Routes** - Automatic route registration
- 📄 **Middleware Pipeline** - Custom middleware support
- 💾 **Service Layer** - Business logic separation

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or pnpm (recommended)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd fastify-z

# Install dependencies
pnpm install
# or
npm install
```

### Environment Setup

Create a `.env` file in the root directory (optional for development):

```env
NODE_ENV=development
PORT=3000
```

## 📋 Available Scripts

### Development

```bash
# Run backend and frontend dev servers together
npm run dev:full

# Or run them separately
npm run dev:backend    # Fastify server with file watcher (port 3000)
npm run dev:frontend   # Vite dev server (port 5173)
```

### Build

```bash
# Build for production
npm run build

# Build a specific page
npm run build:page --page=about

# Build library
npm run build:lib
```

### Production

```bash
# Start production server
npm start
```

## 📁 Project Structure

```
fastify-z/
├── backend/                           # 🔧 Backend code
│   ├── index.js                      # Main entry point
│   ├── di/                           # Dependency Injection
│   │   ├── container.js
│   │   └── request-container.js
│   ├── middleware/                   # Custom middlewares
│   │   └── dev.middleware.js         # Development request tracking
│   ├── plugins/                      # Fastify plugins (auto-loaded)
│   │   ├── app-setup.js              # App configuration
│   │   ├── dev-metrics.js            # Development metrics tracking
│   │   ├── dev-ws-server.js          # WebSocket for dev reload
│   │   ├── dispatcher.js             # Event dispatcher
│   │   ├── nunjucks.js               # Template engine setup
│   │   ├── routes-loader.js          # Dynamic route loading
│   │   └── vite-dev.js               # Vite dev server integration
│   ├── routes/                       # API routes (auto-loaded)
│   │   ├── frontend.route.js         # Frontend setup
│   │   ├── main.route.js             # Main routes
│   │   ├── user.route.js             # User routes
│   │   ├── debug.route.js            # Debug endpoints
│   │   └── api/
│   │       └── dev.route.js          # Dev API endpoints
│   ├── services/                     # Business logic
│   │   ├── user.service.js
│   │   └── request-id.service.js
│   ├── guards/                       # Route guards
│   ├── interceptors/                 # Response interceptors
│   ├── public/                       # Static files
│   │   ├── dev-reload.js             # Client-side reload listener
│   │   └── pages/                    # Built frontend pages
│   ├── utils/                        # Utilities
│   │   └── watcher.js                # File watcher utility
│   └── views/                        # Nunjucks templates
│       ├── layouts/
│       │   └── base.html             # Base template
│       └── pages/
│           ├── main/
│           ├── about/
│           ├── contact/
│           └── services/
│
├── src/                              # 🎨 Frontend source code
│   ├── pages/                        # Page components (auto-discovered)
│   │   ├── main/
│   │   │   ├── index.vue             # Page component
│   │   │   ├── index.html            # Page template
│   │   │   ├── main.js               # Entry point
│   │   │   └── service.js            # Page data/config
│   │   ├── about/
│   │   ├── contact/
│   │   ├── services/
│   │   └── dev-tools/                # 🛠️ Development tools widget
│   │       ├── index.vue
│   │       └── main.js
│   ├── libs/                         # Reusable libraries
│   │   ├── composables/
│   │   │   └── index.js
│   │   └── utils/
│   │       └── index.js
│   └── shared/                       # Shared code
│       ├── composables/
│       │   ├── index.js
│       │   └── useApi.js             # API client composable
│       ├── stores/                   # Pinia stores
│       │   ├── app.js
│       │   └── index.js
│       ├── styles/
│       │   └── main.css
│       └── utils/
│           ├── api-client.js
│           ├── error-handler.js
│           ├── path-helper.js
│           └── index.js
│
├── docs/                             # 📚 Documentation
│   └── frontend/
│       ├── README.md
│       ├── *-architecture*.md
│       ├── *-completion-report*.md
│       └── ...
│
├── scripts/                          # Build scripts
│   └── build-lib.js
├── vite.config.js                    # Vite configuration
├── tsconfig.json                     # TypeScript config
├── package.json                      # Dependencies
└── start-prod.js                     # Production entry point
```

## 🔄 Development Workflow

### File Watcher & Hot Reload

The project includes a **custom file watcher** that replaces nodemon:

1. **Watches Changes**: Monitors all backend folders (routes, plugins, services, etc.)
2. **WebSocket Communication**: Sends notifications via WebSocket to connected clients
3. **Smart Reloading**:
   - 📝 **Page changes** → Auto-refresh current page, alert for other pages
   - 🔌 **Plugin/Route changes** → Show reload button for user action
   - 🖥️ **Server changes** → Full page reload

### Dev Tools Widget

Access the dev tools on any page with the 🛠️ floating button:

**Tabs:**
- **Status** - Server connection, uptime, manual reload
- **Metrics** - Total requests, response times, error rates, slowest endpoints
- **Routes** - Available debug API endpoints
- **Settings** - Auto-refresh, notifications, refresh interval

## 🔌 Backend Architecture

### Plugin System

Plugins are auto-loaded from `backend/plugins/`. Example plugin:

```javascript
import fp from 'fastify-plugin';

export default fp(async function (app, opts) {
  // Your plugin logic
  console.log('✅ My plugin loaded');
});
```

### Routes

Routes are auto-discovered from `backend/routes/`. Supports nested folders:

```javascript
// backend/routes/api/dev.route.js
export default async function (app, options) {
  app.get('/api/dev/metrics', async (request, reply) => {
    return app.getDevMetrics();
  });
}
```

### Middleware

```javascript
// backend/middleware/custom.middleware.js
export async function customMiddleware(request, reply) {
  // Your middleware logic
}
```

### Dependency Injection

```javascript
// In routes or services
const userService = request.di.get('UserService');
```

## 🖥️ Frontend Architecture

### Page Structure

Each page in `src/pages/[pageName]/` contains:

- **index.vue** - Vue component
- **index.html** - Nunjucks template with Vue mount point
- **main.js** - Vite entry point
- **service.js** - Page configuration and data

Example service.js:

```javascript
export default {
  url: '/',
  handler: async (request, reply) => {
    return reply.render('pages/main/index', {
      title: 'Home Page',
    });
  },
};
```

### Composables

Reusable Vue logic in `src/shared/composables/`:

```javascript
// useApi.js
export const useApi = () => {
  const fetchData = async (endpoint) => {
    const response = await fetch(endpoint);
    return response.json();
  };
  
  return { fetchData };
};
```

## 📡 API Endpoints

### Debug Endpoints

#### Server Status
```
GET /__dev__/status
```
Returns server connection status

#### Manual Reload
```
POST /__dev__/reload
```
Trigger server and page reload

#### Debug Panel
```
GET /__dev__/panel
```
Browser-based debug interface

### Metrics Endpoints

#### Full Metrics
```
GET /api/dev/metrics
```
Complete metrics object with request history

#### Statistics
```
GET /api/dev/stats
```
High-level stats: total requests, avg response time, error rate, etc.

#### Request Logs
```
GET /api/dev/requests?limit=20
```
Last N requests with details

#### API Calls
```
GET /api/dev/api-calls?limit=20
```
Last N API calls specifically

#### Reset Metrics
```
POST /api/dev/reset
```
Clear all collected metrics

## 🎯 Dev Tools Features

### Real-time Monitoring
- ✅ Server connection status
- 📊 Request count and response times
- 🔴 Error rate calculation
- 📍 Endpoint performance analysis

### Quick Actions
- 🔄 Reload server and page
- 📊 Refresh metrics
- ⚙️ Configure settings
- 🔌 Access debug panel

### Settings
- Auto-refresh metrics
- Notification preferences
- Refresh interval customization
- Settings persistence (localStorage)

## 🛠️ Development Tips

### Adding a New Page

1. Create folder: `src/pages/mypage/`
2. Add files:
   ```
   mypage/
   ├── index.html
   ├── index.vue
   ├── main.js
   └── service.js
   ```
3. The page is auto-discovered and available at `/mypage`

### Adding a New Route

1. Create: `backend/routes/myroute.route.js`
2. Export async function with routes
3. Auto-registered on plugin load

### Adding a Plugin

1. Create: `backend/plugins/myplugin.js`
2. Use `fp()` wrapper from fastify-plugin
3. Auto-loaded on server start

### Tracking New Metrics

Use the dev metrics system:
```javascript
const metrics = app.getDevMetrics();
console.log(`Total requests: ${metrics.totalRequests}`);
```

## 🚀 Performance

- ⚡ **Vite** - Instant HMR in development
- 🔥 **Fastify** - One of the fastest Node.js frameworks
- 📦 **Tree-shaking** - Optimized production builds
- 🎯 **Code Splitting** - Automatic chunk loading
- 💾 **Smart Caching** - Asset caching strategies

## 🔐 Production Deployment

```bash
# Build for production
npm run build

# Start production server
npm start
```

The server runs on port 3000 by default. For deployment:

1. Set `NODE_ENV=production`
2. Build frontend: `npm run build`
3. Start server: `npm start`

## 🐛 Troubleshooting

### Dev reload not working
- Check browser console for errors
- Verify WebSocket connection at `/__dev__/ws`
- Ensure dev-tools script loaded in page

### Metrics not showing
- Confirm dev mode is active (`NODE_ENV` not set to production)
- Make some requests to `/api/dev/*` endpoints
- Check browser network tab

### Page not updating
- Check file watcher console output
- Verify Nunjucks cache is disabled in dev mode
- Manually reload page if needed

## 📋 Future Enhancements

### Core Features (Priority High)
- [ ] **Authentication System** - User login/registration
- [ ] **Database Integration** - PostgreSQL/MongoDB support
- [ ] **ORM/Query Builder** - Prisma or TypeORM
- [ ] **API Documentation** - Swagger/OpenAPI integration
- [ ] **Error Handling** - Global error boundaries
- [ ] **Logging System** - Structured logging with levels

### Development Tools (Priority High)
- [ ] **Enhanced Metrics** - Memory usage, CPU, event loop lag
- [ ] **Request Profiler** - Detailed timing breakdown
- [ ] **Database Query Monitor** - Track database operations
- [ ] **Event Timeline** - Visual timeline of events
- [ ] **Session Inspector** - Session and state debugging
- [ ] **Network Inspector** - Request/response details

### Performance (Priority Medium)
- [ ] **Caching Layer** - Redis support
- [ ] **Rate Limiting** - Request rate limiting
- [ ] **Compression** - Gzip/Brotli compression
- [ ] **CDN Integration** - Static asset CDN support
- [ ] **Service Workers** - Offline support
- [ ] **Image Optimization** - Automatic image optimization

### Testing (Priority Medium)
- [ ] **Unit Tests** - Jest test suite
- [ ] **Integration Tests** - API testing
- [ ] **E2E Tests** - Playwright/Cypress
- [ ] **Load Testing** - Performance testing
- [ ] **Coverage Reports** - Test coverage tracking

### Security (Priority High)
- [ ] **CORS Configuration** - Configurable CORS
- [ ] **CSRF Protection** - Token-based protection
- [ ] **Input Validation** - Schema validation
- [ ] **Rate Limiting** - DDoS protection
- [ ] **Security Headers** - Helmet integration
- [ ] **JWT/Sessions** - Authentication tokens

### Frontend Enhancements (Priority Medium)
- [ ] **Form Validation** - Built-in validation library
- [ ] **State Management** - Advanced Pinia patterns
- [ ] **API Error Handling** - Centralized error handling
- [ ] **Loading States** - Global loading indicator
- [ ] **Toast Notifications** - Notification system
- [ ] **Accessibility** - WCAG compliance

### DevOps (Priority Medium)
- [ ] **Docker Support** - Dockerfile and docker-compose
- [ ] **GitHub Actions** - CI/CD workflow
- [ ] **Environment Config** - Multi-environment setup
- [ ] **Health Checks** - Liveness/readiness probes
- [ ] **Monitoring** - New Relic/DataDog integration
- [ ] **Deployment Guides** - Vercel, Railway, Render, etc.

### Documentation (Priority Medium)
- [ ] **API Documentation** - Swagger/OpenAPI docs
- [ ] **Architecture Guides** - Design patterns
- [ ] **Contributing Guide** - Development guidelines
- [ ] **Deployment Guides** - Cloud deployment steps
- [ ] **Video Tutorials** - Getting started videos
- [ ] **Example Projects** - Real-world examples

### Backend Improvements (Priority Medium)
- [ ] **GraphQL Support** - Alternative to REST API
- [ ] **WebSocket API** - Real-time data updates
- [ ] **Job Queue** - Background job processing
- [ ] **Cron Jobs** - Scheduled tasks
- [ ] **File Upload** - Multipart file handling
- [ ] **Email Service** - Email sending capability

### UI/UX (Priority Low)
- [ ] **Theme System** - Dark/light themes
- [ ] **Component Library** - Reusable UI components
- [ ] **Design System** - Figma design tokens
- [ ] **Mobile Responsive** - Mobile optimization
- [ ] **Animation Library** - Smooth transitions
- [ ] **Icon System** - Consistent icon set

## 📚 Documentation

- [Frontend Architecture](./docs/frontend/README.md)
- [Development Setup](./docs/frontend/01-solution-architecture.md)
- [Phase Reports](./docs/frontend/)

## 🤝 Contributing

Contributions are welcome! Please follow the guidelines in [CONTRIBUTING.md](./CONTRIBUTING.md) (to be created).

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## 🙋 Support

For questions or issues, please:
1. Check the documentation in `/docs`
2. Open an issue on GitHub
3. Check the troubleshooting section above

## 🎉 Acknowledgments

- Built with [Fastify](https://www.fastify.io/)
- Frontend powered by [Vue.js](https://vuejs.org/)
- Build tooling by [Vite](https://vitejs.dev/)
- Templating with [Nunjucks](https://mozilla.github.io/nunjucks/)

---

**Last Updated:** December 19, 2025

**Happy Coding! 🚀**
