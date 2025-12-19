import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

// Create independent Vue app for this page
const app = createApp(App);
app.use(createPinia());

// Mount to #app element (set by Nunjucks template)
const appElement = document.getElementById('app');
if (appElement) {
  app.mount(appElement);
  console.log('✅ Main page app mounted');
} else {
  console.warn('⚠️  #app element not found');
}
