/**
 * Dev Reload Client
 * Connects to backend WebSocket server and handles intelligent reloading
 * - Auto-refresh page if current page changed
 * - Show alert if another page changed
 * - Show reload button for plugin/route/service changes
 * - Injects dev-tools widget into all pages
 */

(function () {
  // Only run in development
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return;
  }

  let reconnectAttempts = 0;
  const MAX_RECONNECT_ATTEMPTS = 10;
  const RECONNECT_INTERVAL = 3000;
  let reconnectTimer = null;

  // Inject dev-tools widget into the page
  function injectDevTools() {
    // Create container for dev-tools
    const devToolContainer = document.createElement('div');
    devToolContainer.id = 'dev-tool';
    document.body.appendChild(devToolContainer);

    // Load dev-tools script
    const devToolScript = document.createElement('script');
    devToolScript.type = 'module';
    devToolScript.src = 'http://localhost:5173/pages/dev-tools/main.js';
    devToolScript.onerror = () => {
      console.warn('⚠️ Failed to load dev-tools from Vite dev server');
    };
    document.body.appendChild(devToolScript);

    console.log('✅ Dev-tools widget injected');
  }

  // Get current page name from URL
  function getCurrentPageName() {
    const path = window.location.pathname;
    // Extract page name from path (e.g., /about -> about, / -> main)
    const parts = path.split('/').filter(p => p);
    return parts.length > 0 ? parts[0] : 'main';
  }

  function createNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      padding: 12px 20px;
      background: ${
        type === 'error'
          ? '#f56565'
          : type === 'success'
            ? '#48bb78'
            : type === 'warning'
              ? '#ed8936'
              : '#4299e1'
      };
      color: white;
      border-radius: 4px;
      z-index: 999999;
      font-family: monospace;
      font-size: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.opacity = '0';
      notification.style.transition = 'opacity 0.3s';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  function createReloadButton() {
    // Check if button already exists
    if (document.getElementById('dev-reload-button')) {
      return;
    }

    const button = document.createElement('button');
    button.id = 'dev-reload-button';
    button.textContent = '🔄 Reload Server & Page';
    button.style.cssText = `
      position: fixed;
      bottom: 100px;
      right: 20px;
      padding: 10px 16px;
      background: #4299e1;
      color: white;
      border: none;
      border-radius: 4px;
      font-family: monospace;
      font-size: 12px;
      cursor: pointer;
      z-index: 999998;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      transition: all 0.2s;
    `;

    button.onmouseover = () => {
      button.style.background = '#3182ce';
      button.style.transform = 'scale(1.05)';
    };

    button.onmouseout = () => {
      button.style.background = '#4299e1';
      button.style.transform = 'scale(1)';
    };

    button.onclick = () => {
      createNotification('⏳ Reloading...', 'info');
      // Call debug reload endpoint
      fetch('/__dev__/reload', { method: 'POST' }).then(() => {
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }).catch(err => {
        console.error('Failed to reload server:', err);
        createNotification('❌ Failed to reload server', 'error');
        // Fallback to page reload
        setTimeout(() => {
          window.location.reload();
        }, 500);
      });
    };

    document.body.appendChild(button);
  }

  function removeReloadButton() {
    const button = document.getElementById('dev-reload-button');
    if (button) {
      button.remove();
    }
  }

  // Add animation keyframes
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(style);

  function connectWebSocket() {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.hostname}:${window.location.port}/__dev__/ws`;

      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('🔌 Connected to dev reload server');
        createNotification('🔌 Connected to dev server', 'success');
        reconnectAttempts = 0;
        clearTimeout(reconnectTimer);
        removeReloadButton();
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          // Full page reload (server file or index.js changed)
          if (message.type === 'reload') {
            console.log('🔄 Server file changed, refreshing page...');
            createNotification('🔄 Server restarting...', 'info');
            setTimeout(() => {
              window.location.reload();
            }, 500);
            return;
          }

          // Intelligent file change handling
          if (message.type === 'file-change') {
            const data = message.data;
            const changeType = data.originalType;
            const changeName = data.name;

            console.log(`📝 File change detected: ${changeType}:${changeName}`);

            if (changeType === 'page' || changeType === 'view') {
              const currentPage = getCurrentPageName();
              if (changeName === currentPage) {
                // Current page changed - auto refresh
                console.log(`✅ Current page (${currentPage}) changed, auto-refreshing...`);
                createNotification(`✅ Page ${currentPage} updated, refreshing...`, 'success');
                setTimeout(() => {
                  window.location.reload();
                }, 500);
              } else {
                // Another page changed - show alert
                createNotification(`⚠️  Page "${changeName}" has changed on server`, 'warning');
              }
            } else {
              // Plugin, route, service, or other backend file changed
              // Show reload button for user to decide
              console.log(`📝 ${changeType} (${changeName}) changed, waiting for user action...`);
              createNotification(`📝 ${changeType.charAt(0).toUpperCase() + changeType.slice(1)} "${changeName}" changed`, 'warning');
              createReloadButton();
            }
          }
        } catch (error) {
          console.error('Failed to parse dev message:', error);
        }
      };

      ws.onclose = () => {
        console.warn('🔌 Dev reload connection closed');
        createNotification('⚠️ Dev server disconnected', 'error');
        attemptReconnect();
      };

      ws.onerror = (error) => {
        console.error('🔌 Dev WebSocket error:', error);
        createNotification('❌ Dev server connection error', 'error');
      };

      return ws;
    } catch (error) {
      console.error('Failed to connect to dev reload server:', error);
      attemptReconnect();
    }
  }

  function attemptReconnect() {
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error('Max reconnection attempts reached');
      createNotification('❌ Cannot connect to dev server', 'error');
      return;
    }

    reconnectAttempts++;
    reconnectTimer = setTimeout(() => {
      console.log(`⏳ Reconnecting... (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
      connectWebSocket();
    }, RECONNECT_INTERVAL);
  }

  // Connect on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      connectWebSocket();
      injectDevTools();
    });
  } else {
    connectWebSocket();
    injectDevTools();
  }

  // Log that dev reload is active
  console.log('✅ Dev reload client active');
})();
