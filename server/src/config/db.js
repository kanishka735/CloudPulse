import mongoose from 'mongoose';

const connectionOptions = {
  serverSelectionTimeoutMS: 5_000,
};
let hasConnected = false;

mongoose.connection.on('disconnected', () => {
  if (hasConnected) {
    hasConnected = false;
    console.error('MongoDB connection lost. Health checks will report unavailable until it reconnects.');
  }
});

mongoose.connection.on('reconnected', () => {
  hasConnected = true;
  console.info('MongoDB connection restored.');
});

export async function connectDatabase(uri) {
  try {
    await mongoose.connect(uri, connectionOptions);
    hasConnected = true;
    console.info('MongoDB connected.');
  } catch (error) {
    // Do not log the URI; it may contain credentials.
    const reason = error instanceof Error ? error.name : 'Unknown connection error';
    throw new Error(`Unable to connect to MongoDB. Check that the database is running and MONGODB_URI is correct. ${reason}`);
  }
}

export function getDatabaseStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}

export async function disconnectDatabase() {
  // An intentional shutdown should not be reported as an unexpected connection loss.
  hasConnected = false;
  await mongoose.disconnect();
}
