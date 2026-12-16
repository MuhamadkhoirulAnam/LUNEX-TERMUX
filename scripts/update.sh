#!/data/data/com.termux/files/usr/bin/bash

set -e

REPO="MuhamadkhoirulAnam/LUNEX-TERMUX"
BRANCH="main"
URL="https://raw.githubusercontent.com/$REPO/$BRANCH/install.sh"

echo "LUNEX Terminal Update Center"
echo "Checking GitHub source..."

if ! command -v curl >/dev/null 2>&1; then
    echo "curl is required."
    exit 1
fi

curl -fsSL "$URL" -o "$TMPDIR/lunex-installer.sh"

bash "$TMPDIR/lunex-installer.sh"
