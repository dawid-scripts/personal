import { createHash, timingSafeEqual } from "node:crypto";

const MAX_BODY_BYTES = 16_384;

export function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json"
		}
	});
}

function timingSafeEqualString(a: string, b: string): boolean {
	const aHash = createHash("sha256").update(a).digest();
	const bHash = createHash("sha256").update(b).digest();
	return timingSafeEqual(aHash, bHash);
}

export function requireApiKey(key: unknown): Response | null {
	const expectedKey = import.meta.env.API_KEY;

	if (!expectedKey) {
		console.error("API_KEY is not configured");
		return json({ error: "Server misconfigured" }, 500);
	}

	if (typeof key !== "string" || !timingSafeEqualString(key, expectedKey)) {
		return json({ error: "Unauthorized" }, 401);
	}

	return null;
}

export type JsonObjectResult =
	| { ok: true; body: Record<string, unknown> }
	| { ok: false; response: Response };

export async function readJsonObject(request: Request): Promise<JsonObjectResult> {
	const contentLength = Number(request.headers.get("content-length") ?? 0);
	if (contentLength > MAX_BODY_BYTES) {
		return { ok: false, response: json({ error: "Request body too large" }, 413) };
	}

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		return { ok: false, response: json({ error: "Invalid JSON body" }, 400) };
	}

	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return { ok: false, response: json({ error: "Invalid request body" }, 400) };
	}

	return { ok: true, body: body as Record<string, unknown> };
}
