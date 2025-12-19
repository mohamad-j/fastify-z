/**
 * API Client Utility
 * Provides a centralized HTTP client for all API requests
 * with automatic error handling and request/response interceptors
 */

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
};

/**
 * Enhanced fetch with error handling and interceptors
 * @param {string} url - The endpoint URL
 * @param {Object} options - Fetch options
 * @returns {Promise<any>} - Parsed JSON response
 */
export async function apiCall(url, options = {}) {
  const config = {
    headers: { ...DEFAULT_HEADERS, ...options.headers },
    ...options,
  };

  try {
    // Request interceptor
    console.debug(`[API] ${config.method || 'GET'} ${url}`, {
      headers: config.headers,
      body: config.body,
    });

    const response = await fetch(url, config);

    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    let data;

    if (contentType?.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    // Response interceptor
    if (!response.ok) {
      console.error(`[API] Error: ${response.status}`, data);
      throw {
        status: response.status,
        statusText: response.statusText,
        data,
        message: data?.message || `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    console.debug(`[API] Success: ${response.status}`, data);
    return data;
  } catch (error) {
    console.error('[API] Request failed:', error);
    throw error;
  }
}

/**
 * GET request
 */
export function apiGet(url, options = {}) {
  return apiCall(url, { ...options, method: 'GET' });
}

/**
 * POST request
 */
export function apiPost(url, body, options = {}) {
  return apiCall(url, {
    ...options,
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/**
 * PUT request
 */
export function apiPut(url, body, options = {}) {
  return apiCall(url, {
    ...options,
    method: 'PUT',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/**
 * DELETE request
 */
export function apiDelete(url, options = {}) {
  return apiCall(url, { ...options, method: 'DELETE' });
}

/**
 * PATCH request
 */
export function apiPatch(url, body, options = {}) {
  return apiCall(url, {
    ...options,
    method: 'PATCH',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

export default {
  call: apiCall,
  get: apiGet,
  post: apiPost,
  put: apiPut,
  delete: apiDelete,
  patch: apiPatch,
};
