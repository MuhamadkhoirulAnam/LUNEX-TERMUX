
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

UPDATE_TMP_DIR="$HOME/tmp"
mkdir -p "$UPDATE_TMP_DIR" || error "Tidak bisa membuat direktori sementara."

TMP="$(mktemp "$UPDATE_TMP_DIR/lunex-installer.XXXXXX")" \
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

# ======================================================
# UPDATE COMPLETED
# ======================================================

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
    C_BLUE=$'\033[38;5;75m'
    C_CYAN=$'\033[38;5;117m'
    C_GREEN=$'\033[38;5;78m'
    C_WHITE=$'\033[1;37m'
    C_GRAY=$'\033[38;5;245m'
    C_RESET=$'\033[0m'
else
    C_BLUE=""
    C_CYAN=""
    C_GREEN=""
    C_WHITE=""
    C_GRAY=""
    C_RESET=""
fi

echo
printf '%s╭──────────────────────────────────────────────╮%s\n' "$C_BLUE" "$C_RESET"
printf '%s│%s              %sLUNEX TERMINAL%s                 %s│%s\n' "$C_BLUE" "$C_RESET" "$C_WHITE" "$C_RESET" "$C_BLUE" "$C_RESET"
printf '%s│%s                %sUPDATE REPORT%s                 %s│%s\n' "$C_BLUE" "$C_RESET" "$C_CYAN" "$C_RESET" "$C_BLUE" "$C_RESET"
printf '%s╰──────────────────────────────────────────────╯%s\n' "$C_BLUE" "$C_RESET"
echo

printf '  %s●%s  %sUPDATE COMPLETED SUCCESSFULLY%s\n' "$C_GREEN" "$C_RESET" "$C_GREEN" "$C_RESET"
echo

printf '  %sAPPLICATION%s   LUNEX TERMINAL\n' "$C_GRAY" "$C_RESET"
printf '  %sSTATUS%s        %sUp to date%s\n' "$C_GRAY" "$C_RESET" "$C_GREEN" "$C_RESET"
echo

printf '  %sLAUNCH COMMANDS%s\n' "$C_CYAN" "$C_RESET"
printf '  %s────────────────────────────────────────%s\n' "$C_GRAY" "$C_RESET"
printf '  %s›%s lunex\n' "$C_BLUE" "$C_RESET"
printf '  %s›%s lx\n' "$C_BLUE" "$C_RESET"
echo

printf '%s╭──────────────────────────────────────────────╮%s\n' "$C_GREEN" "$C_RESET"
printf '%s│%s          %sYOUR ENVIRONMENT IS READY%s            %s│%s\n' "$C_GREEN" "$C_RESET" "$C_WHITE" "$C_RESET" "$C_GREEN" "$C_RESET"
printf '%s╰──────────────────────────────────────────────╯%s\n' "$C_GREEN" "$C_RESET"
echo
