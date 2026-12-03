import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { chatMessages, outdoorRoutes, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed (getOrCreateUser):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserPlayerState(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    return user.playerStateJson ? JSON.parse(user.playerStateJson) : null;
  } catch (error) {
    console.error('Database query failed (getUserPlayerState):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function saveUserPlayerState(uid: string, email: string, stateObj: unknown) {
  try {
    const serialized = JSON.stringify(stateObj);
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        playerStateJson: serialized,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          playerStateJson: serialized,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database query failed (saveUserPlayerState):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserChatHistory(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    const rows = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, user.id))
      .orderBy(asc(chatMessages.createdAt), asc(chatMessages.id))
      .limit(100);
    return rows;
  } catch (error) {
    console.error('Database query failed (getUserChatHistory):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function appendChatTurn(
  uid: string,
  email: string,
  userMessage: string,
  modelReply: string,
  persona: string,
  modelUsed: string
) {
  try {
    const user = await getOrCreateUser(uid, email);
    await db.insert(chatMessages).values([
      {
        userId: user.id,
        role: 'user',
        content: userMessage,
        persona,
        modelUsed,
      },
      {
        userId: user.id,
        role: 'model',
        content: modelReply,
        persona,
        modelUsed,
      },
    ]);
  } catch (error) {
    console.error('Database query failed (appendChatTurn):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function clearUserChatHistory(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    await db.delete(chatMessages).where(eq(chatMessages.userId, user.id));
  } catch (error) {
    console.error('Database query failed (clearUserChatHistory):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserOutdoorRoutes(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    const rows = await db
      .select()
      .from(outdoorRoutes)
      .where(eq(outdoorRoutes.userId, user.id))
      .orderBy(desc(outdoorRoutes.createdAt))
      .limit(50);

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      activity: row.activity,
      distanceKm: Number(row.distanceKm),
      waypoints: JSON.parse(row.waypointsJson) as { lat: number; lng: number }[],
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed (getUserOutdoorRoutes):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createOutdoorRoute(
  uid: string,
  email: string,
  input: {
    title: string;
    activity: string;
    distanceKm: number;
    waypoints: { lat: number; lng: number }[];
  }
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const inserted = await db
      .insert(outdoorRoutes)
      .values({
        userId: user.id,
        title: input.title,
        activity: input.activity,
        distanceKm: input.distanceKm.toFixed(2),
        waypointsJson: JSON.stringify(input.waypoints),
      })
      .returning();

    const row = inserted[0];
    return {
      id: row.id,
      title: row.title,
      activity: row.activity,
      distanceKm: Number(row.distanceKm),
      waypoints: JSON.parse(row.waypointsJson) as { lat: number; lng: number }[],
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Database query failed (createOutdoorRoute):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteOutdoorRouteById(uid: string, email: string, routeId: number) {
  try {
    const user = await getOrCreateUser(uid, email);
    await db
      .delete(outdoorRoutes)
      .where(and(eq(outdoorRoutes.id, routeId), eq(outdoorRoutes.userId, user.id)));
  } catch (error) {
    console.error('Database query failed (deleteOutdoorRouteById):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
