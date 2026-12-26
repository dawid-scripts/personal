import { getNowPlaying, type NowPlayingState } from "@/lib/nowplaying";
import { fetchLastListen, type LastPlayedTrack } from "@/utils/listenbrainz";
import type { APIRoute } from "astro";

export const prerender = false;

const POLL_INTERVAL_MS = 1000;
const HEARTBEAT_INTERVAL_MS = 20_000;
const PAUSED_STOP_AFTER_UPDATES = 15;
const LAST_PLAYED_TTL_MS = 30_000;

function stateKey(status: NowPlayingState): string {
	return status.playing
		? `playing:${status.track.id}:${status.track.paused}`
		: `stopped:${status.error ?? ""}:${status.lastPlayed?.id ?? ""}`;
}

let lastPlayedCache: LastPlayedTrack | null | undefined;
let lastPlayedFetchedAt = 0;
let lastPlayedInFlight: Promise<LastPlayedTrack | null> | undefined;

async function getLastPlayed(): Promise<LastPlayedTrack | null> {
	const now = Date.now();
	if (now - lastPlayedFetchedAt < LAST_PLAYED_TTL_MS) {
		return lastPlayedCache ?? null;
	}

	if (lastPlayedInFlight) {
		return lastPlayedInFlight;
	}

	lastPlayedInFlight = (async () => {
		try {
			const lastPlayed = await fetchLastListen();
			lastPlayedCache = lastPlayed;
			return lastPlayed;
		} catch (error) {
			console.error("Failed to fetch last played from ListenBrainz:", error);
			return lastPlayedCache ?? null;
		} finally {
			lastPlayedFetchedAt = Date.now();
			lastPlayedInFlight = undefined;
		}
	})();

	return lastPlayedInFlight;
}

export const GET: APIRoute = ({ request }) => {
	const encoder = new TextEncoder();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let heartbeat: ReturnType<typeof setInterval> | undefined;
	let controllerRef: ReadableStreamDefaultController<Uint8Array> | undefined;
	let closed = false;

	const stop = () => {
		if (closed) return;
		closed = true;
		if (timer !== undefined) clearTimeout(timer);
		if (heartbeat !== undefined) clearInterval(heartbeat);
		timer = undefined;
		heartbeat = undefined;
		try {
			controllerRef?.close();
		} catch {
			// Stream was already cancelled/closed.
		}
	};

	request.signal.addEventListener("abort", stop, { once: true });

	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			controllerRef = controller;
			let lastKey: string | undefined;
			let pausedCount = 0;
			let pausedTrackId: string | undefined;

			const send = (chunk: string) => {
				if (closed) return;
				controller.enqueue(encoder.encode(chunk));
			};

			heartbeat = setInterval(() => send(": ping\n\n"), HEARTBEAT_INTERVAL_MS);

			const update = async () => {
				if (closed) return;

				try {
					let status = await getNowPlaying();
					if (closed) return;

					if (status.playing) {
						if (status.track.paused) {
							if (status.track.id !== pausedTrackId) {
								pausedTrackId = status.track.id;
								pausedCount = 0;
							}
							pausedCount++;

							if (pausedCount >= PAUSED_STOP_AFTER_UPDATES) {
								status = { playing: false };
							}
						} else {
							pausedCount = 0;
							pausedTrackId = undefined;
						}
					} else {
						pausedCount = 0;
						pausedTrackId = undefined;
					}

					if (!status.playing) {
						const lastPlayed = await getLastPlayed();
						if (closed) return;
						status = { ...status, lastPlayed };
					}

					const key = stateKey(status);
					if (key !== lastKey) {
						lastKey = key;
						send(`data: ${JSON.stringify(status)}\n\n`);
					}
				} catch (error) {
					console.error("Failed to poll Now Playing:", error);
				} finally {
					if (!closed) {
						timer = setTimeout(update, POLL_INTERVAL_MS);
					}
				}
			};

			await update();
		},
		cancel() {
			stop();
		}
	});

	return new Response(stream, {
		headers: {
			"Content-Type": "text/event-stream",
			"Cache-Control": "no-cache, no-transform",
			Connection: "keep-alive",
			"X-Accel-Buffering": "no"
		}
	});
};
