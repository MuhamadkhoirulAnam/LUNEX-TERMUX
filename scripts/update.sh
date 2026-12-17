
#!/data/data/com.termux/files/usr/bin/bash

set -Eeuo pipefail

# ======================================================
# LUNEX TERMINAL UPDATE CENTER
# ======================================================

REPO="MuhamadkhoirulAnam/LUNEX-TERMUX"
BRANCH="main"

INSTALLER_URL="https://raw.githubusercontent.com/$REPO/$BRANCH/install.sh"

TMP=""

cleanup() {
    [[ -n "$TMP" && -f "$TMP" ]] && rm -f "$TMP"
}

trap cleanup EXIT

error() {
    echo
    echo "[ERROR] $1"
    exit 1
}

echo "======================================"
echo "       LUNEX TERMINAL UPDATE CENTER"
echo "======================================"
echo

# ======================================================
# ENVIRONMENT CHECK
# ======================================================

if [[ -z "${PREFIX:-}" || ! -d "$PREFIX" ]]; then
    error "Updater hanya mendukung Termux."
fi

if ! command -v curl >/dev/null 2>&1; then
    error "curl tidak ditemukan. Jalankan: pkg install curl"
fi

if ! command -v bash >/dev/null 2>&1; then
    error "Bash tidak ditemukan."
fi

# ======================================================
# DOWNLOAD INSTALLER
# ======================================================

echo "[1/3] Checking GitHub source..."

TMP="$(mktemp "${TMPDIR:-$PREFIX/tmp}/lunex-installer.XXXXXX")" \
    || error "Tidak bisa membuat file sementara."

echo "[2/3] Downloading latest installer..."

curl -fL \
    --retry 3 \
    --retry-delay 2 \
    --connect-timeout 20 \
    "$INSTALLER_URL" \
    -o "$TMP" \
    || error "Gagal mengunduh installer dari GitHub."

[[ -s "$TMP" ]] || error "Installer kosong."

# Basic source validation
if ! grep -q 'LUNEX TERMINAL INSTALLER' "$TMP"; then
    error "File installer tidak valid."
fi

if ! bash -n "$TMP"; then
    error "Syntax installer tidak valid."
fi

# ======================================================
# EXECUTE INSTALLER
# ======================================================

echo "[3/3] Running installer..."
echo

bash "$TMP" || error "Update gagal. Periksa pesan installer di atas."

echo
echo "======================================"
echo "       LUNEX UPDATE COMPLETED"
echo "======================================"
echo
echo "Run LUNEX:"
echo "  lunex"
echo "  lx"
echo
