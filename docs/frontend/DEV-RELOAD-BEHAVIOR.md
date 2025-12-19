# Dev Server Auto-Reload Behavior Guide

## How It Works Now

### Two Different Reload Mechanisms

```
┌─────────────────────────────────────────────────────┐
│         FILE CHANGE DETECTED                        │
└────────────────┬────────────────────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
        ▼                 ▼
┌──────────────┐   ┌─────────────────────┐
│ Template     │   │ Backend Logic       │
│ Change       │   │ Change              │
│ (.html, etc) │   │ (.js in routes,     │
└──────┬───────┘   │  services, etc)     │
       │           └────────┬────────────┘
       │                    │
       ▼                    ▼
  NO SERVER        SERVER RESTARTS
  RESTART          (Full reload)
       │                    │
       └────────┬───────────┘
                │
       ┌────────┴────────────────┐
       │                         │
       ▼                         ▼
  SOCKET STAYS            SOCKET DIES
  ALIVE                   & RECONNECTS
       │                         │
       ▼                         ▼
  Dev-reload sends       Browser waits
  reload message         for reconnection
       │                         │
       ▼                         ▼
  🔄 INSTANT RELOAD      ⚠️ DELAYED RELOAD
  (feels snappy!)        (normal reload)
```

## Configuration

### What Nodemon Watches
```bash
nodemon --watch backend \
        --ignore 'backend/views/**' \
        --ignore 'backend/public/**' \
        --ext js,mjs,json \
        backend/index.js
```

### What Triggers Server Restart
- `backend/di/` - Dependency injection changes
- `backend/guards/` - Auth guards  
- `backend/interceptors/` - Request interceptors
- `backend/middleware/` - Middleware
- `backend/plugins/` - Plugins (including vite-dev.js!)
- `backend/routes/` - Route definitions
- `backend/services/` - Services

### What Does NOT Restart Server
- `backend/views/**` - Nunjucks templates
- `backend/public/**` - Built assets (CSS, JS)
- `src/` - Frontend files
- Other app files

## Why This Matters

### Before (Old Behavior)
```
Edit backend/views/pages/main/index.html
         ↓
Nodemon detects change
         ↓
Server restarts
         ↓
WebSocket connection killed
         ↓
Browser tries to reconnect
         ↓
Page reloads (after delay)
         ⏱️  Takes 2-3 seconds
```

### After (New Behavior)
```
Edit backend/views/pages/main/index.html
         ↓
Nodemon ignores this change
         ↓
Server stays running
         ↓
WebSocket connection stays alive ✅
         ↓
dev-reload sends reload message
         ↓
Browser reloads immediately
         ↓
⚡ Instant refresh (< 1 second)
```

## Usage Examples

### Template Changes (Instant Reload)
Edit: `backend/views/pages/main/index.html`
```html
<h1>{{ pageTitle }}</h1>  <!-- Change this -->
```
→ Browser reloads instantly ⚡ (server doesn't restart)

### Service Changes (Server Restarts)
Edit: `backend/services/user.service.js`
```javascript
getUser() {  // Modify this method
```
→ Browser reloads after server restarts ⏳ (normal restart behavior)

### Route Changes (Server Restarts)
Edit: `backend/routes/main.route.js`
```javascript
export default {
  url: '/new-route'  // Change path
```
→ Browser reloads after server restarts ⏳

### Multiple Changes
Edit templates AND edit a service at the same time:
```
1. Edit backend/views/pages/main/index.html
2. Edit backend/services/user.service.js
3. Save both files
→ Server restarts (because service changed)
→ Browser reloads (waiting for server)
```

## Best Practices

### ✅ DO
1. **Edit templates freely** - They reload instantly
2. **Organize code** - Keep template changes separate
3. **Use dev-reload** - It's automatic, just edit and save
4. **Check console** - Server logs show what triggered restart

### ❌ DON'T
1. Don't edit service files expecting instant reload (needs restart)
2. Don't watch too many paths (slows down detection)
3. Don't ignore too many paths (might miss important changes)

## Server Logs Explanation

### Template Changes (No Restart)
```
📝 File changed: backend/views/pages/main/index.html
📡 Broadcasted to 1 client(s): reload
```
→ File watcher detected, dev-reload signal sent ⚡

### Service Changes (Server Restarts)
```
📝 File changed: backend/services/user.service.js
[nodemon] restarting due to changes...
[nodemon] starting `node backend/index.js`
```
→ Nodemon detected, server restarting ⏳

## Customize Watched Paths

### Watch Additional Paths
Edit `package.json`:
```json
"dev:backend": "nodemon --watch backend --watch config --ignore 'backend/views/**' --ext js,mjs,json backend/index.js"
```

### Ignore Additional Paths
Edit `package.json`:
```json
"dev:backend": "nodemon --watch backend --ignore 'backend/views/**' --ignore 'backend/public/**' --ignore 'backend/logs/**' --ext js,mjs,json backend/index.js"
```

### Only Watch Specific Folders
Edit `package.json`:
```json
"dev:backend": "nodemon --watch backend/routes --watch backend/services --watch backend/plugins --ext js,mjs,json backend/index.js"
```

## Troubleshooting

### Page Not Reloading on Template Change?
1. Check browser console for connection status
2. Hard refresh: Ctrl+Shift+R
3. Check server logs for `📡 Broadcasted to` message

### Server Restarting Too Often?
1. Check what files are triggering restart
2. Look at nodemon logs in terminal
3. Add more `--ignore` patterns if needed

### Server Not Restarting on Logic Changes?
1. Verify file is in a watched path
2. Check that `--watch backend` is in package.json
3. Restart dev server: Ctrl+C then `npm run dev:full`

## File Structure

```
backend/
├── views/              ← IGNORED (no server restart)
│   └── pages/main/index.html
├── public/             ← IGNORED (no server restart)
├── routes/             ← WATCHED (server restarts)
├── services/           ← WATCHED (server restarts)
├── plugins/            ← WATCHED (server restarts)
├── middleware/         ← WATCHED (server restarts)
├── guards/             ← WATCHED (server restarts)
├── interceptors/       ← WATCHED (server restarts)
└── di/                 ← WATCHED (server restarts)
```

## Performance Notes

- **Template changes**: Ultra-fast (instant reload)
- **Logic changes**: Normal (server restarts, then reload)
- **Zero CPU overhead**: Only watches essential paths
- **Clean terminal**: Less noise from ignored files

## Summary

- ✅ Template changes = **instant reload** (no server restart)
- ✅ Logic changes = **normal reload** (server restarts)
- ✅ WebSocket stays alive for templates
- ✅ Automatic fallback to full reload on logic changes
- ✅ Best of both worlds: speed + reliability
