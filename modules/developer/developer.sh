#!/data/data/com.termux/files/usr/bin/bash

developer_menu() {
    while true; do
        ui_title "DEVELOPER CENTER"

        echo "[1] Install Node.js"
        echo "[2] Install Python"
        echo "[3] Install PHP"
        echo "[4] Install Git"
        echo "[5] Install Clang"
        echo "[6] Install OpenJDK"
        echo "[7] Install Go"
        echo "[0] Back"
        echo

        read -r -p "developer@lunex:~$ " choice

        case "$choice" in
            1) safe_pkg_install nodejs ;;
            2) safe_pkg_install python ;;
            3) safe_pkg_install php ;;
            4) safe_pkg_install git ;;
            5) safe_pkg_install clang ;;
            6) safe_pkg_install openjdk-21 ;;
            7) safe_pkg_install golang ;;
            0) return ;;
            *) ui_error "Invalid selection" ;;
        esac

        ui_pause
    done
}
