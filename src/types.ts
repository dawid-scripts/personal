import type { Generated, Insertable, Selectable, Updateable } from "kysely";

export interface Database {
	update: UpdateTable;
}
export interface UpdateTable {
	id: Generated<number>;
	date: Generated<number>;
	text: string;
}

export type Update = Selectable<UpdateTable>;
export type NewUpdate = Insertable<UpdateTable>;
export type UpdateUpdate = Updateable<UpdateTable>;
