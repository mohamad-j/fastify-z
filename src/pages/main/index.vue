<template>
  <div class="page-main">
    <div class="container">
      <div class="row">
        <div class="col">
          <h1>{{ title }}</h1>
          <p class="lead">{{ description }}</p>
          
          <!-- Server data section -->
          <section v-if="serverData" class="server-data-section">
            <h2>📊 Server-Provided Data</h2>
            <p><strong>Page Title from service.js:</strong> {{ serverData.pageTitle }}</p>
            <p><strong>Lead Text:</strong> {{ serverData.leadText }}</p>
            <p><strong>Total Features:</strong> {{ serverData.features?.length || 0 }}</p>
          </section>
          
          <!-- API Integration Example -->
          <section v-if="!isLoading" class="api-section">
            <h2>🚀 Dynamic Content</h2>
            <p>{{ apiData }}</p>
          </section>
          
          <div v-else class="loading">⏳ Loading...</div>
          
          <!-- Error Display -->
          <div v-if="error" class="alert alert-danger">
            ⚠️ {{ error }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAppStore } from '@shared/stores';

const appStore = useAppStore();
const title = ref('Welcome to Main Page changed');
const description = ref('This is the main landing page with Vue 3 integration');
const apiData = ref('Ready for API integration');
const isLoading = ref(false);
const error = ref(null);

// Access server data passed from backend
const serverData = computed(() => {
  return window.__PAGE_DATA__ || null;
});

onMounted(() => {
  console.log('✅ Main page mounted and ready');
  console.log('📦 Server data:', serverData.value);
  // API calls can be made here using useApi composable
});
</script>

<style scoped>
.page-main {
  min-height: 100vh;
  padding: 2rem 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
}

.col {
  flex: 1;
  min-width: 300px;
}

h1 {
  font-size: 3rem;
  font-weight: bold;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
}

.lead {
  font-size: 1.25rem;
  margin-bottom: 2rem;
  opacity: 0.95;
}

.server-data-section {
  background: rgba(255, 255, 255, 0.1);
  padding: 2rem;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  margin-top: 2rem;
  border-left: 4px solid #ffd700;
}

.server-data-section h2 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.3rem;
}

.server-data-section p {
  margin: 0.5rem 0;
  opacity: 0.95;
  line-height: 1.6;
}

.api-section {
  background: rgba(255, 255, 255, 0.1);
  padding: 2rem;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  margin-top: 2rem;
  border-left: 4px solid #00ff00;
}

.loading {
  text-align: center;
  padding: 2rem;
  font-size: 1.1rem;
}

.alert {
  padding: 1rem;
  margin-top: 1rem;
  border-radius: 4px;
  background: rgba(255, 100, 100, 0.2);
  border-left: 4px solid #ff6464;
}

.alert-danger {
  color: #ffcccc;
}
.api-section h2 {
  margin-top: 0;
  margin-bottom: 1rem;
}

.loading {
  text-align: center;
  padding: 2rem;
  font-size: 1.1rem;
}

.alert {
  padding: 1rem;
  margin-top: 1rem;
  border-radius: 4px;
}

.alert-danger {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}
</style>
