#!/data/data/com.termux/files/usr/bin/bash

set -Eeuo pipefail

# ======================================================
# LUNEX TERMINAL INSTALLER
# Hybrid TUI + CLI
# ======================================================

REPO="MuhamadkhoirulAnam/LUNEX-TERMUX"
BRANCH="main"
VERSION="1.0.0"

APP_DIR="$HOME/.local/share/lunex/app"
CONFIG_DIR="$HOME/.config/lunex"
DATA_DIR="$HOME/.local/share/lunex"
BIN_DIR="${PREFIX:-}/bin"

ARCHIVE_URL="https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH"

TMP=""
STAGE_DIR=""
BACKUP_DIR=""
INSTALL_OK=0

# ======================================================
# CLEANUP AND ROLLBACK
# ======================================================

cleanup() {
    local exit_code=$?

    if [[ "$INSTALL_OK" -ne 1 && -n "$BACKUP_DIR" && -d "$BACKUP_DIR" ]]; then
        echo
        echo "[ROLLBACK] Restoring previous installation..."

        rm -rf "$APP_DIR"

        if mv "$BACKUP_DIR" "$APP_DIR"; then
            echo "[ROLLBACK] Previous installation restored."
        else
            echo "[ERROR] Backup remains at: $BACKUP_DIR"
        fi
    fi

    [[ -n "$TMP" && -d "$TMP" ]] && rm -rf "$TMP"
    [[ -n "$STAGE_DIR" && -d "$STAGE_DIR" ]] && rm -rf "$STAGE_DIR"

    return "$exit_code"
}

trap cleanup EXIT

error() {
    echo
    echo "[ERROR] $1" >&2
    exit 1
}

banner() {
    clear 2>/dev/null || true

    echo "======================================"
    echo "       LUNEX TERMINAL INSTALLER"
    echo "======================================"
    echo
}

# ======================================================
# ENVIRONMENT CHECK
# ======================================================

banner

if [[ -z "${PREFIX:-}" || ! -d "$PREFIX" ]]; then
    error "Installer ini hanya mendukung Termux."
fi

if ! command -v pkg >/dev/null 2>&1; then
    error "Package manager Termux tidak ditemukan."
fi

mkdir -p "$DATA_DIR" "$CONFIG_DIR" "$BIN_DIR"

if [[ ! -w "$BIN_DIR" ]]; then
    error "Tidak memiliki izin menulis ke $BIN_DIR"
fi

echo "[1/6] Checking dependencies..."

pkg install curl tar -y

command -v curl >/dev/null 2>&1 || error "curl tidak tersedia."
command -v tar >/dev/null 2>&1 || error "tar tidak tersedia."

# ======================================================
# DOWNLOAD SOURCE
# ======================================================

echo "[2/6] Downloading LUNEX source..."

TMP="$(mktemp -d)"

curl -fL \
    --retry 3 \
    --retry-delay 2 \
    --connect-timeout 20 \
    "$ARCHIVE_URL" \
    -o "$TMP/lunex.tar.gz" \
    || error "Gagal mengunduh source GitHub."

[[ -s "$TMP/lunex.tar.gz" ]] || error "File download kosong."

# ======================================================
# EXTRACT SOURCE
# ======================================================

echo "[3/6] Extracting source..."

mkdir -p "$TMP/extracted"

tar -xzf "$TMP/lunex.tar.gz" -C "$TMP/extracted" \
    || error "Gagal mengekstrak source."

BIN_FILE="$(find "$TMP/extracted" -type f -path '*/bin/lunex' -print -quit)"

[[ -n "$BIN_FILE" ]] || error "bin/lunex tidak ditemukan."

SOURCE_DIR="$(dirname "$(dirname "$BIN_FILE")")"

# ======================================================
# VALIDATE SOURCE
# ======================================================

REQUIRED_FILES=(
    "bin/lunex"
    "core/config.sh"
    "core/ui.sh"
    "core/helpers.sh"
    "core/router.sh"
    "modules/dashboard/dashboard.sh"
    "modules/system/system.sh"
    "modules/hosting/hosting.sh"
)

for file in "${REQUIRED_FILES[@]}"; do
    [[ -f "$SOURCE_DIR/$file" ]] \
        || error "Source tidak lengkap: $file"
done

# ======================================================
# CHECK SHELL SYNTAX
# ======================================================

echo "[4/6] Checking source syntax..."

while IFS= read -r -d '' file; do
    bash -n "$file" || error "Syntax error: $file"
done < <(find "$SOURCE_DIR" -type f -name '*.sh' -print0)

echo "[SUCCESS] Source validation passed."

# ======================================================
# PREPARE INSTALLATION
# ======================================================

STAGE_DIR="$DATA_DIR/.lunex-install-$$"

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"

cp -a "$SOURCE_DIR/." "$STAGE_DIR/" \
    || error "Gagal menyalin source."

chmod 755 "$STAGE_DIR/bin/lunex"

while IFS= read -r -d '' file; do
    chmod 755 "$file"
