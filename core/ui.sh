#!/data/data/com.termux/files/usr/bin/bash

if [[ -t 1 ]]; then
    RESET='\033[0m'
    BOLD='\033[1m'
    DIM='\033[2m'
    CYAN='\033[38;5;45m'
    GREEN='\033[38;5;82m'
    WHITE='\033[97m'
    GRAY='\033[38;5;245m'
    RED='\033[38;5;203m'
    YELLOW='\033[38;5;220m'
else
    RESET='' BOLD='' DIM=''
    CYAN='' GREEN='' WHITE=''
    GRAY='' RED='' YELLOW=''
fi

ui_line() {
    printf '%b\n' "${GRAY}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
}

ui_title() {
    printf '\n%b\n' "${BOLD}${CYAN}$1${RESET}"
    ui_line
}

ui_success() {
    printf '%b\n' "${GREEN}[SUCCESS]${RESET} $1"
}

ui_error() {
    printf '%b\n' "${RED}[ERROR]${RESET} $1"
}

ui_warning() {
    printf '%b\n' "${YELLOW}[WARNING]${RESET} $1"
}

ui_info() {
    printf '%b\n' "${CYAN}[INFO]${RESET} $1"
}

ui_pause() {
    printf '\n'
    read -r -p "Press Enter to continue..."
}

ui_banner() {
    clear 2>/dev/null || true

    printf '%b\n' "${CYAN}"
    cat "$LUNEX_ROOT/assets/banner.txt" 2>/dev/null || {
        echo "LUNEX TERMINAL"
    }
    printf '%b\n' "${RESET}"

    printf '%b\n' "${GRAY}ULTIMATE ANDROID DEVELOPER ENVIRONMENT${RESET}"
    printf '%b\n\n' "${GRAY}Version ${LUNEX_VERSION} | ${LUNEX_THEME} theme${RESET}"
}
