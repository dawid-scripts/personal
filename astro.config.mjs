// @ts-check
import node from "@astrojs/node";
import svelte from "@astrojs/svelte";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig } from "astro/config";

// Load local .env into process.env for dev/preview. In Docker there is no .env
// in the image; secrets come from the container environment at runtime.
const envPath = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(envPath)) {
	process.loadEnvFile(envPath);
}

// https://astro.build/config
export default defineConfig({
	vite: {
		resolve: {
			alias: {
				"@": "/src"
			}
		}
	},
	integrations: [svelte()],
	adapter: node({
		mode: "standalone"
	})
});
