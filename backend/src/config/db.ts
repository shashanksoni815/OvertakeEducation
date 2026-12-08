import mongoose from 'mongoose';

let connectPromise: Promise<typeof mongoose | null> | null = null;

export async function connectDB(): Promise<typeof mongoose | null> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  if (connectPromise) {
    return connectPromise;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education';

  connectPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 5000,
    })
    .then((conn) => {
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      return conn;
    })
    .catch((err: unknown) => {
      connectPromise = null;
      console.error('❌ MongoDB Connection Error:', err instanceof Error ? err.message : err);
      console.warn('⚠️ Server will run with database offline; please ensure MongoDB is running at 127.0.0.1:27017');
      return null;
    });

  return connectPromise;
}
