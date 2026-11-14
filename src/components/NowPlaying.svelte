<script lang="ts">
	import header from "../assets/nowplaying.gif";
</script>

<div class="card">
	<div class="header">
		<img src={header.src} alt="" />
	</div>
	<div class="now-playing">
		<div class="song">
			<div class="cover"></div>
			<div class="info">
				<p>Bad Romance</p>
				<span>Lady Gaga</span>
			</div>
		</div>
		<div class="time">
			<div class="times">
				<span> 1:58 </span>
				<span>3:54</span>
			</div>
			<div class="progress">
				<div class="passed"></div>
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
				inline-size: 2rem;
				block-size: 2rem;
				background-color: #808080;
			}
			> .info {
				padding-block-start: 3px;
				display: flex;
				flex-direction: column;
				line-height: 1;

				> p {
					font-size: 13px;
				}

				> span {
					font-size: 11px;
					color: #3a3a3a;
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
