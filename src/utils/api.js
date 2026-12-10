export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers['X-Dashora-Request'] = '1';
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach Dashora. Check that the local app and API server are running.');
  }

  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Dashora returned an unreadable response (${response.status}).`);
  }
  if (!response.ok) {
    const requestError = new Error(data.error ?? 'The request could not be completed.');
    requestError.fields = data.fields ?? {};
    requestError.status = response.status;
    throw requestError;
  }
  return data;
}