done < <(find "$STAGE_DIR/scripts" -maxdepth 1 -type f -name '*.sh' -print0 2>/dev/null || true)

# ======================================================
# BACKUP AND REPLACE
# ======================================================

echo "[5/6] Installing LUNEX..."

if [[ -d "$APP_DIR" ]]; then
    BACKUP_DIR="$DATA_DIR/app-backup-$(date +%Y%m%d-%H%M%S)-$$"

    mv "$APP_DIR" "$BACKUP_DIR" \
        || error "Gagal membuat backup aplikasi lama."
fi

mv "$STAGE_DIR" "$APP_DIR" \
    || error "Gagal memasang aplikasi baru."

STAGE_DIR=""

# ======================================================
# PRESERVE CONFIGURATION
# ======================================================

if [[ ! -f "$CONFIG_DIR/default.conf" && -f "$APP_DIR/config/default.conf" ]]; then
    cp "$APP_DIR/config/default.conf" "$CONFIG_DIR/default.conf" \
        || error "Gagal membuat konfigurasi awal."
fi

# ======================================================
# REGISTER COMMANDS
# ======================================================

echo "[6/6] Registering commands..."

create_launcher() {
    local command_name="$1"
    local target="$BIN_DIR/$command_name"
    local temporary="$BIN_DIR/.${command_name}.tmp.$$"

    cat > "$temporary" <<'EOF'
#!/data/data/com.termux/files/usr/bin/bash

APP="$HOME/.local/share/lunex/app/bin/lunex"

if [[ ! -f "$APP" ]]; then
    echo "LUNEX ERROR: Application not found."
    echo "Please reinstall LUNEX Terminal."
    exit 1
fi

exec bash "$APP" "$@"
EOF

    chmod 755 "$temporary"
    mv -f "$temporary" "$target"
}

create_launcher "lunex"
create_launcher "lx"

# ======================================================
# ======================================================
# INSTALLATION COMPLETE
# ======================================================

INSTALL_OK=1

# Terminal colors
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
printf '%s│%s           %sINSTALLATION REPORT%s              %s│%s\n' "$C_BLUE" "$C_RESET" "$C_CYAN" "$C_RESET" "$C_BLUE" "$C_RESET"
printf '%s╰──────────────────────────────────────────────╯%s\n' "$C_BLUE" "$C_RESET"
echo

printf '  %s●%s  %sINSTALLATION SUCCESSFUL%s\n' "$C_GREEN" "$C_RESET" "$C_GREEN" "$C_RESET"
echo

printf '  %sVERSION%s       %s%s%s\n' "$C_GRAY" "$C_RESET" "$C_WHITE" "$VERSION" "$C_RESET"
printf '  %sPLATFORM%s      Android / Termux\n' "$C_GRAY" "$C_RESET"
printf '  %sLOCATION%s      %s\n' "$C_GRAY" "$C_RESET" "$APP_DIR"
echo

printf '  %sAVAILABLE COMMANDS%s\n' "$C_CYAN" "$C_RESET"
printf '  %s────────────────────────────────────────%s\n' "$C_GRAY" "$C_RESET"
printf '  %s%-22s%s %s\n' "$C_WHITE" "lunex" "$C_RESET" "Launch LUNEX"
printf '  %s%-22s%s %s\n' "$C_WHITE" "lx" "$C_RESET" "Short command"
echo

printf '  %sQUICK EXAMPLES%s\n' "$C_CYAN" "$C_RESET"
printf '  %s────────────────────────────────────────%s\n' "$C_GRAY" "$C_RESET"

for command_example in \
    "lx" \
    "lx dashboard" \
    "lx hosting" \
    "lx hosting start" \
    "lx monitor" \
    "lx update" \
    "lx help"
do
    printf '  %s›%s %s\n' "$C_BLUE" "$C_RESET" "$command_example"
done

if [[ -n "$BACKUP_DIR" && -d "$BACKUP_DIR" ]]; then
    echo
    printf '  %sBACKUP INFORMATION%s\n' "$C_CYAN" "$C_RESET"
    printf '  %s────────────────────────────────────────%s\n' "$C_GRAY" "$C_RESET"
    printf '  %sPrevious installation backup:%s\n' "$C_GRAY" "$C_RESET"
    printf '  %s\n' "$BACKUP_DIR"
fi

echo
printf '%s╭──────────────────────────────────────────────╮%s\n' "$C_GREEN" "$C_RESET"
printf '%s│%s       %sLUNEX IS READY TO USE%s                 %s│%s\n' "$C_GREEN" "$C_RESET" "$C_WHITE" "$C_RESET" "$C_GREEN" "$C_RESET"
printf '%s╰──────────────────────────────────────────────╯%s\n' "$C_GREEN" "$C_RESET"
echo
printf '  %sRun:%s %slunex%s  or  %slx%s\n' "$C_GRAY" "$C_RESET" "$C_GREEN" "$C_RESET" "$C_GREEN" "$C_RESET"
echo
