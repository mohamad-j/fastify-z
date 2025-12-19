<template>
  <div class="dev-tools-widget" :class="{ expanded: isExpanded }">
    <!-- Floating Button (when collapsed) -->
    <div v-if="!isExpanded" class="dev-tools-button" @click="isExpanded = true">
      <span class="icon">🛠️</span>
      <span v-if="hasAlert" class="alert-badge">!</span>
    </div>

    <!-- Expanded Panel -->
    <div v-if="isExpanded" class="dev-tools-panel">
      <div class="dev-tools-header">
        <h2>🛠️ Dev Tools</h2>
        <button class="close-btn" @click="toggleMode">
          {{ isModal ? '📌' : '📍' }}
        </button>
        <button class="close-btn" @click="isExpanded = false">✕</button>
      </div>

      <div class="dev-tools-tabs">
        <button
          v-for="tab in tabs"
          :key="tab"
          :class="['tab-btn', { active: activeTab === tab }]"
          @click="activeTab = tab"
        >
          {{ tabIcons[tab] }} {{ tab }}
        </button>
      </div>

      <div class="dev-tools-content">
        <!-- Status Tab -->
        <div v-if="activeTab === 'Status'" class="tab-content">
          <div class="status-grid">
            <div class="status-card">
              <div class="status-label">Server</div>
              <div :class="['status-value', serverStatus]">
                {{ serverStatus === 'online' ? '🟢 Online' : '🔴 Offline' }}
              </div>
            </div>
            <div class="status-card">
              <div class="status-label">Mode</div>
              <div class="status-value">Development</div>
            </div>
            <div class="status-card">
              <div class="status-label">Uptime</div>
              <div class="status-value">{{ formatUptime(uptime) }}</div>
            </div>
            <div class="status-card">
              <div class="status-label">Last Check</div>
              <div class="status-value">{{ formatTime(lastCheckTime) }}</div>
            </div>
          </div>

          <div class="actions-section">
            <button class="action-btn reload-btn" @click="reloadServer" :disabled="isReloading">
              <span v-if="!isReloading">🔄 Reload Server</span>
              <span v-else>⏳ Reloading...</span>
            </button>
            <button class="action-btn refresh-btn" @click="refreshStatus">
              📊 Refresh Status
            </button>
          </div>

          <div v-if="lastError" class="error-message">
            ❌ {{ lastError }}
          </div>
        </div>

        <!-- Metrics Tab -->
        <div v-if="activeTab === 'Metrics'" class="tab-content">
          <div class="metrics-grid">
            <div class="metric-card">
              <div class="metric-icon">�</div>
              <div class="metric-label">Total Requests</div>
              <div class="metric-value">{{ stats.totalRequests }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-icon">⚡</div>
              <div class="metric-label">Avg Response</div>
              <div class="metric-value">{{ stats.avgResponseTime }}ms</div>
            </div>
            <div class="metric-card">
              <div class="metric-icon">🔴</div>
              <div class="metric-label">Error Rate</div>
              <div class="metric-value">{{ stats.errorRate }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-icon">📍</div>
              <div class="metric-label">API Calls</div>
              <div class="metric-value">{{ stats.totalApiCalls }}</div>
            </div>
          </div>

          <div class="metrics-details">
            <div class="detail-item">
              <span class="detail-label">🐢 Slowest Endpoint:</span>
              <span class="detail-value">{{ stats.slowestEndpoint?.url }} ({{ stats.slowestEndpoint?.duration }}ms)</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">🔥 Most Used:</span>
              <span class="detail-value">{{ stats.mostUsedEndpoint?.url }} ({{ stats.mostUsedEndpoint?.calls }} calls)</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">⏱️ Uptime:</span>
              <span class="detail-value">{{ formatUptime(stats.uptime * 1000) }}</span>
            </div>
          </div>

          <button class="action-btn reset-btn" @click="resetMetrics" style="width: 100%; margin-top: 12px;">
            🔄 Reset Metrics
          </button>
        </div>

        <!-- Routes Tab -->
        <div v-if="activeTab === 'Routes'" class="tab-content">
          <div class="routes-list">
            <div class="route-item">
              <div class="route-method">GET</div>
              <div class="route-path">/__dev__/status</div>
              <div class="route-desc">Server status</div>
            </div>
            <div class="route-item">
              <div class="route-method post">POST</div>
              <div class="route-path">/__dev__/reload</div>
              <div class="route-desc">Trigger reload</div>
            </div>
            <div class="route-item">
              <div class="route-method get">GET</div>
              <div class="route-path">/__dev__/panel</div>
              <div class="route-desc">Web panel</div>
            </div>
            <div class="route-item">
              <div class="route-method get">GET</div>
              <div class="route-path">/api/dev/metrics</div>
              <div class="route-desc">Full metrics</div>
            </div>
            <div class="route-item">
              <div class="route-method get">GET</div>
              <div class="route-path">/api/dev/stats</div>
              <div class="route-desc">Statistics</div>
            </div>
            <div class="route-item">
              <div class="route-method get">GET</div>
              <div class="route-path">/api/dev/requests</div>
              <div class="route-desc">Request logs</div>
            </div>
            <div class="route-item">
              <div class="route-method get">GET</div>
              <div class="route-path">/api/dev/api-calls</div>
              <div class="route-desc">API calls</div>
            </div>
            <div class="route-item">
              <div class="route-method post">POST</div>
              <div class="route-path">/api/dev/reset</div>
              <div class="route-desc">Reset metrics</div>
            </div>
          </div>

          <div class="info-text">
            📋 Available debug endpoints for development
          </div>
        </div>

        <!-- Settings Tab -->
        <div v-if="activeTab === 'Settings'" class="tab-content">
          <div class="settings-section">
            <label class="setting-item">
              <input v-model="settings.autoRefresh" type="checkbox" />
              <span>Auto-refresh status</span>
            </label>
            <label class="setting-item">
              <input v-model="settings.showNotifications" type="checkbox" />
              <span>Show notifications</span>
            </label>
            <label class="setting-item">
              <input v-model="settings.darkMode" type="checkbox" />
              <span>Dark mode</span>
            </label>
          </div>

          <div class="settings-section">
            <label>Refresh Interval (ms)</label>
            <input
              v-model.number="settings.refreshInterval"
              type="number"
              min="1000"
              max="60000"
              step="1000"
              class="interval-input"
            />
          </div>

          <button class="action-btn reset-btn" @click="resetSettings">
            🔄 Reset Settings
          </button>
        </div>
      </div>

      <div class="dev-tools-footer">
        <a href="/__dev__/panel" target="_blank" class="footer-link">
          📄 Full Dev Panel →
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const isExpanded = ref(false);
const isModal = ref(false);
const activeTab = ref('Status');
const isReloading = ref(false);
const lastError = ref(null);
const serverStatus = ref('online');
const uptime = ref(0);
const lastCheckTime = ref(new Date());

const tabs = ['Status', 'Metrics', 'Routes', 'Settings'];
const tabIcons = {
  Status: '📊',
  Metrics: '📈',
  Routes: '🛣️',
  Settings: '⚙️',
};

const stats = ref({
  totalRequests: 0,
  totalApiCalls: 0,
  avgResponseTime: 0,
  errorRate: '0%',
  slowestEndpoint: { url: 'N/A', duration: 0 },
  mostUsedEndpoint: { url: 'N/A', calls: 0 },
  uptime: 0,
  startedAt: new Date().toISOString(),
});

const settings = ref({
  autoRefresh: true,
  showNotifications: true,
  darkMode: false,
  refreshInterval: 5000,
});

let refreshInterval = null;
const startTime = Date.now();

const hasAlert = computed(() => serverStatus.value === 'offline');

function formatTime(date) {
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

async function fetchStats() {
  try {
    const response = await fetch('/api/dev/stats');
    if (response.ok) {
      stats.value = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch stats:', error);
  }
}

async function refreshStatus() {
  try {
    lastError.value = null;
    const response = await fetch('/__dev__/status');
    if (response.ok) {
      serverStatus.value = 'online';
      lastCheckTime.value = new Date();
      // Also fetch stats when checking status
      await fetchStats();
    } else {
      serverStatus.value = 'offline';
    }
  } catch (error) {
    serverStatus.value = 'offline';
    lastError.value = error.message;
  }
}

async function reloadServer() {
  isReloading.value = true;
  try {
    lastError.value = null;
    const response = await fetch('/__dev__/reload', { method: 'POST' });
    if (response.ok) {
      if (settings.value.showNotifications) {
        alert('✅ Server reload initiated');
      }
    }
  } catch (error) {
    lastError.value = error.message;
  } finally {
    isReloading.value = false;
  }
}

function toggleMode() {
  isModal.value = !isModal.value;
}

function resetSettings() {
  settings.value = {
    autoRefresh: true,
    showNotifications: true,
    darkMode: false,
    refreshInterval: 5000,
  };
}

async function resetMetrics() {
  try {
    const response = await fetch('/api/dev/reset', { method: 'POST' });
    if (response.ok) {
      stats.value = {
        totalRequests: 0,
        totalApiCalls: 0,
        avgResponseTime: 0,
        errorRate: '0%',
        slowestEndpoint: { url: 'N/A', duration: 0 },
        mostUsedEndpoint: { url: 'N/A', calls: 0 },
        uptime: 0,
        startedAt: new Date().toISOString(),
      };
      if (settings.value.showNotifications) {
        alert('✅ Metrics reset successfully');
      }
    }
  } catch (error) {
    console.error('Failed to reset metrics:', error);
  }
}

function updateUptime() {
  uptime.value = Date.now() - startTime;
}

onMounted(() => {
  refreshStatus();
  updateUptime();

  refreshInterval = setInterval(() => {
    updateUptime();
    if (settings.value.autoRefresh && isExpanded.value) {
      refreshStatus();
    }
  }, settings.value.refreshInterval);

  // Load settings from localStorage
  const saved = localStorage.getItem('dev-tools-settings');
  if (saved) {
    try {
      settings.value = JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  }
});

onBeforeUnmount(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
  localStorage.setItem('dev-tools-settings', JSON.stringify(settings.value));
});
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.dev-tools-widget {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  --primary: #667eea;
  --primary-dark: #5568d3;
  --success: #48bb78;
  --danger: #f56565;
  --warning: #ed8936;
  --bg: #1a202c;
  --bg-light: #2d3748;
  --border: #4a5568;
  --text: #e2e8f0;
  --text-muted: #a0aec0;
}

/* Floating Button */
.dev-tools-button {
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, var(--primary) 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  font-size: 28px;
  transition: all 0.3s ease;
  z-index: 9998;
}

.dev-tools-button:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.6);
}

.dev-tools-button .alert-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
  background: var(--danger);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  color: white;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(245, 101, 101, 0.7);
  }
  50% {
    box-shadow: 0 0 0 10px rgba(245, 101, 101, 0);
  }
}

