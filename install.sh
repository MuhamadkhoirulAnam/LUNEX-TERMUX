
#!/data/data/com.termux/files/usr/bin/bash

set -e

REPO="https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main"
LUNEX_HOME="$HOME/.local/share/lunex"
CONFIG_DIR="$HOME/.config/lunex"

echo "Installing LUNEX Terminal..."

pkg update -y
pkg install curl -y

mkdir -p "$LUNEX_HOME/bin" "$CONFIG_DIR"

curl -fsSL "$REPO/bin/lunex" \
  -o "$LUNEX_HOME/bin/lunex"

curl -fsSL "$REPO/config/lunex.bash" \
  -o "$CONFIG_DIR/lunex.bash"

curl -fsSL "$REPO/assets/banner.txt" \
  -o "$CONFIG_DIR/banner.txt"

chmod +x "$LUNEX_HOME/bin/lunex"

mkdir -p "$PREFIX/bin"

cat > "$PREFIX/bin/lunex" <<'EOF'
#!/data/data/com.termux/files/usr/bin/bash
exec "$HOME/.local/share/lunex/bin/lunex" "$@"
EOF

chmod +x "$PREFIX/bin/lunex"

BASHRC="$HOME/.bashrc"

if ! grep -Fq '# LUNEX TERMINAL CONFIG' "$BASHRC" 2>/dev/null; then
cat >> "$BASHRC" <<'EOF'

# LUNEX TERMINAL CONFIG
[ -f "$HOME/.config/lunex/lunex.bash" ] && source "$HOME/.config/lunex/lunex.bash"
EOF
fi

echo "LUNEX Terminal installed successfully!"
echo "Run: lunex"
