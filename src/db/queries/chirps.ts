import { eq, asc, desc } from "drizzle-orm";
import { db } from "../index.js";
import { NewChirp, chirps } from "../schema.js";

export async function postChirp(chirp: NewChirp) {
  const [result] = await db.insert(chirps).values(chirp).returning();
  return result;
}

export async function getAllChirps(order: "asc" | "desc" = "asc") {
  const result = await db.select()
    .from(chirps)
    .orderBy(order === "desc" ? desc(chirps.createdAt) : asc(chirps.createdAt));
  return result;
}

export async function getChirpById(id: string) {
  const [result] = await db.select().from(chirps).where(eq(chirps.id, id));
  return result;
}

export async function deleteChirpById(id: string) {
  await db.delete(chirps).where(eq(chirps.id, id));
}

export async function getChirpsByUserId(userId: string) {
  const result = await db.select().from(chirps).where(eq(chirps.userId, userId));
  return result;
}
