#!/data/data/com.termux/files/usr/bin/bash

LUNEX_VERSION="1.0.0"
LUNEX_NAME="LUNEX Terminal"

LUNEX_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LUNEX_CONFIG="${HOME}/.config/lunex"
LUNEX_DATA="${HOME}/.local/share/lunex"
LUNEX_CACHE="${HOME}/.cache/lunex"
LUNEX_BACKUP="${HOME}/LUNEX-Backups"

mkdir -p "$LUNEX_CONFIG" "$LUNEX_DATA" "$LUNEX_CACHE"

LUNEX_THEME="${LUNEX_THEME:-dark}"
LUNEX_REPO="MuhamadkhoirulAnam/LUNEX-TERMUX"
LUNEX_BRANCH="main"

export LUNEX_VERSION LUNEX_NAME LUNEX_ROOT
export LUNEX_CONFIG LUNEX_DATA LUNEX_CACHE LUNEX_BACKUP

if [[ -f "$LUNEX_CONFIG/default.conf" ]]; then
    source "$LUNEX_CONFIG/default.conf"
fi
