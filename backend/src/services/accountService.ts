import { Types } from 'mongoose';
import { Bookmark } from '../models/Bookmark';
import { DailyQuestionAttempt } from '../models/DailyQuestionAttempt';
import { Progress } from '../models/Progress';
import { RecentView } from '../models/RecentView';
import { User } from '../models/User';
import { UserBadge } from '../models/UserBadge';

export async function deleteUserCascade(
  userId: string | Types.ObjectId
): Promise<{ name: string; email: string } | null> {
  const uid = new Types.ObjectId(String(userId));
  const user = await User.findById(uid).select('name email').lean();
  if (!user) return null;

  await Promise.all([
    Progress.deleteMany({ userId: uid }),
    Bookmark.deleteMany({ userId: uid }),
    UserBadge.deleteMany({ userId: uid }),
    RecentView.deleteMany({ userId: uid }),
    DailyQuestionAttempt.deleteMany({ userId: uid }),
  ]);

  await User.deleteOne({ _id: uid });
  return { name: user.name, email: user.email };
}
