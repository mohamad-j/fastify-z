import chokidar from 'chokidar';
import path from 'path';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const backendDir = path.join(__dirname, '..');

/**
 * File watcher for development mode
 * Monitors changes in backend folder and classifies them
 */
export class FileWatcher {
  constructor(onChange) {
    this.onChange = onChange;
    this.watcher = null;
    this.isReady = false;
  }

  /**
   * Start watching backend directory
   */
  start() {
    // Watch all backend folders except public and views
    const watchPaths = [
      path.join(backendDir, 'routes/**/*.js'),
      path.join(backendDir, 'plugins/**/*.js'),
      path.join(backendDir, 'services/**/*.js'),
      path.join(backendDir, 'middleware/**/*.js'),
      path.join(backendDir, 'guards/**/*.js'),
      path.join(backendDir, 'interceptors/**/*.js'),
      path.join(backendDir, 'di/**/*.js'),
      path.join(backendDir, 'jobs-handlers/**/*.js'),
      path.join(backendDir, 'views/pages/**/service.js'), // Watch service.js in views
      path.join(backendDir, 'index.js'),
    ];

    this.watcher = chokidar.watch(watchPaths, {
      ignored: /(^|[/\\])\.|node_modules/,
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 300,
        pollInterval: 100,
      },
    });

    this.watcher.on('ready', () => {
      this.isReady = true;
      console.log('👀 File watcher ready');
    });

    this.watcher.on('all', (event, filePath) => {
      if (event === 'change' || event === 'add' || event === 'unlink') {
        const changeInfo = this.classifyChange(filePath);
        if (this.onChange) {
          this.onChange(changeInfo);
        }
      }
    });

    this.watcher.on('error', (error) => {
      console.error('❌ Watcher error:', error);
    });
  }

  /**
   * Classify the file change to determine message type
   */
  classifyChange(filePath) {
    const relativePath = path.relative(backendDir, filePath);
    const parts = relativePath.split(path.sep);
    const folder = parts[0];
    const fileName = path.basename(filePath, '.js');

    let type = 'unknown';
    let name = fileName;

    if (folder === 'routes') {
      type = 'route';
      // Extract route name from filename (e.g., user.route.js -> user)
      name = fileName.replace('.route', '');
    } else if (folder === 'plugins') {
      type = 'plugin';
      // Extract plugin name (e.g., app-setup.js -> app-setup)
      name = fileName;
    } else if (folder === 'views') {
      // Check if it's a service.js file
      if (fileName === 'service') {
        type = 'page-service';
        // Extract page name from path (views/pages/pageName/service.js)
        const pageMatch = relativePath.match(/pages[/\\]([^/\\]+)/);
        name = pageMatch ? pageMatch[1] : 'unknown';
      } else {
        type = 'view';
        // Extract page name from path
        const pageMatch = relativePath.match(/pages[/\\]([^/\\]+)/);
        name = pageMatch ? pageMatch[1] : 'unknown';
      }
    } else if (folder === 'services') {
      type = 'service';
      name = fileName.replace('.service', '');
    } else if (folder === 'middleware') {
      type = 'middleware';
      name = fileName.replace('.middleware', '');
    } else if (folder === 'guards') {
      type = 'guard';
      name = fileName.replace('.guard', '');
    } else if (folder === 'interceptors') {
      type = 'interceptor';
      name = fileName.replace('.interceptor', '');
    } else if (folder === 'di') {
      type = 'di';
      name = fileName;
    } else if (fileName === 'index') {
      type = 'server';
      name = 'server';
    }

    return {
      type,
      name,
      filePath,
      relativePath,
      timestamp: Date.now(),
    };
  }

  /**
   * Stop watching
   */
  stop() {
    if (this.watcher) {
      this.watcher.close();
      console.log('👀 File watcher stopped');
    }
  }
}

export default FileWatcher;
