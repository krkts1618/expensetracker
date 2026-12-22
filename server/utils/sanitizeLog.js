/**
 * Redacts embedded credentials from MongoDB connection URIs before logging.
 */
export function redactMongoUri(uri = '') {
  if (!uri || typeof uri !== 'string') return '[unset]';
  return uri.replace(/\/\/([^:/?#]+):([^@/?#]+)@/g, '//<redacted>:<redacted>@');
}
