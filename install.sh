
#!/data/data/com.termux/files/usr/bin/bash

set -Eeuo pipefail

# ======================================================
# LUNEX TERMINAL INSTALLER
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

cleanup() {
    [[ -n "$TMP" && -d "$TMP" ]] && rm -rf "$TMP"
    [[ -n "$STAGE_DIR" && -d "$STAGE_DIR" ]] && rm -rf "$STAGE_DIR"
}

trap cleanup EXIT

error() {
    echo
    echo "[ERROR] $1"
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
# CHECK ENVIRONMENT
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
    || error "Gagal mengunduh source dari GitHub."

[[ -s "$TMP/lunex.tar.gz" ]] || error "File download kosong."

# ======================================================
# EXTRACT SOURCE
# ======================================================

echo "[3/6] Extracting source..."

mkdir -p "$TMP/extracted"

tar -xzf "$TMP/lunex.tar.gz" -C "$TMP/extracted" \
    || error "Gagal mengekstrak source."

BIN_FILE="$(find "$TMP/extracted" -type f -path '*/bin/lunex' -print -quit)"

[[ -n "$BIN_FILE" ]] || error "Source tidak valid: bin/lunex tidak ditemukan."

SOURCE_DIR="$(dirname "$(dirname "$BIN_FILE")")"

# Validate required files

REQUIRED_FILES=(
    "bin/lunex"
    "core/config.sh"
    "core/ui.sh"
    "core/helpers.sh"
    "core/router.sh"
)

for file in "${REQUIRED_FILES[@]}"; do
    [[ -f "$SOURCE_DIR/$file" ]] || error "File source tidak ditemukan: $file"
done

# ======================================================
# PREPARE INSTALLATION
# ======================================================

echo "[4/6] Preparing installation..."

STAGE_DIR="$DATA_DIR/.lunex-install-$$"

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"

cp -a "$SOURCE_DIR/." "$STAGE_DIR/" \
    || error "Gagal menyalin source."

chmod 755 "$STAGE_DIR/bin/lunex"

if [[ -d "$STAGE_DIR/scripts" ]]; then
    while IFS= read -r -d '' file; do
        chmod 755 "$file"
    done < <(find "$STAGE_DIR/scripts" -maxdepth 1 -type f -name '*.sh' -print0)
fi

# ======================================================
# BACKUP AND REPLACE
# ======================================================

echo "[5/6] Installing LUNEX..."

if [[ -d "$APP_DIR" ]]; then
    BACKUP_DIR="$DATA_DIR/app-backup-$(date +%Y%m%d-%H%M%S)-$$"

    mv "$APP_DIR" "$BACKUP_DIR" \
        || error "Gagal membuat backup aplikasi lama."
fi

if ! mv "$STAGE_DIR" "$APP_DIR"; then
    if [[ -n "$BACKUP_DIR" && -d "$BACKUP_DIR" ]]; then
        mv "$BACKUP_DIR" "$APP_DIR" || true
    fi

    error "Instalasi gagal. Backup lama dipertahankan."
fi

STAGE_DIR=""

# Preserve existing configuration.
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
    echo "Run the LUNEX installer again."
    exit 1
fi

exec "$APP" "$@"
EOF

    chmod 755 "$temporary"
    mv -f "$temporary" "$target"
}

create_launcher "lunex"
create_launcher "lx"

# ======================================================
# COMPLETE
# ======================================================

echo
echo "======================================"
echo " LUNEX TERMINAL INSTALLED SUCCESSFULLY"
echo "======================================"
echo
echo "Version : $VERSION"
echo "Location: $APP_DIR"
echo
echo "Commands:"
echo "  lunex"
echo "  lx"
echo
echo "Examples:"
echo "  lx"
echo "  lx info"
echo "  lx m"
echo "  lx help"
echo

if [[ -n "$BACKUP_DIR" ]]; then
    echo "Previous installation backup:"
    echo "$BACKUP_DIR"
    echo
fi

echo "Installation completed."
