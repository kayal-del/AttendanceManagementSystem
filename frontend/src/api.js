const configuredBase = import.meta.env.VITE_API_BASE_URL || '/api';
const apiBase = configuredBase.replace(/\/+$/, '');

function requestUrl(path) {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.includes('#')
  ) {
    throw new Error(
      'API requests must use an absolute endpoint path without a URL fragment.'
    );
  }

  return `${apiBase}${path}`;
}

export async function api(
  path,
  {
    method = 'GET',
    body,
    raw = false,
    timeoutMs = 20000,
    signal
  } = {}
) {
  const controller = new AbortController();

  const timeout = window.setTimeout(() => {
    controller.abort(
      new DOMException('Request timed out', 'TimeoutError')
    );
  }, timeoutMs);

  const abortFromCaller = () => controller.abort(signal.reason);

  if (signal?.aborted) {
    abortFromCaller();
  } else {
    signal?.addEventListener('abort', abortFromCaller, { once: true });
  }

  let res;

  try {
    res = await fetch(requestUrl(path), {
      method,
      headers: {
        Accept: raw
          ? 'text/csv, application/octet-stream, application/json'
          : 'application/json',
        ...(body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {})
      },

      // Browser automatically sends the HttpOnly authentication cookie.
      credentials: 'include',

      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
  } catch (error) {
    if (
      error?.name === 'AbortError' ||
      error?.name === 'TimeoutError'
    ) {
      throw new Error('The server took too long to respond. Please try again.');
    }

    throw new Error(
      'Could not reach the server. Check your connection and API configuration.'
    );
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', abortFromCaller);
  }

  if (!res.ok) {
    let message = res.statusText || `Request failed (${res.status})`;

    try {
      const data = await res.json();
      message = data.message || data.error || message;
    } catch {
      // Keep the HTTP status message for non-JSON errors.
    }

    if (res.status === 401 && path !== '/auth/login') {
      window.dispatchEvent(new Event('auth:expired'));
    }

    throw new Error(message);
  }

  if (raw) return res;
  if (res.status === 204) return null;

  const responseText = await res.text();

  if (!responseText) return null;

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error('The server returned an invalid response.');
  }
}

export { apiBase };