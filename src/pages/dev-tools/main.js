import { createApp } from 'vue';
import DevTools from './index.vue';

// Create the dev-tools app instance
const devToolsApp = createApp(DevTools);

// Mount to #dev-tool element when it exists
function initDevTools() {
  const devToolsContainer = document.getElementById('dev-tool');
  if (devToolsContainer) {
    devToolsApp.mount(devToolsContainer);
    console.log('✅ Dev Tools mounted');
  } else {
    console.warn('⚠️ #dev-tool element not found');
  }
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDevTools);
} else {
  initDevTools();
}

export default devToolsApp;
