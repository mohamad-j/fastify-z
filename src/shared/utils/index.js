// Shared utilities for frontend applications
import * as apiClient from './api-client.js';
import * as pathHelper from './path-helper.js';

export const utils = {
  // API utilities
  api: apiClient,
  
  // Path utilities
  paths: pathHelper,
  // Format date utility
  formatDate(date, options = {}) {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...options
    }).format(new Date(date));
  },

  // Debounce utility
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Simple event emitter
  createEventEmitter() {
    const events = {};
    return {
      on(event, callback) {
        if (!events[event]) events[event] = [];
        events[event].push(callback);
      },
      emit(event, data) {
        if (events[event]) {
          events[event].forEach(callback => callback(data));
        }
      },
      off(event, callback) {
        if (events[event]) {
          events[event] = events[event].filter(cb => cb !== callback);
        }
      }
    };
  },

  // DOM utilities
  dom: {
    $(selector) {
      return document.querySelector(selector);
    },
    $$(selector) {
      return document.querySelectorAll(selector);
    },
    ready(callback) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', callback);
      } else {
        callback();
      }
    }
  }
};

// Export individual utilities
export const { formatDate, debounce, createEventEmitter, dom } = utils;