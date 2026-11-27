import dotenv from 'dotenv';
dotenv.config();

import { connectDB } from '../config/db';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Solution } from '../models/Solution';

export async function clearSampleContent() {
  const conn = await connectDB();
  if (!conn) {
    console.error('Cannot connect to MongoDB.');
    process.exit(1);
  }

  console.log('🧹 Clearing sample content marked with isSample: true...');

  const [ch, ex, sol] = await Promise.all([
    Chapter.deleteMany({ isSample: true }),
    Exercise.deleteMany({ isSample: true }),
    Solution.deleteMany({ isSample: true }),
  ]);

  console.log(`Deleted: ${ch.deletedCount} chapters, ${ex.deletedCount} exercises, ${sol.deletedCount} solutions.`);
  console.log('✅ Sample content cleared cleanly.');
}

if (require.main === module) {
  clearSampleContent()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Clear error:', err);
      process.exit(1);
    });
}
