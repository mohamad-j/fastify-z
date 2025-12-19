<template>
  <div class="page-about">
    <div class="container">
      <div class="row">
        <div class="col">
          <h1>About Us</h1>
          <p class="lead">Learn more about our organization</p>

          <section class="about-content">
            <div class="about-section">
              <h2>Our Mission</h2>
              <p>
                We are dedicated to providing high-quality web solutions that
                combine modern technology with user-centered design.
              </p>
            </div>

            <div class="about-section">
              <h2>Our Story</h2>
              <p>
                Founded in 2020, our company has grown to become a leader in
                web application development. We pride ourselves on delivering
                excellence and innovation.
              </p>
            </div>

            <div class="about-section">
              <h2>Our Values</h2>
              <ul class="values-list">
                <li>🎯 Excellence - Striving for the best</li>
                <li>🚀 Innovation - Embracing new technologies</li>
                <li>🤝 Collaboration - Working together</li>
                <li>💡 Integrity - Being honest and transparent</li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useAppStore } from '@shared/stores';

const appStore = useAppStore();
</script>

<style scoped>
.page-about {
  min-height: 100vh;
  padding: 2rem 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.container {
  max-width: 900px;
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

.about-content {
  background: rgba(255, 255, 255, 0.1);
  padding: 2rem;
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

.about-section {
  margin-bottom: 2rem;
}

.about-section:last-child {
  margin-bottom: 0;
}

.about-section h2 {
  font-size: 1.5rem;
  margin-bottom: 1rem;
  border-bottom: 2px solid rgba(255, 255, 255, 0.3);
  padding-bottom: 0.5rem;
}

.about-section p {
  line-height: 1.6;
  opacity: 0.95;
}

.values-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.values-list li {
  padding: 0.75rem 0;
  font-size: 1.1rem;
  line-height: 1.6;
}

.values-list li:not(:last-child) {
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}
</style>
