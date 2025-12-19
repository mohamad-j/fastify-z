import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './index.vue';

const app = createApp(App);
app.use(createPinia());

const appElement = document.getElementById('app');
if (appElement) {
  app.mount(appElement);
  console.log('✅ Contact page app mounted');
} else {
  console.warn('⚠️  #app element not found');
}
