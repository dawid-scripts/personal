export const prerender = false;

import type { APIRoute } from "astro";
import { fetchSubsonicCoverArt } from "@/utils/subsonic";

const COVER_SIZE = 128;

export const GET: APIRoute = async ({ params }) => {
	const id = params.id;
	if (!id) {
		return new Response("Not found", { status: 404 });
	}

	try {
		const image = await fetchSubsonicCoverArt(id, COVER_SIZE);

		return new Response(image.body, {
			status: 200,
			headers: {
				"Content-Type": image.headers.get("content-type") ?? "image/jpeg",
				"Cache-Control": "public, max-age=604800, stale-while-revalidate=86400"
			}
		});
	} catch (err) {
		console.error("Failed to fetch cover art", err);
		return new Response("Cover art not found", { status: 404 });
	}
};
