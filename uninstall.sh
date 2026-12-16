#!/data/data/com.termux/files/usr/bin/bash

set -e

echo "Menghapus LUNEX Terminal..."

rm -f "$PREFIX/bin/lunex"
rm -rf "$HOME/.config/lunex"
rm -rf "$HOME/.local/share/lunex"

if [ -f "$HOME/.bashrc" ]; then
    sed -i '/# LUNEX TERMINAL CONFIG/,+1d' "$HOME/.bashrc"
fi

echo "LUNEX Terminal berhasil dihapus."
echo "Package dan file pribadi tetap aman."
