import { MongoClient, type Db } from 'mongodb';

const globalForMongo = globalThis as typeof globalThis & {
  __itnavideoMongoClientPromise?: Promise<MongoClient>;
  __itnavideoMongoIndexesReady?: boolean;
};

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

export async function getMongoDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  try {
    if (!globalForMongo.__itnavideoMongoClientPromise) {
      const client = new MongoClient(uri, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      });
      globalForMongo.__itnavideoMongoClientPromise = client.connect().catch((err) => {
        globalForMongo.__itnavideoMongoClientPromise = undefined;
        throw err;
      });
    }

    const client = await globalForMongo.__itnavideoMongoClientPromise;
    const dbName = process.env.MONGODB_DB_NAME?.trim() || 'itnavideo';
    const db = client.db(dbName);

    if (!globalForMongo.__itnavideoMongoIndexesReady) {
      globalForMongo.__itnavideoMongoIndexesReady = true;
      const thirtyDaysSec = 30 * 24 * 60 * 60;
      await Promise.all([
        db.collection('video_audit_reports').createIndex({ createdAt: 1 }, { expireAfterSeconds: thirtyDaysSec }).catch(() => {}),
        db.collection('workforce_telemetry').createIndex({ createdAt: 1 }, { expireAfterSeconds: thirtyDaysSec }).catch(() => {}),
      ]);
    }

    return db;
  } catch (err) {
    console.warn('[MONGODB] Connection unavailable (non-blocking):', err instanceof Error ? err.message : err);
    return null;
  }
}

