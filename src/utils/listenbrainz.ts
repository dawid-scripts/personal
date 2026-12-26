import { requireEnv } from "@/utils/env";

export interface LastPlayedTrack {
	id: string;
	title: string;
	artist: string;
	album?: string;
	coverUrl: string | null;
}

interface ListenBrainzListen {
	recording_msid?: string;
	track_metadata?: {
		track_name?: string;
		artist_name?: string;
		release_name?: string;
		additional_info?: {
			recording_mbid?: string;
			release_mbid?: string;
			artist_names?: string[];
		};
		mbid_mapping?: {
			recording_mbid?: string;
			release_mbid?: string;
			caa_release_mbid?: string;
			recording_name?: string;
		};
	};
}

export async function fetchLastListen(): Promise<LastPlayedTrack | null> {
	const username = requireEnv("LISTENBRAINZ_USERNAME");
	if (!username) throw new Error("LISTENBRAINZ_USERNAME is not set");

	const response = await fetch(
		`https://api.listenbrainz.org/1/user/${encodeURIComponent(username)}/listens?count=1`,
		{
			headers: { Accept: "application/json" },
			signal: AbortSignal.timeout(10_000)
		}
	);

	if (!response.ok) {
		throw new Error(`ListenBrainz returned HTTP ${response.status}`);
	}

	const data = (await response.json()) as {
		payload?: { listens?: ListenBrainzListen[] };
	};
	const listen = data.payload?.listens?.[0];
	if (!listen) {
		return null;
	}

	const metadata = listen.track_metadata ?? {};
	const info = metadata.additional_info ?? {};
	const mapping = metadata.mbid_mapping ?? {};

	const title = metadata.track_name ?? mapping.recording_name ?? "Unknown title";
	const artist = metadata.artist_name ?? info.artist_names?.join(", ") ?? "Unknown artist";
	const id =
		info.recording_mbid ?? listen.recording_msid ?? mapping.recording_mbid ?? `${title}:${artist}`;
	const releaseMbid = mapping.caa_release_mbid ?? mapping.release_mbid ?? info.release_mbid;

	return {
		id,
		title,
		artist,
		album: metadata.release_name,
		coverUrl: releaseMbid ? `https://coverartarchive.org/release/${releaseMbid}/front-250` : null
	};
}
