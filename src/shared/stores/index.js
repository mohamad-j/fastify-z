/**
 * Pinia Stores Index
 * Central export point for all application stores
 */

export { useAppStore } from './app.js';

// Import all stores here for easy access
import { useAppStore } from './app.js';

export const stores = {
  useAppStore,
};

export default stores;
