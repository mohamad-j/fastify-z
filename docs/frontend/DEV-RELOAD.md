# Hot Reload Dev Server

## Overview

The dev reload system automatically refreshes your browser when you make changes to backend files during development. This includes template changes, route definitions, and service files.

## How It Works

```
┌─────────────────────────────────────────────┐
│  Your Editor                                 │
│  (Edit backend files)                       │
└────────────┬────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────┐
│  File Watcher (Chokidar)                    │
│  backend/plugins/vite-dev.js                │
│  - Watches: backend/views, routes, services│
└────────────┬────────────────────────────────┘
             │ Change detected
             ▼
┌─────────────────────────────────────────────┐
│  WebSocket Server                           │
│  (Running on Fastify)                      │
│  Debounces changes (500ms)                  │
└────────────┬────────────────────────────────┘
             │ Broadcasts: { type: 'reload' }
             ▼
┌─────────────────────────────────────────────┐
│  Browser                                    │
│  /public/dev-reload.js                      │
│  window.location.reload()                   │
└─────────────────────────────────────────────┘
```

## Features

### ✅ Automatic Watching
Monitors these directories in real-time:
- `backend/views/` - Nunjucks templates
- `backend/routes/` - Route handlers
- `backend/services/` - Service files

### ✅ Debouncing
- Waits 800ms after last change before reloading
- Prevents multiple reloads for rapid edits

### ✅ Client Notifications
- Toast notifications in browser corner
- Connection status indicators
- Error/success messages

### ✅ Auto-Reconnect
- Attempts to reconnect if connection drops
- Up to 10 reconnection attempts (3s interval)
- User-friendly error messages

### ✅ Development-Only
- Disabled in production mode
- Zero overhead in production builds

## What Triggers a Reload

### Template Changes
Edit `backend/views/pages/main/index.html`:
```html
<h1>{{ pageTitle }}</h1>  <!-- Change this text -->
```
→ Browser automatically reloads ✨

### Route Changes
Edit `backend/views/pages/main/service.js`:
```javascript
const appConfig = {
  pageTitle: 'New Title',  // Change this
};
```
→ Browser automatically reloads ✨

### Service Changes
Edit `backend/services/user.service.js`:
```javascript
// Add or modify any method
```
→ Browser automatically reloads ✨

## Browser Notifications

### Connection Successful
```
🔌 Connected to dev server
```
Green notification appears when dev reload connects.

### File Changed
```
🔄 Refreshing page...
```
Blue notification shows when files changed and reload starts.

### Connection Lost
```
⚠️ Dev server disconnected
```
Yellow warning when connection drops.

### Connection Error
```
❌ Dev server connection error
```
Red error if unable to connect or reconnect.

## Architecture Details

### Backend: WebSocket Server
**Location**: `backend/plugins/vite-dev.js`

```javascript
// Creates WebSocket server on Fastify
const wss = new WebSocketServer({ 
  server: fastify.server, 
  path: '/__dev__/ws' 
});

// Watches file changes
const watcher = chokidar.watch(watchPaths, {
  awaitWriteFinish: { stabilityThreshold: 500 }
});

// Broadcasts reload message
broadcast({ type: 'reload' });
```

### Frontend: Client Script
**Location**: `backend/public/dev-reload.js`

```javascript
// Connects to WebSocket
const ws = new WebSocket('ws://localhost:3000/__dev__/ws');

// On message, reload page
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.type === 'reload') {
    window.location.reload();
  }
};
```

### Template Integration
**Location**: `backend/views/layouts/base.html`

```html
<!-- Only loaded in development -->
{% if isDev %}
<script src="/public/dev-reload.js"></script>
{% endif %}
```

## Configuration

### Watching Paths
Edit `backend/plugins/vite-dev.js` to watch additional directories:

```javascript
const watchPaths = [
  path.join(process.cwd(), 'backend/views'),
  path.join(process.cwd(), 'backend/routes'),
  path.join(process.cwd(), 'backend/services'),
  path.join(process.cwd(), 'backend/guards'),  // Add this
];
```

### Debounce Timing
Change how long to wait before reloading:

```javascript
// In vite-dev.js
debounceTimer = setTimeout(() => {
  broadcast({ type: 'reload' });
}, 1000);  // Wait 1000ms instead of 800ms
```

### Auto-Reconnect Attempts
Configure reconnection behavior:

```javascript
// In dev-reload.js
const MAX_RECONNECT_ATTEMPTS = 10;      // Max 10 tries
const RECONNECT_INTERVAL = 3000;        // Wait 3 seconds between tries
```

## Browser Console Output

When dev reload is active, you'll see:

```javascript
✅ Dev reload client active

// When connected
🔌 Connected to dev reload server

// When server sends reload signal
🔄 Refreshing page due to file changes...

// On error
⚠️ Dev server disconnected
```

## Troubleshooting

### Dev Reload Not Working

1. **Check WebSocket connection**
   ```javascript
   // Open DevTools Console
   console.log('WebSocket ready:', typeof WebSocket !== 'undefined');
   ```

2. **Verify server is watching files**
   ```
   Look for: ✅ Hot reload dev server ready
   Look for: 📁 Watching: backend\views, backend\routes, backend\services
   ```

3. **Check file change detection**
   ```
   Save a template file and look for:
   📝 File changed: backend/views/pages/main/index.html
   ```

4. **Check browser notifications**
   - Allow browser notifications
   - Check browser corner for connection status

### Connection Drops

Dev reload will automatically attempt to reconnect. If reconnection fails:

1. Hard refresh: Ctrl+Shift+R (or Cmd+Shift+R on Mac)
2. Clear browser cache if needed
3. Restart dev server: `npm run dev:full`

### Multiple Reloads

If page reloads too frequently:

1. Increase debounce timeout in `vite-dev.js`
2. Check if your editor is triggering multiple file saves
3. Look for automated tools modifying files

## Performance Notes

- **No performance impact**: Dev reload only loads in development
- **Lightweight**: Single WebSocket connection per browser
- **Efficient**: Debouncing prevents excessive reloads
- **Auto-cleanup**: Connection closes when page unloads

## Files Reference

- **Plugin**: [backend/plugins/vite-dev.js](../../backend/plugins/vite-dev.js)
- **Client**: [backend/public/dev-reload.js](../../backend/public/dev-reload.js)
- **Template**: [backend/views/layouts/base.html](../../backend/views/layouts/base.html)

## Usage

Simply run development server as normal:

```bash
npm run dev:full
```

Dev reload is automatically active! Make any changes to templates, routes, or services and watch your browser refresh instantly.

No additional setup needed. ✨
