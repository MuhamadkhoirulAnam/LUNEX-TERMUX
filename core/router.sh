#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - COMMAND ROUTER
# Hybrid TUI + CLI
# ==========================================================

# ----------------------------------------------------------
# HELP
# ----------------------------------------------------------

lunex_help() {
    ui_title "LUNEX COMMAND REFERENCE"

    cat <<'EOF'
  LUNEX TERMINAL

  lx                         Open dashboard
  lx dashboard               Dashboard
  lx info                    Device information
  lx monitor                 System monitor
  lx dev                     Developer center
  lx packages                Package center
  lx network                 Network center
  lx doctor                  System diagnostics
  lx update                  Update LUNEX
  lx version                 Version information
  lx help                    Command reference

  HOSTING CENTER

  lx hosting                 Open Hosting Center
  lx hosting start           Start server
  lx hosting stop ID         Stop server
  lx hosting restart ID      Restart server
  lx hosting list            List servers
  lx hosting logs ID         View server logs

  SERVER TYPES

  lx hosting start python PORT DIRECTORY
  lx hosting start php PORT DIRECTORY
  lx hosting start node PORT DIRECTORY

  EXAMPLES

  lx hosting start python 8080 .
  lx hosting start php 8000 .
  lx hosting start node 3000 .

  NOTE

  Only the main command has a short alias:
  lunex = lx

  All subcommands use their full names.
EOF
}

# ----------------------------------------------------------
# VERSION
# ----------------------------------------------------------

lunex_version() {
    echo "$LUNEX_NAME v$LUNEX_VERSION"
}

# ----------------------------------------------------------
# MODULE RUNNER
# ----------------------------------------------------------

lunex_run_module() {
    local module="$1"
    local function="$2"

    if ! open_module "$module"; then
        return 1
    fi

    if ! declare -F "$function" >/dev/null 2>&1; then
        ui_error "Function $function tidak ditemukan."
        return 1
    fi

    "$function"
}

# ----------------------------------------------------------
# HOSTING CENTER
# ----------------------------------------------------------

lunex_hosting() {
    local hosting_file="$LUNEX_ROOT/modules/hosting/hosting.sh"

    if [[ ! -f "$hosting_file" ]]; then
        ui_error "Hosting Center module tidak ditemukan."
        return 1
    fi

    source "$hosting_file"

    if ! declare -F hosting_command >/dev/null 2>&1; then
        ui_error "Hosting command tidak tersedia."
        return 1
    fi

    hosting_command "$@"
}

# ----------------------------------------------------------
# COMMAND DISPATCHER
# ----------------------------------------------------------

lunex_dispatch() {
    local command="${1:-dashboard}"
    shift || true

    case "$command" in

        dashboard|menu)
            lunex_run_module dashboard dashboard_menu
            ;;

        info|system)
            lunex_run_module system system_info
            ;;

        monitor)
            lunex_run_module system system_monitor
            ;;

        dev|developer)
            lunex_run_module developer developer_menu
            ;;

        packages|pkg)
            lunex_run_module packages packages_menu
            ;;

        network|net)
            lunex_run_module network network_menu
            ;;

        doctor|repair)
            lunex_run_module doctor doctor_run
            ;;

        hosting)
            lunex_hosting "$@"
            ;;

        update)
            local update_file="$LUNEX_ROOT/scripts/update.sh"

            if [[ ! -f "$update_file" ]]; then
                ui_error "Update script tidak ditemukan."
                return 1
            fi

            bash "$update_file"
            ;;

        version|--version)
            lunex_version
            ;;

        help|--help)
            lunex_help
            ;;

        *)
            ui_error "Unknown command: $command"
            echo "Gunakan: lx help"
            return 1
            ;;
    esac
}
