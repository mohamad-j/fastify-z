/**
 * Shared Composables Index
 * Central export point for all application composables
 */

export { useApi, useApiForm } from './useApi.js';

export default {
  useApi: () => import('./useApi.js').then(m => m.useApi),
  useApiForm: () => import('./useApi.js').then(m => m.useApiForm),
};
