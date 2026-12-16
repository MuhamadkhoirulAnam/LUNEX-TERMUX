#!/data/data/com.termux/files/usr/bin/bash

lunex_help() {
    ui_title "LUNEX COMMAND REFERENCE"

    cat <<'EOF'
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
EOF
}

lunex_version() {
    echo "$LUNEX_NAME v$LUNEX_VERSION"
}

lunex_dispatch() {
    case "${1:-dashboard}" in
        dashboard|menu)
            open_module dashboard && dashboard_menu
            ;;
        info|system)
            open_module system && system_info
            ;;
        monitor)
            open_module system && system_monitor
            ;;
        dev|developer)
            open_module developer && developer_menu
            ;;
        packages|pkg)
            open_module packages && packages_menu
            ;;
        network|net)
            open_module network && network_menu
            ;;
        doctor|repair)
            open_module doctor && doctor_run
            ;;
        update)
            "$LUNEX_ROOT/scripts/update.sh"
            ;;
        version|-v|--version)
            lunex_version
            ;;
        help|-h|--help)
            lunex_help
            ;;
        *)
            ui_error "Unknown command: $1"
            lunex_help
            return 1
            ;;
    esac
}
