#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - AUTOMATIC ENVIRONMENT SETUP
# ==========================================================

setup_run() {
    ui_title "LUNEX ENVIRONMENT SETUP"

    local errors=0
    local installed=0
    local skipped=0

    if [[ -z "${PREFIX:-}" || ! -d "$PREFIX" ]]; then
        ui_error "This setup only supports Termux."
        return 1
    fi

    if ! command -v pkg >/dev/null 2>&1; then
        ui_error "Termux package manager is unavailable."
        return 1
    fi

    echo
    echo "Checking and installing required packages..."
    echo

    setup_package() {
        local package="$1"
        local executable="$2"

        if command -v "$executable" >/dev/null 2>&1; then
            ui_success "$package already installed"
            ((skipped+=1))
            return 0
        fi

        echo
        ui_warning "Installing $package..."

        if pkg install -y "$package"; then
            if command -v "$executable" >/dev/null 2>&1; then
                ui_success "$package installed successfully"
                ((installed+=1))
            else
                ui_error "$package installation could not be verified"
                ((errors+=1))
            fi
        else
            ui_error "Failed to install $package"
            ((errors+=1))
        fi
    }

    # Core utilities
    setup_package curl curl
    setup_package tar tar

    # Hosting runtimes
    setup_package nodejs node
    setup_package python python
    setup_package php php

    echo
    ui_line
    ui_title "SETUP REPORT"

    printf '  Installed : %s\n' "$installed"
    printf '  Already OK: %s\n' "$skipped"
    printf '  Failed    : %s\n' "$errors"

    echo

    if (( errors == 0 )); then
        ui_success "LUNEX environment is ready."
        echo
        echo "Available features:"
        echo "  - LUNEX Terminal"
        echo "  - Hosting Panel"
        echo "  - Node.js runtime"
        echo "  - Python runtime"
        echo "  - PHP runtime"
        echo
        return 0
    fi

    ui_warning "Setup completed with $errors issue(s)."
    echo "Run lx setup again after resolving network or package errors."
    return 1
}
