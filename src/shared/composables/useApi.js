/**
 * useApi Composable
 * Provides reactive API call handling with loading and error states
 */

import { ref, computed } from 'vue';
import { useAppStore } from '../stores/app.js';
import { handleApiError, formatErrorMessage } from '../utils/error-handler.js';

/**
 * Composable for managing API calls
 * @param {Function} apiFunction - The API function to call
 * @returns {Object} - Reactive state and methods
 */
export function useApi(apiFunction) {
  const appStore = useAppStore();
  
  const data = ref(null);
  const isLoading = ref(false);
  const error = ref(null);

  const hasError = computed(() => error.value !== null);
  const isReady = computed(() => !isLoading.value && !hasError.value && data.value !== null);

  async function execute(...args) {
    try {
      isLoading.value = true;
      error.value = null;
      data.value = null;

      const result = await apiFunction(...args);
      data.value = result;
      return result;
    } catch (err) {
      const normalizedError = handleApiError(err);
      error.value = normalizedError;
      appStore.setError(formatErrorMessage(normalizedError));
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  function reset() {
    data.value = null;
    isLoading.value = false;
    error.value = null;
  }

  function clearError() {
    error.value = null;
  }

  return {
    data,
    isLoading,
    error,
    hasError,
    isReady,
    execute,
    reset,
    clearError,
  };
}

/**
 * Composable for managing form submissions
 * @param {Function} onSubmit - Function to call on form submission
 * @returns {Object} - Form state and methods
 */
export function useApiForm(onSubmit) {
  const appStore = useAppStore();
  
  const isLoading = ref(false);
  const error = ref(null);
  const success = ref(false);

  async function submit(formData) {
    try {
      isLoading.value = true;
      error.value = null;
      success.value = false;

      const result = await onSubmit(formData);
      success.value = true;
      appStore.showNotification('Operation successful!', 'success');
      return result;
    } catch (err) {
      const normalizedError = handleApiError(err);
      error.value = normalizedError;
      appStore.setError(formatErrorMessage(normalizedError));
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  function reset() {
    isLoading.value = false;
    error.value = null;
    success.value = false;
  }

  return {
    isLoading,
    error,
    success,
    submit,
    reset,
  };
}

export default {
  useApi,
  useApiForm,
};
