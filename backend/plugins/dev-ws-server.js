import fp from 'fastify-plugin';
import { WebSocketServer } from 'ws';

let devServer = null;
const clients = new Set();
let upgradeHandlerRegistered = false;

export default fp(async function (app, opts) {
  // Only initialize in development mode
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  // Only register once per app instance
  if (upgradeHandlerRegistered) {
    return;
  }
  upgradeHandlerRegistered = true;

  // Create WebSocket server attached to the Fastify server
  devServer = new WebSocketServer({ noServer: true });

  // Handle new WebSocket connections
  devServer.on('connection', (ws, request) => {
    console.log('🔌 Dev WebSocket client connected');
    clients.add(ws);

    ws.on('close', () => {
      console.log('🔌 Dev WebSocket client disconnected');
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('🔌 WebSocket error:', error);
      clients.delete(ws);
    });
  });

  // Wait for server to be ready before attaching upgrade handler
  app.ready().then(() => {
    if (!app.server.listeners('upgrade').length) {
      // Only add if no other upgrade handlers exist for this path
      app.server.on('upgrade', (request, socket, head) => {
        if (request.url === '/__dev__/ws') {
          devServer.handleUpgrade(request, socket, head, (ws) => {
            devServer.emit('connection', ws, request);
          });
        } else {
          // Don't destroy the socket, let other handlers process it
          // socket.destroy();
        }
      });
    }
  });

  // Decorate the app with broadcast function
  app.decorate('devBroadcast', (message) => {
    if (!devServer) return;

    const data = JSON.stringify({
      type: message.type,
      data: message.data,
      timestamp: message.timestamp || Date.now(),
    });

    clients.forEach((client) => {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(data);
      }
    });
  });

  console.log('✅ Dev WebSocket server ready at /__dev__/ws');
});