/* Expanded Panel */
.dev-tools-widget.expanded .dev-tools-button {
  display: none;
}

.dev-tools-panel {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 420px;
  max-height: 600px;
  background: var(--bg);
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  z-index: 9999;
  overflow: hidden;
  border: 1px solid var(--border);
}

.dev-tools-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--border);
  background: linear-gradient(135deg, var(--primary) 0%, #764ba2 100%);
  color: white;
}

.dev-tools-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  color: white;
  font-size: 18px;
  cursor: pointer;
  padding: 4px 8px;
  transition: transform 0.2s;
}

.close-btn:hover {
  transform: scale(1.2);
}

/* Tabs */
.dev-tools-tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--border);
  background: var(--bg-light);
  overflow-x: auto;
}

.tab-btn {
  flex: 1;
  padding: 12px 16px;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  white-space: nowrap;
}

.tab-btn:hover {
  color: var(--text);
  background: rgba(102, 126, 234, 0.1);
}

.tab-btn.active {
  color: var(--primary);
  border-bottom-color: var(--primary);
}

/* Content */
.dev-tools-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.tab-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Status Grid */
.status-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.status-card {
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px;
  text-align: center;
}

.status-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.status-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--text);
}

.status-value.online {
  color: var(--success);
}

.status-value.offline {
  color: var(--danger);
}

