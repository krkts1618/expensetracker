import dns from 'node:dns';
import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection disconnected.');
  });
}

/**
 * Establishes the Mongoose connection to MongoDB Atlas without exposing credentials.
 */
export async function connectDatabase(mongodbUri) {
  if (!mongodbUri) {
    throw new Error('Cannot connect to MongoDB: MONGODB_URI is missing.');
  }

  // Node's c-ares resolver can hit querySrv ECONNREFUSED against local/ISP DNS on Windows
  if (mongodbUri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch (dnsErr) {
      console.warn(`[MongoDB] Unable to set fallback DNS servers: ${dnsErr.message}`);
    }
  }

  registerConnectionListeners();
  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(mongodbUri, {
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
  });

  const { host, name } = connection.connection;
  console.log(`[MongoDB] Connected cleanly to host "${host}" (database: "${name}").`);

  return connection;
}

/**
 * Gracefully closes the active MongoDB connection during server shutdown.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.connection.close();
  console.log('[MongoDB] Connection closed cleanly.');
}

/**
 * Returns non-sensitive MongoDB connection health metadata.
 */
export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    state: READY_STATE_LABELS[readyState] || 'unknown',
    connected: readyState === 1,
    databaseName: readyState === 1 ? mongoose.connection.name : null,
  };
}
