import fp from 'fastify-plugin';

export default fp(async function (app, opts) {
  // Only register debug routes in development
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  /**
   * GET /__dev__/status
   * Returns dev server status
   */
  app.get('/__dev__/status', async (request, reply) => {
    return {
      status: 'ok',
      mode: 'development',
      timestamp: new Date().toISOString(),
    };
  });

  /**
   * POST /__dev__/reload
   * Trigger manual server reload
   */
  app.post('/__dev__/reload', async (request, reply) => {
    console.log('🔄 Manual server reload triggered');

    // Broadcast reload message to all connected clients
    app.devBroadcast({
      type: 'reload',
      data: { reason: 'Manual reload triggered' },
    });

    return {
      success: true,
      message: 'Server reload initiated',
      timestamp: new Date().toISOString(),
    };
  });

  /**
   * GET /__dev__/panel
   * Debug panel UI
   */
  app.get('/__dev__/panel', async (request, reply) => {
    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>🛠️ Dev Debug Panel</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .container {
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          max-width: 600px;
          width: 100%;
          padding: 40px;
        }

        h1 {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 28px;
          color: #333;
          margin-bottom: 10px;
        }

        .subtitle {
          color: #666;
          margin-bottom: 30px;
          font-size: 14px;
        }

        .status-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 15px;
          margin-bottom: 30px;
        }

        .status-card {
          background: #f8f9fa;
          border-left: 4px solid #667eea;
          padding: 15px;
          border-radius: 8px;
        }

        .status-card label {
          display: block;
          font-size: 12px;
          color: #999;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 5px;
        }

        .status-card .value {
          font-size: 18px;
          font-weight: bold;
          color: #333;
        }

        .status-card.success {
          border-left-color: #48bb78;
        }

        .status-card.success .value {
          color: #48bb78;
        }

        .actions {
          display: grid;
          gap: 12px;
        }

        .btn {
          padding: 12px 20px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          text-align: center;
          text-decoration: none;
          display: inline-block;
        }

        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
        }

        .btn-primary:active {
          transform: translateY(0);
        }

        .btn-secondary {
          background: #f0f0f0;
          color: #333;
        }

        .btn-secondary:hover {
          background: #e0e0e0;
        }

        .info-section {
          background: #f0f7ff;
          border-left: 4px solid #4299e1;
          padding: 15px;
          border-radius: 8px;
          margin-top: 20px;
          font-size: 13px;
          color: #333;
          line-height: 1.6;
        }

        .info-section h3 {
          color: #4299e1;
          margin-bottom: 10px;
          font-size: 14px;
        }

        .file-list {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 8px;
          margin-top: 20px;
          max-height: 250px;
          overflow-y: auto;
        }

        .file-list h3 {
          font-size: 14px;
          color: #333;
          margin-bottom: 10px;
        }

        .file-item {
          padding: 8px;
          background: white;
          margin: 5px 0;
          border-radius: 4px;
          font-size: 12px;
          color: #666;
          word-break: break-word;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .file-icon {
          flex-shrink: 0;
        }

        .loader {
          display: inline-block;
          width: 12px;
          height: 12px;
          border: 2px solid #f3f3f3;
          border-top: 2px solid #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .message {
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 15px;
          display: none;
        }

        .message.show {
          display: block;
        }

        .message.success {
          background: #c6f6d5;
          color: #22543d;
          border-left: 4px solid #48bb78;
        }

        .message.error {
          background: #fed7d7;
          color: #742a2a;
          border-left: 4px solid #f56565;
        }

        .message.info {
          background: #bee3f8;
          color: #2c5282;
          border-left: 4px solid #4299e1;
        }

        @media (max-width: 600px) {
          .container {
            padding: 20px;
          }

          h1 {
            font-size: 22px;
          }

          .status-grid {
            grid-template-columns: 1fr;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🛠️ Dev Debug Panel</h1>
        <p class="subtitle">Development mode utilities and server controls</p>

        <div class="message" id="message"></div>

        <div class="status-grid">
          <div class="status-card success">
            <label>Mode</label>
            <div class="value">Development</div>
          </div>
          <div class="status-card">
            <label>Status</label>
            <div class="value" id="status">Checking...</div>
          </div>
          <div class="status-card">
            <label>Time</label>
            <div class="value" id="time">--:--:--</div>
          </div>
        </div>

        <div class="actions">
          <button class="btn btn-primary" onclick="reloadServer()">
            🔄 Reload Server & Page
          </button>
          <button class="btn btn-secondary" onclick="checkStatus()">
            📊 Check Status
          </button>
        </div>

        <div class="info-section">
          <h3>📋 How it works:</h3>
          <ul style="margin-left: 20px;">
            <li><strong>Page Files:</strong> Auto-refresh current page, alert for other pages</li>
            <li><strong>Plugins/Routes:</strong> Shows reload button, waits for user action</li>
            <li><strong>Services/Middleware:</strong> Shows notification, manual reload needed</li>
            <li><strong>Server Files (index.js):</strong> Full page reload on change</li>
          </ul>
        </div>

        <div class="info-section">
          <h3>🔍 Watched Directories:</h3>
          <ul style="margin-left: 20px; font-size: 12px;">
            <li>backend/routes/**</li>
            <li>backend/plugins/**</li>
            <li>backend/services/**</li>
            <li>backend/middleware/**</li>
            <li>backend/guards/**</li>
            <li>backend/interceptors/**</li>
            <li>backend/di/**</li>
            <li>backend/jobs-handlers/**</li>
          </ul>
        </div>
      </div>

      <script>
        function showMessage(text, type = 'info') {
          const msgEl = document.getElementById('message');
          msgEl.textContent = text;
          msgEl.className = \`message show \${type}\`;
          setTimeout(() => {
            msgEl.classList.remove('show');
          }, 3000);
        }

        function reloadServer() {
          const btn = event.target;
          btn.disabled = true;
          btn.innerHTML = '<span class="loader"></span> Reloading...';

          fetch('/__dev__/reload', { method: 'POST' })
            .then(res => res.json())
            .then(data => {
              showMessage('🔄 Server reloading, page will refresh...', 'info');
              setTimeout(() => {
                window.location.reload();
              }, 1000);
            })
            .catch(err => {
              console.error('Reload failed:', err);
              showMessage('❌ Failed to reload server', 'error');
              btn.disabled = false;
              btn.innerHTML = '🔄 Reload Server & Page';
            });
        }

        function checkStatus() {
          fetch('/__dev__/status')
            .then(res => res.json())
            .then(data => {
              document.getElementById('status').textContent = data.status.toUpperCase();
              showMessage('✅ Server is responding normally', 'success');
            })
            .catch(err => {
              showMessage('❌ Server not responding', 'error');
            });
        }

        function updateTime() {
          const now = new Date();
          document.getElementById('time').textContent = now.toLocaleTimeString();
        }

        // Update time every second
        updateTime();
        setInterval(updateTime, 1000);

        // Check status on load
        checkStatus();
      </script>
    </body>
    </html>
    `;

    reply.type('text/html').send(html);
  });
});
