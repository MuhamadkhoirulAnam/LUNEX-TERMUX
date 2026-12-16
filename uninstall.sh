#!/data/data/com.termux/files/usr/bin/bash

set -e

echo "LUNEX Terminal Uninstaller"
echo

read -r -p "Remove LUNEX Terminal? [y/N]: " answer

if [[ ! "$answer" =~ ^[Yy]$ ]]; then
    echo "Cancelled."
    exit 0
fi

rm -f "$PREFIX/bin/lunex"
rm -rf "$HOME/.local/share/lunex/app"

echo
echo "LUNEX application removed."
echo "Your configuration and personal data were preserved."
