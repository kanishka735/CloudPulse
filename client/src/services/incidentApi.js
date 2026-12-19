const API_BASE = '/api/v1';

async function request(path, options = {}) {
  let response;
  const { allowUnavailable = false, ...fetchOptions } = options;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      headers: {
        ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
        ...fetchOptions.headers,
      },
    });
  } catch {
    throw new Error('CloudPulse API is unavailable. Check that the server is running and try again.');
  }

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok && !(allowUnavailable && response.status === 503)) {
    const error = new Error(payload.message ?? 'The request could not be completed.');
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }
  return payload;
}

export const incidentApi = {
  health: () => request('/health', { allowUnavailable: true }),
  stats: () => request('/dashboard/stats'),
  list: (params = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') query.set(key, value);
    }
    return request(`/incidents${query.size ? `?${query}` : ''}`);
  },
  get: (id) => request(`/incidents/${id}`),
  create: (incident) => request('/incidents', { method: 'POST', body: JSON.stringify(incident) }),
  update: (id, incident) => request(`/incidents/${id}`, { method: 'PUT', body: JSON.stringify(incident) }),
  updateStatus: (id, status) => request(`/incidents/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  remove: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
};
