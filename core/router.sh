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

    local C_RESET C_BOLD C_CYAN C_BLUE C_GREEN C_YELLOW C_DIM C_MAGENTA

    C_RESET='\033[0m'
    C_BOLD='\033[1m'
    C_CYAN='\033[38;5;51m'
    C_BLUE='\033[38;5;75m'
    C_GREEN='\033[38;5;82m'
    C_YELLOW='\033[38;5;221m'
    C_DIM='\033[38;5;245m'
    C_MAGENTA='\033[38;5;177m'

    if [[ ! -t 1 || -n "${NO_COLOR:-}" ]]; then
        C_RESET=''
        C_BOLD=''
        C_CYAN=''
        C_BLUE=''
        C_GREEN=''
        C_YELLOW=''
        C_DIM=''
        C_MAGENTA=''
    fi

    if declare -F ui_banner >/dev/null 2>&1; then
        ui_banner
    fi

    if declare -F ui_title >/dev/null 2>&1; then
        ui_title "COMMAND REFERENCE"
    else
        printf '\n  %bLUNEX COMMAND REFERENCE%b\n' "$C_BOLD" "$C_RESET"
    fi

    printf '\n'
    printf '  %bMAIN COMMANDS%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx' "$C_RESET" 'Open dashboard'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx dashboard' "$C_RESET" 'Open dashboard'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx help' "$C_RESET" 'Show command reference'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx version' "$C_RESET" 'Show LUNEX version'

    printf '\n  %bSYSTEM%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx setup' "$C_RESET" 'Install and verify LUNEX dependencies'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx info' "$C_RESET" 'Device information'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx monitor' "$C_RESET" 'System monitor'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx doctor' "$C_RESET" 'System diagnostics'

    printf '\n  %bDEVELOPMENT%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx dev' "$C_RESET" 'Developer Center'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx packages' "$C_RESET" 'Package Center'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx network' "$C_RESET" 'Network Center'

    printf '\n  %bHOSTING CENTER%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting' "$C_RESET" 'Open Hosting Center'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting help' "$C_RESET" 'Hosting command reference'

    printf '\n  %bSERVER MANAGEMENT%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b\n' "$C_GREEN" 'lx hosting start python PORT DIRECTORY' "$C_RESET"
    printf '  %b%-38s%b\n' "$C_GREEN" 'lx hosting start php PORT DIRECTORY' "$C_RESET"
    printf '  %b%-38s%b\n' "$C_GREEN" 'lx hosting start node PORT DIRECTORY ENTRY' "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting stop ID' "$C_RESET" 'Stop server'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting restart ID' "$C_RESET" 'Restart server'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting list' "$C_RESET" 'List all servers'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting logs ID' "$C_RESET" 'View server logs'

    printf '\n  %bHOSTING PANEL%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting panel' "$C_RESET" 'Start and open web panel'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting panel start' "$C_RESET" 'Start web panel'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting panel stop' "$C_RESET" 'Stop web panel'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting panel restart' "$C_RESET" 'Restart web panel'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting panel logs' "$C_RESET" 'View panel logs'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting panel open' "$C_RESET" 'Open panel in browser'

    printf '\n  %bLOCAL AI%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai install' "$C_RESET" 'Install Local AI and starter model'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai status' "$C_RESET" 'Check Local AI status'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai start' "$C_RESET" 'Start Local AI'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai stop' "$C_RESET" 'Stop Local AI'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai model' "$C_RESET" 'View installed model'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai logs' "$C_RESET" 'View Local AI logs'
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx hosting ai uninstall' "$C_RESET" 'Remove Local AI runtime'

    printf '\n  %bEXAMPLES%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting start python 8080 <directory>' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting start php 8000 <directory>' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting start node 3000 <directory> <entry-file>' "$C_RESET"
    printf '\n'
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting list' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting logs <server-id>' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting stop <server-id>' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting restart <server-id>' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting panel' "$C_RESET"

    printf '\n  %bUPDATE%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%-38s%b %s\n' "$C_GREEN" 'lx update' "$C_RESET" 'Update LUNEX Terminal'

    printf '\n  %bCOMMAND RULES%b\n' "$C_CYAN" "$C_RESET"
    printf '  %bMain command:%b\n' "$C_BOLD" "$C_RESET"
    printf '  %b lunex%b %b=%b %b lx%b\n' "$C_MAGENTA" "$C_RESET" "$C_DIM" "$C_RESET" "$C_GREEN" "$C_RESET"
    printf '\n'
    printf '  %bOnly the main command has a short alias.%b\n' "$C_DIM" "$C_RESET"
    printf '  %bAll subcommands use their full names.%b\n' "$C_DIM" "$C_RESET"

    printf '\n  %bQUICK EXAMPLES%b\n' "$C_CYAN" "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx hosting panel' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx monitor' "$C_RESET"
    printf '  %b%s%b\n' "$C_YELLOW" 'lx update' "$C_RESET"

    printf '\n  %bLUNEX TERMINAL%b %b| Command Reference%b\n' "$C_BOLD" "$C_RESET" "$C_DIM" "$C_RESET"
    printf '\n'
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

        setup)
            lunex_run_module setup setup_run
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
            local local_commands="$HOME/.config/lunex/commands.sh"

            if [[ -f "$local_commands" ]]; then
                source "$local_commands"

                if declare -F lunex_local_command >/dev/null 2>&1; then
                    lunex_local_command "$command" "$@"
                    local local_status=$?

                    if [[ $local_status -ne 127 ]]; then
                        return "$local_status"
                    fi
                fi
            fi

            ui_error "Unknown command: $command"
            echo "Gunakan: lx help"
            return 1
            ;;
    esac
}
