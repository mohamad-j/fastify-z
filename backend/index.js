import Fastify from 'fastify';
import AutoLoad from '@fastify/autoload';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fastifyStatic from '@fastify/static';
import { container } from './di/container.js';
import { UserService } from './services/user.service.js';
import { RequestContainer } from './di/request-container.js';
import { FileWatcher } from './utils/watcher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isDevelopment = process.env.NODE_ENV !== 'production';

const app = Fastify({ logger: true });

// Register the static file handler
app.register(fastifyStatic, {
  root: join(__dirname, 'public'),
  prefix: '/public/', // all requests with /public/ will be served from the public directory
  decorateReply: false, // the reply decorator has been added by the first plugin registration
});

container.register('UserService', UserService);

app.addHook('onRequest', async (req, reply) => {
  req.di = new RequestContainer(container);
});

app.register(AutoLoad, { dir: join(__dirname, 'plugins') });

app.register(AutoLoad, { dir: join(__dirname, 'routes') });

// Initialize file watcher and WebSocket in development mode
let fileWatcher = null;

if (isDevelopment) {
  fileWatcher = new FileWatcher((changeInfo) => {
    console.log(`📝 ${changeInfo.type}: ${changeInfo.name}`);

    // For page service changes, trigger full reload
    if (changeInfo.type === 'page-service') {
      console.log(`🔄 Page service changed (${changeInfo.name}), triggering reload...`);
      
      app.devBroadcast({
        type: 'reload',
        data: { reason: `Page service ${changeInfo.name} changed` },
      });
      return;
    }

    // Broadcast change to connected clients
    const messageType = changeInfo.type === 'server' ? 'reload' : changeInfo.type;
    const data = {
      type: `${changeInfo.type}:${changeInfo.name}`,
      originalType: changeInfo.type,
      name: changeInfo.name,
      filePath: changeInfo.filePath,
    };

    // For server changes, trigger full reload
    if (changeInfo.type === 'server') {
      app.devBroadcast({
        type: 'reload',
        data: { reason: 'Server file changed' },
      });
    } else {
      // For other changes, send detailed message for smart reloading
      app.devBroadcast({
        type: 'file-change',
        data,
      });
    }
  });

  fileWatcher.start();
}

app.listen({ port: 3000, host: '0.0.0.0'  }, (err, address) => {
  if (err) throw err;
  console.log(`Server ready at ${address}`);

  // Handle graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    if (fileWatcher) {
      fileWatcher.stop();
    }
    app.close();
  });
});
