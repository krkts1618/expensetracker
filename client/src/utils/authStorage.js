const ACCESS_TOKEN_KEY = 'pennywise_access_token';

/**
 * Access token storage backed by browser sessionStorage.
 *
 * Security note (documented in README & architecture docs):
 * sessionStorage limits token lifetime to the browser tab session and avoids
 * multi-tab persistent localStorage leakage, but remains readable by JavaScript
 * in the same origin under an XSS vulnerability. Mitigation relies on strict
 * output escaping, Helmet headers, short token lifetimes (1h), and clean sanitization.
 */
export function getAccessToken() {
  try {
    return window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token) {
  if (!token) return;
  try {
    window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota or restricted mode failures gracefully
  }
}

export function clearAccessToken() {
  try {
    window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Ignore restricted mode failures gracefully
  }
}