/* Actions */
.actions-section {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.action-btn {
  padding: 10px 12px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  color: white;
}

.reload-btn {
  background: var(--primary);
}

.reload-btn:hover:not(:disabled) {
  background: var(--primary-dark);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(102, 126, 234, 0.3);
}

.reload-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.refresh-btn {
  background: var(--warning);
}

.refresh-btn:hover {
  background: #d97706;
  transform: translateY(-2px);
}

.reset-btn {
  background: var(--bg-light);
  color: var(--text);
  border: 1px solid var(--border);
  width: 100%;
}

.reset-btn:hover {
  background: var(--border);
}

/* Metrics Grid */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.metric-card {
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  text-align: center;
}

.metric-icon {
  font-size: 24px;
  margin-bottom: 8px;
}

.metric-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.metric-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--primary);
}

/* Metrics Details */
.metrics-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  gap: 8px;
}

.detail-label {
  color: var(--text-muted);
  font-weight: 600;
}

.detail-value {
  color: var(--primary);
  font-family: 'Courier New', monospace;
  word-break: break-all;
}

/* Routes List */
.routes-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.route-item {
  display: grid;
  grid-template-columns: 50px 1fr auto;
  gap: 12px;
  align-items: center;
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px;
  font-size: 12px;
}

.route-method {
  background: var(--primary);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: 600;
  text-align: center;
}

