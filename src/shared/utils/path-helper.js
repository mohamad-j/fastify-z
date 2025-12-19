/**
 * Path Helper Utilities
 * Provides utilities for path resolution and URL construction
 */

/**
 * Get the base API URL
 * @returns {string} - Base API URL
 */
export function getApiBaseUrl() {
  if (typeof window === 'undefined') {
    // Server-side
    return process.env.API_BASE_URL || 'http://localhost:3000/api';
  }
  // Client-side
  return import.meta.env.VITE_API_BASE_URL || '/api';
}

/**
 * Build a full API URL
 * @param {string} path - API endpoint path
 * @returns {string} - Full API URL
 */
export function buildApiUrl(path) {
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

/**
 * Build a page asset URL
 * @param {string} pageName - Name of the page
 * @param {string} assetPath - Asset path relative to page
 * @returns {string} - Full asset URL
 */
export function buildPageAssetUrl(pageName, assetPath) {
  const isDev = import.meta.env.DEV;
  if (isDev) {
    // Development: Vite serves assets
    return `/assets/pages/${pageName}/${assetPath}`;
  }
  // Production: Built assets
  return `/assets/pages/${pageName}/${assetPath}`;
}

/**
 * Get current page name from URL
 * @returns {string} - Current page name
 */
export function getCurrentPageName() {
  if (typeof window === 'undefined') {
    return 'unknown';
  }
  
  const path = window.location.pathname;
  
  // Extract page name from URL
  // Examples: / -> main, /contact -> contact, /about -> about
  if (path === '/' || path === '/main') {
    return 'main';
  }
  
  const segments = path.split('/').filter(Boolean);
  return segments[0] || 'main';
}

export default {
  getApiBaseUrl,
  buildApiUrl,
  buildPageAssetUrl,
  getCurrentPageName,
};
