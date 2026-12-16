#!/data/data/com.termux/files/usr/bin/bash

packages_menu() {
    while true; do
        ui_title "PACKAGE CENTER"

        echo "[1] Update package lists"
        echo "[2] Upgrade installed packages"
        echo "[3] Search package"
        echo "[4] Install package"
        echo "[5] Remove package"
        echo "[6] Show installed packages"
        echo "[0] Back"
        echo

        read -r -p "packages@lunex:~$ " choice

        case "$choice" in
            1)
                pkg update
                ;;
            2)
                ui_warning "Package upgrades may change existing tools."
                if confirm_action "Continue upgrade?"; then
                    pkg upgrade
                fi
                ;;
            3)
                read -r -p "Package name: " name
                [[ -n "$name" ]] && pkg search "$name"
                ;;
            4)
                read -r -p "Package name: " name
                [[ -n "$name" ]] && safe_pkg_install "$name"
                ;;
            5)
                read -r -p "Package name: " name
                if [[ -n "$name" ]] && confirm_action "Remove $name?"; then
                    pkg uninstall "$name"
                fi
                ;;
            6)
                dpkg-query -W -f='${binary:Package}\n' 2>/dev/null
                ;;
            0)
                return
                ;;
            *)
                ui_error "Invalid selection"
                ;;
        esac

        ui_pause
    done
}
