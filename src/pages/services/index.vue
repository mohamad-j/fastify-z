<template>
  <div class="page-services">
    <div class="container">
      <div class="row">
        <div class="col">
          <h1>Our Services</h1>
          <p class="lead">Discover what we offer</p>

          <div class="services-grid">
            <div v-for="service in services" :key="service.id" class="service-card">
              <div class="service-icon">{{ service.icon }}</div>
              <h3>{{ service.name }}</h3>
              <p>{{ service.description }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAppStore } from '@shared/stores';

const appStore = useAppStore();
const services = ref([
  {
    id: 1,
    name: 'Web Development',
    description: 'Full-stack web applications with modern frameworks',
    icon: '🚀'
  },
  {
    id: 2,
    name: 'UI/UX Design',
    description: 'Beautiful and intuitive user interface design',
    icon: '🎨'
  },
  {
    id: 3,
    name: 'API Development',
    description: 'Robust RESTful and GraphQL APIs',
    icon: '⚙️'
  },
  {
    id: 4,
    name: 'Database Design',
    description: 'Scalable and efficient database architecture',
    icon: '💾'
  },
  {
    id: 5,
    name: 'DevOps & Deployment',
    description: 'CI/CD pipelines and cloud deployment',
    icon: '☁️'
  },
  {
    id: 6,
    name: 'Consulting',
    description: 'Technology consulting and architecture planning',
    icon: '🧠'
  }
]);
</script>

<style scoped>
.page-services {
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
}

h1 {
  font-size: 2.5rem;
  font-weight: bold;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
}

.lead {
  font-size: 1.1rem;
  margin-bottom: 2rem;
  opacity: 0.95;
}

.services-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
  margin-top: 2rem;
}

.service-card {
  background: rgba(255, 255, 255, 0.1);
  padding: 2rem;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.service-card:hover {
  transform: translateY(-8px);
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.4);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
}

.service-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
  line-height: 1;
}

.service-card h3 {
  font-size: 1.3rem;
  margin: 1rem 0;
  font-weight: 600;
}

.service-card p {
  opacity: 0.9;
  line-height: 1.6;
  margin: 0;
}

@media (max-width: 768px) {
  h1 {
    font-size: 1.8rem;
  }

  .services-grid {
    grid-template-columns: 1fr;
  }
}
</style>
