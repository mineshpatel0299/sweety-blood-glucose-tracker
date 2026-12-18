export async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: { ...(options.body && { 'Content-Type': 'application/json' }), ...options.headers },
    });
  } catch (cause) {
    throw new Error('Unable to connect. Check your connection and try again.', { cause });
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'The request could not be completed.');
    error.status = response.status;
    error.fields = data.errors;
    throw error;
  }
  return data;
}
export const send = (method, body) => ({ method, body: JSON.stringify(body) });
