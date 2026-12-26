<script lang="ts">
	import cd from "@/assets/cd.gif";
	import loadingHeader from "@/assets/loading.gif";
	import nowPlayingHeader from "@/assets/nowplaying.gif";
	import lastPlayedHeader from "@/assets/lastplayed.gif";

	import { onMount } from "svelte";
	import type { LastPlayedTrack } from "@/utils/listenbrainz";
	import type { NowPlayingState, PlayingTrack } from "@/lib/nowplaying";

	let loaded = $state(false);
	let track = $state<PlayingTrack | undefined>();
	let lastPlayed = $state<LastPlayedTrack | null>(null);
	let position = $state(0);
	let coverSrc = $state(cd.src);

	function handleCoverError() {
		coverSrc = cd.src;
	}

	onMount(() => {
		const source = new EventSource("/api/nowplaying");

		source.onmessage = (e) => {
			const status = JSON.parse(e.data) as NowPlayingState;
			loaded = true;

			if (status.playing) {
				track = status.track;
				lastPlayed = null;
				position = status.track.positionMs;
				coverSrc = status.track.coverUrl || cd.src;
			} else {
				track = undefined;
				lastPlayed = status.lastPlayed ?? null;
				position = 0;
				coverSrc = lastPlayed?.coverUrl || cd.src;
			}
		};

		return () => source.close();
	});

	$effect(() => {
		if (!track || track.paused) return;

		const durationMs = track.durationMs;
		let last = Date.now();

		const interval = setInterval(() => {
			const now = Date.now();
			const elapsed = now - last;
			last = now;

			position = Math.min(position + elapsed, durationMs);
		}, 250);

		return () => clearInterval(interval);
	});

	const progress = $derived(
		track && track.durationMs > 0
			? Math.min(position / track.durationMs, 1)
			: 0,
	);

	const formatTime = (time: number) => {
		const pad = (n: number) => String(n).padStart(2, "0");
		const totalSeconds = Math.floor(time / 1000);

		return `${pad(Math.floor(totalSeconds / 60) % 60)}:${pad(totalSeconds % 60)}`;
	};
</script>

<div class="card">
	<div class="header">
		{#if !loaded}
			<img src={loadingHeader.src} alt="" />
		{:else if track}
			<img src={nowPlayingHeader.src} alt="" />
		{:else if lastPlayed}
			<img src={lastPlayedHeader.src} alt="" />
		{:else}
			<img src={nowPlayingHeader.src} alt="" />
		{/if}
	</div>
	<div class="now-playing" aria-busy={!loaded}>
		<div class="song">
			<div class="cover">
				<img src={coverSrc} alt="" onerror={handleCoverError} />
			</div>
			<div class="info">
				{#if !loaded}
					<p>Loading track...</p>
					<span>Loading artist...</span>
				{:else if track}
					<p>{track.title}</p>
					<span>{track.artist}</span>
				{:else if lastPlayed}
					<p>{lastPlayed.title}</p>
					<span>{lastPlayed.artist}</span>
				{:else}
					<p>Not playing</p>
					<span></span>
				{/if}
			</div>
		</div>
		<div class="time">
			<div class="times">
				{#if track}
					<span>{formatTime(position)}</span>
					<span>{formatTime(track.durationMs)}</span>
				{:else}
					<span>--:--</span>
					<span>--:--</span>
				{/if}
			</div>
			<div class="progress">
				{#if track}
					<div
						class="passed"
						style:inline-size={`${progress * 100}%`}
					></div>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.now-playing {
		padding: 2px;
		display: flex;
		flex-direction: column;
		gap: 4px;

		> .song {
			display: flex;
			gap: 8px;
			> .cover {
				flex-shrink: 0;
				border: 1px solid #0003;

				> img {
					inline-size: 2rem;
					block-size: 2rem;
				}
			}

			> .info {
				padding-block-start: 4px;
				display: flex;
				flex-direction: column;
				line-height: 1;
				max-width: 100%;
				min-width: 0;

				> p {
					font-size: 13px;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}

				> span {
					font-size: 11px;
					color: #3a3a3a;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}
			}
		}
		> .time {
			display: flex;
			flex-direction: column;

			> .times {
				display: flex;
				justify-content: space-between;

				> span {
					font-size: 8px;
					font-variant-numeric: tabular-nums;
				}
			}

			> .progress {
				inline-size: 100%;
				block-size: 2px;
				background-color: #666;

				> .passed {
					inline-size: 100%;
					block-size: 100%;
					position: relative;
					background-color: #000;

					&::before {
						content: "";
						position: absolute;
						right: -1px;
						inline-size: 1.5px;
						block-size: 100%;
						background-color: #bbbbbb;
					}

					&::after {
						content: "";
						position: absolute;
						right: 0;
						top: -2px;
						inline-size: 1.5px;
						block-size: 6px;
						background-color: #000;
					}
				}
			}
		}
	}
</style>
