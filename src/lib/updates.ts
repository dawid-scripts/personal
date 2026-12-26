import { db, initDatabase } from "@/database";

export const MAX_UPDATE_LENGTH = 500;

export type UpdateTextValidation = { ok: true; text: string } | { ok: false; error: string };

export function validateUpdateText(value: unknown): UpdateTextValidation {
	if (typeof value !== "string") {
		return { ok: false, error: "text must be a string" };
	}

	const text = value.trim();

	if (text.length === 0) {
		return { ok: false, error: "text must not be empty" };
	}

	if (text.length > MAX_UPDATE_LENGTH) {
		return { ok: false, error: `text must be at most ${MAX_UPDATE_LENGTH} characters` };
	}

	return { ok: true, text };
}

export async function addUpdate(text: string) {
	await initDatabase();

	return await db
		.insertInto("update")
		.values({ text })
		.returning(["id", "text", "date"])
		.executeTakeFirstOrThrow();
}

export async function deleteUpdate(id: number) {
	await initDatabase();

	return await db
		.deleteFrom("update")
		.where("id", "=", id)
		.returning(["id", "text", "date"])
		.executeTakeFirst();
}

export async function getUpdates() {
	await initDatabase();

	return await db
		.selectFrom("update")
		.select(["id", "text", "date"])
		.orderBy("date", "desc")
		.orderBy("id", "desc")
		.limit(5)
		.execute();
}
