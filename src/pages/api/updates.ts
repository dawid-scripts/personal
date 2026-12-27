export const prerender = false;

import type { APIRoute } from "astro";
import { json, readJsonObject, requireApiKey } from "@/lib/api";
import { addUpdate, validateUpdateText } from "@/lib/updates";

export const POST: APIRoute = async ({ request }) => {
	const parsed = await readJsonObject(request);
	if (!parsed.ok) {
		return parsed.response;
	}

	const authError = requireApiKey(parsed.body.key);
	if (authError) {
		return authError;
	}

	const validation = validateUpdateText(parsed.body.text);
	if (!validation.ok) {
		return json({ error: validation.error }, 400);
	}

	validation.text = validation.text.charAt(0).toLowerCase() + validation.text.slice(1);

	try {
		const update = await addUpdate(validation.text);
		return json({ success: true, update }, 201);
	} catch (error) {
		console.error("Failed to add update:", error);
		return json({ error: "Failed to save update" }, 500);
	}
};