.route-method.post {
  background: var(--warning);
}

.route-method.get {
  background: var(--success);
}

.route-path {
  font-family: 'Courier New', monospace;
  color: var(--primary);
  font-size: 11px;
  word-break: break-all;
}

.route-desc {
  color: var(--text-muted);
  font-size: 11px;
}

/* Settings */
.settings-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px;
}

.settings-section label {
  color: var(--text-muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.setting-item {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: var(--text);
}

.setting-item input {
  cursor: pointer;
}

.interval-input {
  width: 100%;
  padding: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 4px;
  color: var(--text);
  font-size: 12px;
}

.interval-input:focus {
  outline: none;
  border-color: var(--primary);
}

/* Info Text */
.info-text {
  font-size: 12px;
  color: var(--text-muted);
  background: rgba(102, 126, 234, 0.1);
  border-left: 3px solid var(--primary);
  padding: 12px;
  border-radius: 4px;
  line-height: 1.5;
}

/* Error Message */
.error-message {
  font-size: 12px;
  color: var(--danger);
  background: rgba(245, 101, 101, 0.1);
  border-left: 3px solid var(--danger);
  padding: 12px;
  border-radius: 4px;
  line-height: 1.5;
}

/* Footer */
.dev-tools-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--border);
  background: var(--bg-light);
  text-align: center;
}

.footer-link {
  color: var(--primary);
  text-decoration: none;
  font-size: 12px;
  font-weight: 600;
  transition: color 0.2s;
}

.footer-link:hover {
  color: var(--primary-dark);
}

/* Scrollbar Styling */
.dev-tools-content::-webkit-scrollbar {
  width: 6px;
}

.dev-tools-content::-webkit-scrollbar-track {
  background: var(--bg);
}

.dev-tools-content::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 3px;
}

.dev-tools-content::-webkit-scrollbar-thumb:hover {
  background: var(--text-muted);
}

/* Responsive */
@media (max-width: 480px) {
  .dev-tools-panel {
    width: calc(100vw - 40px);
    max-height: calc(100vh - 100px);
  }

  .status-grid,
  .metrics-grid {
    grid-template-columns: 1fr;
  }

  .dev-tools-tabs {
    overflow-x: auto;
  }

  .tab-btn {
    min-width: 80px;
  }
}
</style>
