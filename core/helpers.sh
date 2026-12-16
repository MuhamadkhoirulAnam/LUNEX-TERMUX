#!/data/data/com.termux/files/usr/bin/bash

command_exists() {
    command -v "$1" >/dev/null 2>&1
}

require_command() {
    if ! command_exists "$1"; then
        ui_error "Command tidak ditemukan: $1"
        return 1
    fi
}

confirm_action() {
    local answer
    read -r -p "$1 [y/N]: " answer
    [[ "$answer" =~ ^[Yy]$ ]]
}

open_module() {
    local module="$1"

    if [[ -f "$LUNEX_ROOT/modules/$module/$module.sh" ]]; then
        source "$LUNEX_ROOT/modules/$module/$module.sh"
        return 0
    fi

    ui_error "Module tidak ditemukan: $module"
    return 1
}

safe_pkg_install() {
    local package="$1"

    if [[ -z "$package" || "$package" == -* ]]; then
        ui_error "Nama package tidak valid."
        return 1
    fi

    pkg install "$package"
}
