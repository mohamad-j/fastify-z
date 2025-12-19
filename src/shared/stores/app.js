/**
 * Pinia Store Configuration
 * Central store management for shared state across pages
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

/**
 * Global App Store
 * Shared state accessed by all pages
 */
export const useAppStore = defineStore('app', () => {
  // State
  const isLoading = ref(false);
  const error = ref(null);
  const notification = ref(null);
  const user = ref(null);

  // Computed
  const hasError = computed(() => error.value !== null);
  const hasNotification = computed(() => notification.value !== null);
  const isAuthenticated = computed(() => user.value !== null);

  // Methods
  function setLoading(value) {
    isLoading.value = value;
  }

  function setError(message) {
    error.value = message;
  }

  function clearError() {
    error.value = null;
  }

  function showNotification(message, type = 'info') {
    notification.value = { message, type, timestamp: Date.now() };
    // Auto-clear after 5 seconds
    setTimeout(() => {
      notification.value = null;
    }, 5000);
  }

  function hideNotification() {
    notification.value = null;
  }

  function setUser(userData) {
    user.value = userData;
  }

  function clearUser() {
    user.value = null;
  }

  return {
    // State
    isLoading,
    error,
    notification,
    user,

    // Computed
    hasError,
    hasNotification,
    isAuthenticated,

    // Methods
    setLoading,
    setError,
    clearError,
    showNotification,
    hideNotification,
    setUser,
    clearUser,
  };
});

export default {
  useAppStore,
};
