import mongoose from 'mongoose';

let isConnected = false;

export async function connectDB(): Promise<typeof mongoose | null> {
  if (isConnected) {
    return mongoose;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err: unknown) {
    console.error('❌ MongoDB Connection Error:', err instanceof Error ? err.message : err);
    console.warn('⚠️ Server will run with database offline; please ensure MongoDB is running at 127.0.0.1:27017');
    return null;
  }
}
