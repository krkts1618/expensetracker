import { getDatabaseStatus } from '../config/db.js';

/**
 * Gathers non-sensitive API runtime and MongoDB connection health metrics.
 */
export function getHealthStatus(nodeEnv) {
  return {
    status: 'ok',
    service: 'pennywise-api',
    phase: 2,
    environment: nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: getDatabaseStatus(),
  };
}
