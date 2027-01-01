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

{#snippet scrollText(text: string | undefined, as: "p" | "span")}
	{let boxWidth = $state(0)}
	{let textWidth = $state(0)}
	{let overflows = $derived(textWidth > boxWidth)}

	<div class="scroller" bind:clientWidth={boxWidth}>
		<svelte:element
			this={as}
			class={["track", { scroll: overflows }]}
			style:--duration="{(textWidth + 16) / 24 / 0.8}s"
		>
			<span class="copy">
				<span class="label" bind:offsetWidth={textWidth}>{text}</span>
			</span>
			{#if overflows}
				<span class="copy" aria-hidden="true">{text}</span>
			{/if}
		</svelte:element>
	</div>
{/snippet}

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
	<div
		class="now-playing"
		aria-busy={!loaded}
		data-paused={track?.paused || false}
	>
		<div class="song">
			<div class="cover">
				<span class="pause" role="img" aria-label="Paused"></span>
				<img src={coverSrc} alt="" onerror={handleCoverError} />
			</div>
			<div class="info">
				{#if !loaded}
					<p>Loading track...</p>
					<span>Loading artist...</span>
				{:else if track}
					{@render scrollText(track.title, "p")}
					{@render scrollText(track.artist, "span")}
				{:else if lastPlayed}
					{@render scrollText(lastPlayed.title, "p")}
					{@render scrollText(lastPlayed.artist, "span")}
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

		&[data-paused="true"] {
			.cover {
				> .pause {
					display: block !important;
					visibility: visible !important;
				}

				> img {
					opacity: 80%;
				}
			}
		}

		> .song {
			display: flex;
			position: relative;

			> .cover {
				position: relative;
				flex-shrink: 0;
				border: 1px solid #0003;
				display: grid;
				place-items: center;

				> .pause {
					position: absolute;
					z-index: 2;
					inline-size: 11px;
					block-size: 14px;
					backdrop-filter: blur(40px) grayscale(1) contrast(100)
						invert(1);
					mask: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='11' height='14'><path d='M0 0h4v14H0zM7 0h4v14H7z'/></svg>")
						no-repeat;
					display: none;
					visibility: hidden;
				}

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
				overflow: hidden;
				margin-inline-end: -8px;

				&:before {
					content: "";
					position: absolute;
					top: 0;
					left: calc(2rem + 2px);
					inline-size: 8px;
					block-size: 100%;
					background: linear-gradient(to right, #bbb, transparent);
					z-index: 2;
				}

				&:after {
					content: "";
					position: absolute;
					top: 0;
					right: -8px;
					inline-size: 10px;
					block-size: 100%;
					background: linear-gradient(to left, #bbb, transparent);
				}

				.scroller {
					white-space: nowrap;
					padding-inline-start: 6px;

					p,
					span {
						margin-inline-start: 0;
					}

					> .track {
						display: flex;
						inline-size: max-content;
						margin: 0;

						span {
							font-size: inherit;
							color: inherit;
						}

						.label {
							display: inline-block;
						}

						&.scroll {
							animation: scroll var(--duration) linear infinite;
							animation-delay: 2s;

							> .copy {
								padding-inline-end: 16px;
							}
						}

						@media (prefers-reduced-motion: reduce) {
							&.scroll {
								animation: none;
							}

							> [aria-hidden] {
								display: none;
							}
						}
					}
				}

				p {
					font-size: 13px;
					color: #000;
					margin-inline-start: 6px;
				}

				span {
					font-size: 11px;
					color: #3a3a3a;
					margin-inline-start: 6px;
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

	@keyframes scroll {
		0%,
		20% {
			transform: translateX(0);
		}

		100% {
			transform: translateX(-50%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.scroll {
			animation: none;
		}
	}
</style>
