export const prerender = false;

import type { APIRoute } from "astro";
import { json, readJsonObject, requireApiKey } from "@/lib/api";
import { deleteUpdate } from "@/lib/updates";

function parseId(value: string | undefined): number | null {
	if (!value || !/^\d+$/.test(value)) {
		return null;
	}

	const id = Number(value);
	return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export const DELETE: APIRoute = async ({ request, params }) => {
	const parsed = await readJsonObject(request);
	if (!parsed.ok) {
		return parsed.response;
	}

	const authError = requireApiKey(parsed.body.key);
	if (authError) {
		return authError;
	}

	const id = parseId(params.id);
	if (id === null) {
		return json({ error: "Invalid update id" }, 400);
	}

	try {
		const update = await deleteUpdate(id);
		if (!update) {
			return json({ error: "Update not found" }, 404);
		}

		return json({ success: true, update });
	} catch (error) {
		console.error("Failed to delete update:", error);
		return json({ error: "Failed to delete update" }, 500);
	}
};
