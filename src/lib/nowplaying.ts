import type { LastPlayedTrack } from "@/utils/listenbrainz";
import { fetchSubsonic } from "@/utils/subsonic";

export interface PlayingTrack {
	id: string;
	title: string;
	artist: string | undefined;
	album: string | undefined;
	coverUrl: string | null;
	durationMs: number;
	positionMs: number;
	paused: boolean;
}

export type NowPlayingState =
	| { playing: true; track: PlayingTrack }
	| { playing: false; error?: string; lastPlayed?: LastPlayedTrack | null };

export async function getNowPlaying(): Promise<NowPlayingState> {
	try {
		const data = await fetchSubsonic("getNowPlaying");
		const entries = data.nowPlaying?.entry ?? [];
		const ownEntries = entries.filter((e) => e.username === import.meta.env.NAVIDROME_USERNAME);
		const entry = (ownEntries.length > 0 ? ownEntries : entries)[0] ?? null;

		const isStopped =
			!entry || entry.state === "stopped" || (!entry.state && (entry.minutesAgo ?? 0) > 10);

		if (isStopped) {
			return { playing: false };
		}

		const isPaused = entry.state === "paused" || entry.playbackRate === 0;

		return {
			track: {
				id: entry.id,
				title: entry.title,
				artist: entry.artist,
				album: entry.album,
				coverUrl: entry.coverArt ? `/api/cover/${encodeURIComponent(entry.coverArt)}` : null,
				durationMs: (entry.duration || 0) * 1000,
				positionMs: entry.positionMs ?? 0,
				paused: isPaused
			},
			playing: true
		};
	} catch (error) {
		return {
			playing: false,
			error: error instanceof Error ? error.message : String(error)
		};
	}
}
