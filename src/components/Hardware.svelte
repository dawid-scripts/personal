<script lang="ts">
	import header from "../assets/hardware.gif";
	import icon from "../assets/x220.gif";
</script>

<div class="card">
	<div class="header">
		<img src={header.src} alt="" />
	</div>
	<div class="hardware">
		<div class="head">
			<div class="icon">
				<img src={icon.src} alt="" />
			</div>
			<div class="info">
				<p>dawid@x220</p>
				<span>Thinkpad X220</span>
			</div>
		</div>
		<table>
			<tbody>
				<tr><th scope="row">OS</th><td>Debian 12</td></tr>
				<tr><th scope="row">Uptime</th><td>19d, 8h, 20m</td></tr>
			</tbody>

			<tbody>
				<tr><th scope="row">Memory</th><td>2.81/12.52 GiB</td></tr>
			</tbody>

			<tbody>
				<tr><th scope="row">Disk</th><td>148.3/476.9 GB</td></tr>
			</tbody>
		</table>
	</div>
</div>

<style>
	.hardware {
		padding: 2px;
		display: flex;
		flex-direction: column;

		.head {
			display: flex;
			gap: 3px;
			> .icon {
				inline-size: 40px;
				block-size: 40px;
				margin-inline-start: -2px;

				img {
					object-fit: cover;
				}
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
		table {
			width: 100%;
			border-collapse: collapse;
			font-size: 10px;
			border: 1px solid #000;
		}

		tbody + tbody {
			border-top: 1px solid currentColor;
		}

		th,
		td {
			padding-inline: 4px;
			line-height: 1.1;
			text-align: left;
			font-weight: 400;
			vertical-align: top;
			overflow-wrap: anywhere;
		}
		th {
			width: 34%;
			white-space: nowrap;
			color: #3a3a3a;
		}
		td {
			border-left: 1px solid currentColor;
		}

		tbody tr:first-child > * {
			padding-top: 4px;
		}
		tbody tr:last-child > * {
			padding-bottom: 4px;
		}
	}
</style>
