// Vue composable library - reusable Vue logic across pages
import { ref, computed, watch } from 'vue';

export const useCounter = (initialValue = 0) => {
  const count = ref(initialValue);
  
  const increment = () => count.value++;
  const decrement = () => count.value--;
  const reset = () => count.value = initialValue;
  
  const isPositive = computed(() => count.value > 0);
  const isNegative = computed(() => count.value < 0);
  
  return {
    count,
    increment,
    decrement,
    reset,
    isPositive,
    isNegative
  };
};

export const useToggle = (initialValue = false) => {
  const state = ref(initialValue);
  
  const toggle = () => state.value = !state.value;
  const setValue = (value) => state.value = value;
  
  return {
    state,
    toggle,
    setValue
  };
};

export const useAsync = (asyncFunction, immediate = true) => {
  const data = ref(null);
  const loading = ref(false);
  const error = ref(null);
  
  const execute = async (...args) => {
    loading.value = true;
    error.value = null;
    try {
      const result = await asyncFunction(...args);
      data.value = result;
      return result;
    } catch (err) {
      error.value = err;
      throw err;
    } finally {
      loading.value = false;
    }
  };
  
  if (immediate) {
    execute();
  }
  
  return {
    data,
    loading,
    error,
    execute
  };
};

export default {
  useCounter,
  useToggle,
  useAsync
};
