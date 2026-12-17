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
  LUNEX MAIN COMMANDS

  lunex                 Open dashboard
  lunex dashboard       Dashboard
  lunex info            Device information
  lunex monitor         System monitor
  lunex dev             Developer center
  lunex packages        Package center
  lunex network         Network center
  lunex doctor          System diagnostics
  lunex update          Update LUNEX
  lunex version         Version information
  lunex help            Command reference

  LOCAL HOSTING

  lx h                  Hosting Center
  lx h start            Start a local server
  lx h stop             Stop a local server
  lx h restart          Restart a local server
  lx h list             List running servers
  lx h logs             View server logs

  HOSTING SHORTCUTS

  lx s                  Server Manager
  lx web                Website Hosting
  lx bot                Bot Manager
  lx db                 Database Manager
  lx t                  Tunnel Manager
  lx b                  Backup Manager

  OTHER SHORT COMMANDS

  lx i                  System Information
  lx m                  System Monitor
  lx d                  Developer Center
  lx p                  Package Center
  lx n                  Network Center
  lx fix                System Diagnostics
  lx up                 Update LUNEX

EOF
}

# ----------------------------------------------------------
# VERSION
# ----------------------------------------------------------

lunex_version() {
    echo "${LUNEX_NAME:-LUNEX Terminal} v${LUNEX_VERSION:-1.0.0}"
}

# ----------------------------------------------------------
# HOSTING CENTER
# ----------------------------------------------------------

lunex_hosting() {
    local hosting_file="$LUNEX_ROOT/modules/hosting/hosting.sh"

    if [[ ! -f "$hosting_file" ]]; then
        ui_error "Hosting Center module not found."
        return 1
    fi

    source "$hosting_file" || {
        ui_error "Failed to load Hosting Center."
        return 1
    }

    if ! declare -F hosting_command >/dev/null 2>&1; then
        ui_error "Function hosting_command is not implemented."
        return 1
    fi

    hosting_command "$@"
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
        ui_error "Module function not found: $function"
        return 1
    fi

    "$function"
}

# ----------------------------------------------------------
# COMMAND DISPATCHER
# ----------------------------------------------------------

lunex_dispatch() {
    local command="${1:-dashboard}"

    if [[ $# -gt 0 ]]; then
        shift
    fi

    case "$command" in

        # DASHBOARD
        dashboard|menu)
            lunex_run_module dashboard dashboard_menu
            ;;

        # SYSTEM
        info|system|i)
            lunex_run_module system system_info
            ;;

        monitor|m)
            lunex_run_module system system_monitor
            ;;

        # DEVELOPER
        dev|developer|d)
            lunex_run_module developer developer_menu
            ;;

        # PACKAGES
        packages|pkg|p)
            lunex_run_module packages packages_menu
            ;;

        # NETWORK
        network|net|n)
            lunex_run_module network network_menu
            ;;

        # DIAGNOSTICS
        doctor|repair|fix)
            lunex_run_module doctor doctor_run
            ;;

        # LOCAL HOSTING
        h|hosting)
            lunex_hosting "$@"
            ;;

        # HOSTING SHORTCUTS
        s|server)
            lunex_hosting server "$@"
            ;;

        web|website)
            lunex_hosting website "$@"
            ;;

        bot)
            lunex_hosting bot "$@"
            ;;

        db|database)
            lunex_hosting database "$@"
            ;;

        t|tunnel)
            lunex_hosting tunnel "$@"
            ;;

        b|backup)
            lunex_hosting backup "$@"
            ;;

        # UPDATE
        update|up)
            local update_file="$LUNEX_ROOT/scripts/update.sh"

            if [[ ! -f "$update_file" ]]; then
                ui_error "Update script not found."
                return 1
            fi

            bash "$update_file"
            ;;

        # VERSION
        version|-v|--version)
            lunex_version
            ;;

        # HELP
        help|-h|--help)
            lunex_help
            ;;

        # UNKNOWN COMMAND
        *)
            ui_error "Unknown command: $command"
            lunex_help
            return 1
            ;;
    esac
}
