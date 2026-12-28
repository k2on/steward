#!/usr/bin/env bash
# Starts Expo, advertising this machine's Tailscale name when connected (otherwise the LAN IP).
set -euo pipefail
cd "$(dirname "$0")/../apps/client"

if [ -z "${REACT_NATIVE_PACKAGER_HOSTNAME:-}" ]; then
  REACT_NATIVE_PACKAGER_HOSTNAME=$(tailscale status --json 2>/dev/null | bun -e '
    const { BackendState, Self } = await Bun.stdin.json()
    if (BackendState === "Running") console.log(Self.DNSName.replace(/\.$/, "") || Self.TailscaleIPs[0])
  ' 2>/dev/null || true)
  export REACT_NATIVE_PACKAGER_HOSTNAME
fi

exec bun run start "$@"
