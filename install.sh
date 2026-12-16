#!/data/data/com.termux/files/usr/bin/bash

set -Eeuo pipefail

REPO="MuhamadkhoirulAnam/LUNEX-TERMUX"
BRANCH="main"

APP_DIR="$HOME/.local/share/lunex/app"
CONFIG_DIR="$HOME/.config/lunex"
DATA_DIR="$HOME/.local/share/lunex"
BIN_DIR="$PREFIX/bin"

ARCHIVE_URL="https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "======================================"
echo "       LUNEX TERMINAL INSTALLER"
echo "======================================"

if [[ -z "${PREFIX:-}" || ! -d "$PREFIX" ]]; then
    echo "This installer requires Termux."
    exit 1
fi

echo "[1/5] Checking dependencies..."

pkg install curl tar -y

echo "[2/5] Downloading LUNEX source..."

curl -fL --retry 3 "$ARCHIVE_URL" \
    -o "$TMP/lunex.tar.gz"

echo "[3/5] Extracting source..."

tar -xzf "$TMP/lunex.tar.gz" -C "$TMP"

SOURCE_DIR="$TMP/LUNEX-TERMUX-$BRANCH"

if [[ ! -f "$SOURCE_DIR/bin/lunex" ]]; then
    echo "Invalid LUNEX source archive."
    exit 1
fi

echo "[4/5] Installing files..."

mkdir -p "$APP_DIR" "$CONFIG_DIR" "$DATA_DIR"

rm -rf "$APP_DIR"
mkdir -p "$APP_DIR"

cp -a "$SOURCE_DIR/." "$APP_DIR/"

chmod +x "$APP_DIR/bin/lunex"
chmod +x "$APP_DIR/scripts/"*.sh

if [[ ! -f "$CONFIG_DIR/default.conf" ]]; then
    cp "$APP_DIR/config/default.conf" "$CONFIG_DIR/default.conf"
fi

echo "[5/5] Registering command..."

mkdir -p "$BIN_DIR"

cat > "$BIN_DIR/lunex" <<'EOF'
#!/data/data/com.termux/files/usr/bin/bash

exec "$HOME/.local/share/lunex/app/bin/lunex" "$@"
EOF

chmod 755 "$BIN_DIR/lunex"

echo
echo "======================================"
echo " LUNEX TERMINAL INSTALLED SUCCESSFULLY"
echo "======================================"
echo
echo "Version : 1.0.0"
echo "Command : lunex"
echo
echo "Run: lunex"
