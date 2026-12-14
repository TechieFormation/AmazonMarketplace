import { db } from './index.ts';
import { users } from './schema.ts';
import { eq } from 'drizzle-orm';

export async function getOrCreateUser(uid: string, email: string, displayName?: string, avatarUrl?: string, role: string = 'customer') {
  const result = await db.insert(users)
    .values({
      uid,
      email,
      displayName: displayName || email.split('@')[0],
      avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(uid)}`,
      role,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        displayName: displayName || undefined,
        avatarUrl: avatarUrl || undefined,
      },
    })
    .returning();

  return result[0];
}

export async function getUserByUid(uid: string) {
  const records = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  return records[0] || null;
}
