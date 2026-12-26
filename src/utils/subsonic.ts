import { createHash } from "node:crypto";

function randomHex(bytesCount: number) {
	const bytes = crypto.getRandomValues(new Uint8Array(bytesCount));
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const auth = (() => {
	const password = import.meta.env.NAVIDROME_PASSWORD;
	if (!password) throw new Error("NAVIDROME_PASSWORD is not set");

	const salt = randomHex(8);
	const token = createHash("md5")
		.update(password + salt)
		.digest("hex");
	return { salt, token };
})();

export function buildSubsonicParams(extra = {}) {
	return new URLSearchParams({
		u: import.meta.env.NAVIDROME_USERNAME,
		s: auth.salt,
		t: auth.token,
		v: "1.16.1",
		c: "personal",
		f: "json",
		...extra
	});
}

export async function fetchSubsonic<K extends keyof SubsonicEndpoints>(
	endpoint: K,
	extraParams: Record<string, string> = {}
): Promise<SubsonicEndpoints[K]> {
	const query = buildSubsonicParams(extraParams);
	const response = await fetch(`${import.meta.env.NAVIDROME_URL}/rest/${endpoint}.view?${query}`, {
		cache: "no-store"
	});

	if (response.status === 401 || response.status === 403) {
		throw new Error(`Authentication failed (${response.status}) — check your key`);
	}
	if (!response.ok) {
		throw new Error(`Server returned HTTP ${response.status}`);
	}

	const payload = await response.json();
	const subsonic = payload["subsonic-response"];

	if (!subsonic || subsonic.status !== "ok") {
		const err = subsonic?.error;
		throw new Error(`Navidrome error ${err?.code ?? "?"}: ${err?.message ?? "unknown"}`);
	}

	return subsonic;
}

export async function fetchSubsonicCoverArt(coverArtId: string, size = 128): Promise<Response> {
	const query = buildSubsonicParams({
		id: coverArtId,
		size: String(size),
		square: "true"
	});
	const response = await fetch(`${import.meta.env.NAVIDROME_URL}/rest/getCoverArt?${query}`, {
		cache: "no-store"
	});

	if (response.status === 401 || response.status === 403) {
		throw new Error(`Authentication failed (${response.status}) — check your key`);
	}
	if (!response.ok) {
		throw new Error(`Server returned HTTP ${response.status}`);
	}

	const contentType = response.headers.get("content-type") ?? "";
	if (!contentType.startsWith("image/")) {
		throw new Error(`Unexpected cover art response type: ${contentType || "unknown"}`);
	}

	return response;
}

export interface SubsonicBaseResponse {
	status: "ok" | "failed";
	version: string;
	type?: string; // e.g. "navidrome"
	serverVersion?: string;
	openSubsonic?: boolean;
	error?: { code: number; message: string };
}

export interface NowPlayingEntry {
	id: string;
	title: string;
	album?: string;
	artist?: string;
	track?: number;
	coverArt?: string;
	duration?: number;
	positionMs?: number;
	username: string;
	minutesAgo: number;
	playerId: number;
	playerName?: string;
	playbackRate?: number;
	state?: "starting" | "playing" | "paused" | "stopped";
}

export interface NowPlaying {
	entry?: NowPlayingEntry[];
}

export interface GetNowPlayingResponse extends SubsonicBaseResponse {
	nowPlaying?: NowPlaying;
}

export interface ItemGenre {
	name: string;
}

export interface ArtistID3 {
	id: string;
	name: string;
	coverArt?: string;
	albumCount?: number;
	artistImageUrl?: string;
	starred?: string;
	userRating?: number;
	musicBrainzId?: string;
	sortName?: string;
	disambiguation?: string;
	roles?: string[];
}

export interface Contributor {
	role: string;
	subRole?: string;
	artist: ArtistID3;
}

export interface ReplayGain {
	trackGain?: number;
	albumGain?: number;
	trackPeak?: number;
	albumPeak?: number;
	baseGain?: number;
	fallbackGain?: number;
}

export interface Work {
	name: string;
	musicBrainzId?: string;
}

export interface Movement {
	name: string;
	number?: number;
	count?: number;
}

export interface Song {
	id: string;
	parent?: string;
	isDir: boolean;
	title: string;
	album?: string;
	artist?: string;
	track?: number;
	year?: number;
	genre?: string;
	coverArt?: string;
	size?: number;
	contentType?: string;
	suffix?: string;
	transcodedContentType?: string;
	transcodedSuffix?: string;
	duration?: number;
	bitRate?: number;
	bitDepth?: number;
	samplingRate?: number;
	channelCount?: number;
	path?: string;
	isVideo?: boolean;
	userRating?: number;
	averageRating?: number;
	playCount?: number;
	discNumber?: number;
	created?: string;
	starred?: string;
	albumId?: string;
	artistId?: string;
	type?: string;
	mediaType?: string;
	bookmarkPosition?: number;
	originalWidth?: number;
	originalHeight?: number;
	played?: string;
	bpm?: number;
	comment?: string;
	sortName?: string;
	musicBrainzId?: string;
	isrc?: string[];
	genres?: ItemGenre[];
	artists?: ArtistID3[];
	displayArtist?: string;
	albumArtists?: ArtistID3[];
	displayAlbumArtist?: string;
	contributors?: Contributor[];
	displayComposer?: string;
	moods?: string[];
	replayGain?: ReplayGain;
	explicitStatus?: string;
	works?: Work[];
	movements?: Movement[];
	groupings?: string[];
}

export interface GetSongResponse extends SubsonicBaseResponse {
	song?: Song;
}

export interface SubsonicEndpoints {
	getNowPlaying: GetNowPlayingResponse;
	getSong: GetSongResponse;
}

export type SubsonicEnvelope<T> = { "subsonic-response": T };
