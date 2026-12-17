#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - COMMAND ROUTER
# Hybrid TUI + CLI
# ==========================================================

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

  FONT MANAGER

  lunex font            Open Font Manager
  lunex font list       List available fonts
  lunex font set NAME   Install a font
  lunex font restore    Restore font backup
  lunex font reset      Reset custom font

  SHORT COMMANDS

  lx                    Open dashboard
  lx h                  Hosting Center (planned)
  lx s                  Server Manager (planned)
  lx db                 Database Manager (planned)
  lx web                Website Hosting (planned)
  lx bot                Bot Manager (planned)
  lx t                  Tunnel Manager (planned)
  lx m                  System monitor
  lx b                  Backup (planned)
  lx up                 Update LUNEX
  lx fix                System diagnostics
  lx font               Font Manager

  FONT NAMES

  jetbrains             JetBrains Mono
  fira                  Fira Code
  cascadia              Cascadia Code
  ubuntu                Ubuntu Mono

EOF
}

# ----------------------------------------------------------
# VERSION
# ----------------------------------------------------------

lunex_version() {
    echo "$LUNEX_NAME v$LUNEX_VERSION"
}

# ----------------------------------------------------------
# FONT MANAGER
# ----------------------------------------------------------

lunex_font() {
    local font_file="$LUNEX_ROOT/modules/font/font.sh"

    if [ ! -f "$font_file" ]; then
        ui_error "Font Manager module not found."
        return 1
    fi

    source "$font_file"
    font_command "${@:1}"
}

# ----------------------------------------------------------
# COMMAND DISPATCHER
# ----------------------------------------------------------

lunex_dispatch() {
    local command="${1:-dashboard}"

    case "$command" in

        # DASHBOARD
        dashboard|menu)
            open_module dashboard && dashboard_menu
            ;;

        # SYSTEM
        info|system)
            open_module system && system_info
            ;;

        monitor|m)
            open_module system && system_monitor
            ;;

        # DEVELOPER
        dev|developer)
            open_module developer && developer_menu
            ;;

        # PACKAGES
        packages|pkg)
            open_module packages && packages_menu
            ;;

        # NETWORK
        network|net)
            open_module network && network_menu
            ;;

        # DIAGNOSTICS
        doctor|repair|fix)
            open_module doctor && doctor_run
            ;;

        # FONT MANAGER
        font)
            shift
            lunex_font "$@"
            ;;

        # UPDATE
        update|up)
            "$LUNEX_ROOT/scripts/update.sh"
            ;;

        # VERSION
        version|-v|--version)
            lunex_version
            ;;

        # HELP
        help|-h|--help)
            lunex_help
            ;;

        # SHORT ALIASES
        h)
            ui_error "Hosting Center belum diimplementasikan."
            ;;

        s)
            ui_error "Server Manager belum diimplementasikan."
            ;;

        db)
            ui_error "Database Manager belum diimplementasikan."
            ;;

        web)
            ui_error "Website Hosting belum diimplementasikan."
            ;;

        bot)
            ui_error "Bot Manager belum diimplementasikan."
            ;;

        t)
            ui_error "Tunnel Manager belum diimplementasikan."
            ;;

        b)
            ui_error "Backup Manager belum diimplementasikan."
            ;;

        # UNKNOWN COMMAND
        *)
            ui_error "Unknown command: $command"
            lunex_help
            return 1
            ;;
    esac
}
