#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - COMMAND ROUTER
# Hybrid TUI + CLI
# ==========================================================

# ----------------------------------------------------------
# HELP
# ----------------------------------------------------------

lunex_help() {
    clear 2>/dev/null

    if declare -F ui_banner >/dev/null 2>&1; then
        ui_banner
    fi

    if declare -F ui_title >/dev/null 2>&1; then
        ui_title "LUNEX COMMAND REFERENCE"
    else
        echo "=========================================="
        echo "       LUNEX COMMAND REFERENCE"
        echo "=========================================="
    fi

    cat <<'EOF'

  MAIN COMMANDS

  lx                         Open dashboard
  lx dashboard               Open dashboard
  lx help                    Show command reference
  lx version                 Show LUNEX version

  SYSTEM

  lx info                    Device information
  lx monitor                 System monitor
  lx doctor                  System diagnostics

  DEVELOPMENT

  lx dev                     Developer Center
  lx packages                Package Center
  lx network                 Network Center

  HOSTING CENTER

  lx hosting                 Open Hosting Center
  lx hosting help            Hosting command reference

  SERVER MANAGEMENT

  lx hosting start python PORT DIRECTORY
  lx hosting start php PORT DIRECTORY
  lx hosting start node PORT DIRECTORY ENTRY

  lx hosting stop ID         Stop server
  lx hosting restart ID      Restart server
  lx hosting list            List all servers
  lx hosting logs ID         View server logs

  HOSTING PANEL

  lx hosting panel           Start and open web panel
  lx hosting panel start     Start web panel
  lx hosting panel stop      Stop web panel
  lx hosting panel restart   Restart web panel
  lx hosting panel logs      View panel logs
  lx hosting panel open      Open panel in browser

  EXAMPLES

  lx hosting start python 8080 <directory>
  lx hosting start php 8000 <directory>
  lx hosting start node 3000 <directory> <entry-file>

  lx hosting list
  lx hosting logs <server-id>
  lx hosting stop <server-id>
  lx hosting restart <server-id>

  lx hosting panel
  lx hosting panel

  UPDATE

  lx update                  Update LUNEX Terminal

  COMMAND RULES

  Main command:
  lunex = lx

  Only the main command has a short alias.
  All subcommands use their full names.

  EXAMPLE:

  lx hosting
  lx hosting panel
  lx monitor
  lx update

EOF
}

# ----------------------------------------------------------
# VERSION
# ----------------------------------------------------------

lunex_version() {
    echo "${LUNEX_NAME:-LUNEX TERMINAL} v${LUNEX_VERSION:-Unknown}"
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

    if ! source "$hosting_file"; then
        ui_error "Gagal memuat Hosting Center."
        return 1
    fi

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

        dashboard)
            lunex_run_module dashboard dashboard_menu
            ;;

        info)
            lunex_run_module system system_info
            ;;

        monitor)
            lunex_run_module system system_monitor
            ;;

        dev)
            lunex_run_module developer developer_menu
            ;;

        packages)
            lunex_run_module packages packages_menu
            ;;

        network)
            lunex_run_module network network_menu
            ;;

        doctor)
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

        version)
            lunex_version
            ;;

        help)
            lunex_help
            ;;

        *)
            ui_error "Unknown command: $command"
            echo "Gunakan: lx help"
            return 1
            ;;
    esac
}
