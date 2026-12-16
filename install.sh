
#!/data/data/com.termux/files/usr/bin/bash

set -e

REPO="https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX.git"
LUNEX_HOME="$HOME/.local/share/lunex"
REPO_DIR="$LUNEX_HOME/repo"
CONFIG_DIR="$HOME/.config/lunex"

GREEN='\033[0;32m'
CYAN='\033[0;36m'
RESET='\033[0m'

clear

echo -e "${CYAN}"
echo "  ██╗     ██╗   ██╗███╗   ██╗███████╗██╗  ██╗"
echo "  ██║     ██║   ██║████╗  ██║██╔════╝╚██╗██╔╝"
echo "  ██║     ██║   ██║██╔██╗ ██║█████╗   ╚███╔╝"
echo "  ██║     ██║   ██║██║╚██╗██║██╔══╝   ██╔██╗"
echo "  ███████╗╚██████╔╝██║ ╚████║███████╗██╔╝ ██╗"
echo "  ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝"
echo -e "${RESET}"
echo "          LUNEX TERMINAL INSTALLER"
echo

pkg update -y
pkg install -y git curl bash coreutils

mkdir -p "$LUNEX_HOME" "$CONFIG_DIR"

if [ ! -d "$REPO_DIR/.git" ]; then
    git clone "$REPO" "$REPO_DIR"
else
    git -C "$REPO_DIR" pull --ff-only
fi

install -m 755 "$REPO_DIR/bin/lunex" \
    "$PREFIX/bin/lunex"

install -m 644 "$REPO_DIR/config/lunex.bash" \
    "$CONFIG_DIR/lunex.bash"

mkdir -p "$HOME/.termux"

if [ -f "$REPO_DIR/assets/banner.txt" ]; then
    install -m 644 "$REPO_DIR/assets/banner.txt" \
        "$CONFIG_DIR/banner.txt"
fi

BASHRC="$HOME/.bashrc"
MARKER="# LUNEX TERMINAL CONFIG"

touch "$BASHRC"

if ! grep -Fq "$MARKER" "$BASHRC"; then
    cat >> "$BASHRC" <<'EOF'

# LUNEX TERMINAL CONFIG
[ -f "$HOME/.config/lunex/lunex.bash" ] && source "$HOME/.config/lunex/lunex.bash"
EOF
fi

echo
echo -e "${GREEN}LUNEX TERMINAL berhasil dipasang!${RESET}"
echo
echo "Jalankan perintah:"
echo "lunex"
echo
echo "Tutup dan buka kembali Termux."
