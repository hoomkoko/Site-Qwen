#!/bin/sh
set -e

log() {
  printf '[entrypoint] %s\n' "$1"
}

if [ -n "${SEALAND_ADMIN_GATEWAY_URL:-}" ]; then
  GATEWAY_SOURCE="SEALAND_ADMIN_GATEWAY_URL"
elif [ -n "${STOREFRONT_INTERNAL_URL:-}" ]; then
  GATEWAY_SOURCE="STOREFRONT_INTERNAL_URL"
elif [ -n "${NEXT_PUBLIC_STOREFRONT_URL:-}" ]; then
  GATEWAY_SOURCE="NEXT_PUBLIC_STOREFRONT_URL"
else
  echo "FATAL: Missing storefront gateway URL. Set SEALAND_ADMIN_GATEWAY_URL or STOREFRONT_INTERNAL_URL. NEXT_PUBLIC_STOREFRONT_URL is accepted only as a fallback." >&2
  exit 1
fi

log "Runtime environment validated (${GATEWAY_SOURCE})."
log "Starting Next.js standalone server on port ${PORT:-3002}..."
exec node apps/super-admin/server.js
