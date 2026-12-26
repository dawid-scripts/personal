import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { Kysely, sql } from "kysely";
import { NodeSqliteDialect } from "@fileshed/kysely-node-sqlite";
import { type Database } from "./types";

const configuredPath = process.env.DB_PATH || import.meta.env.DB_PATH;
const location = resolve(configuredPath || "data/app.db");

mkdirSync(dirname(location), { recursive: true });

export const db = new Kysely<Database>({
	dialect: new NodeSqliteDialect({
		location,
		pragmas: { journal_mode: "WAL", busy_timeout: 5000 }
	})
});

let initPromise: Promise<void> | undefined;

export function initDatabase(): Promise<void> {
	if (!initPromise) {
		initPromise = db.schema
			.createTable("update")
			.ifNotExists()
			.addColumn("id", "integer", (c) => c.primaryKey().autoIncrement())
			.addColumn("text", "text", (c) => c.notNull())
			.addColumn("date", "integer", (c) =>
				c.notNull().defaultTo(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			)
			.execute()
			.catch((error) => {
				initPromise = undefined;
				throw error;
			});
	}

	return initPromise;
}

export async function closeDatabase(): Promise<void> {
	await db.destroy();
}

const globalForDb = globalThis as typeof globalThis & {
	__dbClose?: () => Promise<void>;
	__dbShutdownRegistered?: boolean;
};

globalForDb.__dbClose = closeDatabase;

if (!globalForDb.__dbShutdownRegistered) {
	globalForDb.__dbShutdownRegistered = true;

	const shutdown = () => {
		void (globalForDb.__dbClose?.() ?? Promise.resolve()).finally(() => process.exit(0));
	};

	process.once("SIGINT", shutdown);
	process.once("SIGTERM", shutdown);
}
