import fp from 'fastify-plugin';
import chokidar from 'chokidar';
import WebSocket, { WebSocketServer } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default fp(async function viteDevPlugin(fastify, options) {
  if (process.env.NODE_ENV === 'production') {
    console.log('⏭️  Dev mode disabled in production');
    return;
  }

  // Store reference to Vite dev server configuration for HMR
  fastify.decorate('viteHmrConfig', {
    protocol: 'ws',
    host: 'localhost',
    port: 5173,
  });

  // Create WebSocket Server on Fastify for hot reload
  const wss = new WebSocketServer({ server: fastify.server, path: '/__dev__/ws' });
  let clients = new Set();

  wss.on('connection', (ws) => {
    clients.add(ws);
    console.log(`🔌 Dev client connected (${clients.size} total)`);

    ws.on('close', () => {
      clients.delete(ws);
      console.log(`🔌 Dev client disconnected (${clients.size} remaining)`);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error.message);
    });
  });

  // Helper to broadcast messages to all connected clients
  const broadcast = (message) => {
    const payload = JSON.stringify(message);
    let sent = 0;
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
        sent++;
      }
    });
    if (sent > 0) {
      console.log(`📡 Broadcasted to ${sent} client(s): ${message.type}`);
    }
  };

  // Watch for file changes in backend
  const watchPaths = [
    path.join(process.cwd(), 'backend/views'),
    path.join(process.cwd(), 'backend/routes'),
    path.join(process.cwd(), 'backend/services'),
  ];

  const watcher = chokidar.watch(watchPaths, {
    persistent: true,
    awaitWriteFinish: {
      stabilityThreshold: 500,
      pollInterval: 100,
    },
    ignored: /(node_modules|\.git)/,
  });

  let debounceTimer = null;
  const debounceReload = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      broadcast({
        type: 'reload',
        timestamp: new Date().toISOString(),
      });
    }, 800); // Wait 800ms after last change
  };

  watcher.on('change', (filePath) => {
    const relPath = path.relative(process.cwd(), filePath);
    console.log(`📝 File changed: ${relPath}`);
    debounceReload();
  });

  watcher.on('add', (filePath) => {
    const relPath = path.relative(process.cwd(), filePath);
    console.log(`✨ File added: ${relPath}`);
    debounceReload();
  });

  watcher.on('unlink', (filePath) => {
    const relPath = path.relative(process.cwd(), filePath);
    console.log(`🗑️  File deleted: ${relPath}`);
    debounceReload();
  });

  watcher.on('error', (error) => {
    console.error('Watcher error:', error);
  });

  // Cleanup on server close
  fastify.addHook('onClose', async () => {
    await watcher.close();
    wss.close();
    console.log('🛑 Dev watcher and WebSocket server closed');
  });

  console.log('✅ Hot reload dev server ready');
  console.log(`📁 Watching: ${watchPaths.map(p => path.relative(process.cwd(), p)).join(', ')}`);
});
