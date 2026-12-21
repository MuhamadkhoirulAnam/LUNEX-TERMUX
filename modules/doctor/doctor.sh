#!/data/data/com.termux/files/usr/bin/bash

doctor_run() {
    ui_title "LUNEX DOCTOR"

    local errors=0

    echo "[1] Checking Termux environment..."

    if [[ -n "$PREFIX" && -d "$PREFIX" ]]; then
        ui_success "Termux PREFIX detected"
    else
        ui_error "Termux PREFIX missing"
        ((errors+=1))
    fi

    echo
    echo "[2] Checking essential commands..."

    for command_name in bash pkg curl tar; do
        if command -v "$command_name" >/dev/null 2>&1; then
            ui_success "$command_name available"
        else
            ui_error "$command_name missing"
            ((errors+=1))
        fi
    done

    echo
    echo "[3] Checking LUNEX directories..."

    for directory in "$LUNEX_ROOT" "$LUNEX_CONFIG" "$LUNEX_DATA"; do
        if [[ -d "$directory" && -r "$directory" ]]; then
            ui_success "$directory"
        else
            ui_error "Directory unavailable: $directory"
            ((errors+=1))
        fi
    done

    echo
    echo "[4] Checking modules..."

    for module in dashboard system developer packages network doctor setup; do
        if [[ -f "$LUNEX_ROOT/modules/$module/$module.sh" ]]; then
            ui_success "$module module"
        else
            ui_error "$module module missing"
            ((errors+=1))
        fi
    done

    echo
    ui_line

    if (( errors == 0 )); then
        ui_success "All checks passed."
    else
        ui_warning "$errors issue(s) detected."
    fi
}
