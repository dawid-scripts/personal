#!/usr/bin/env bash
set -euo pipefail

TAG="${1:-}"
if [[ -z "$TAG" ]]; then
	echo "Usage: $0 <image-tag>" >&2
	exit 2
fi

USER_HOME="$(getent passwd "$(id -un)" 2>/dev/null | cut -d: -f6 || true)"
USER_HOME="${USER_HOME:-$HOME}"
DOCKER_DIR="${DOCKER_DIR:-$USER_HOME/docker}"
STATE_DIR="${DEPLOY_STATE_DIR:-$DOCKER_DIR/.personal-deploy-state}"
PREVIOUS_TAG_FILE="$STATE_DIR/previous-tag"

if [[ ! -f "$DOCKER_DIR/docker-compose.yaml" ]]; then
	echo "Compose file not found at $DOCKER_DIR/docker-compose.yaml" >&2
	exit 1
fi

mkdir -p "$STATE_DIR"
cd "$DOCKER_DIR"

previous_tag=""
if [[ -f "$PREVIOUS_TAG_FILE" ]]; then
	previous_tag="$(tr -d '[:space:]' < "$PREVIOUS_TAG_FILE")"
fi

verify() {
	docker compose exec -T personal node -e '
		Promise.all([
			fetch("http://127.0.0.1:4321/api/health").then((r) => {
				if (!r.ok) throw new Error("health HTTP " + r.status);
				return r.json();
			}),
			fetch("http://127.0.0.1:4321/").then((r) => {
				if (!r.ok) throw new Error("home HTTP " + r.status);
				return r.status;
			})
		])
			.then(([health, home]) => console.log("health:", JSON.stringify(health), "home:", home))
			.catch((error) => {
				console.error(error);
				process.exit(1);
			});
	'
}

deploy_tag() {
	local tag="$1"
	echo "Pulling image tag: $tag"
	PERSONAL_IMAGE_TAG="$tag" docker compose pull personal || return 1
	echo "Starting personal with tag: $tag"
	PERSONAL_IMAGE_TAG="$tag" timeout 120 docker compose up -d --wait personal || return 1
}

rollback() {
	if [[ -n "$previous_tag" && "$previous_tag" != "$TAG" ]]; then
		echo "Rolling back to $previous_tag" >&2
		deploy_tag "$previous_tag" || true
		verify || true
	fi
}

echo "Deploying tag: $TAG (previous successful: ${previous_tag:-none})"

if ! deploy_tag "$TAG"; then
	echo "Failed to start tag $TAG" >&2
	rollback
	exit 1
fi

if ! verify; then
	echo "Health check failed for tag $TAG" >&2
	rollback
	exit 1
fi

printf '%s\n' "$TAG" > "$PREVIOUS_TAG_FILE"
echo "Successfully deployed $TAG"
