#!/data/data/com.termux/files/usr/bin/bash

dashboard_menu() {
    while true; do
        ui_banner

        echo -e "${WHITE} DEVICE OVERVIEW ${RESET}"
        echo -e "${GRAY}$(getprop ro.product.model 2>/dev/null || uname -n)${RESET}"
        echo

        echo -e "${CYAN}  [01]${RESET} System Information"
        echo -e "${CYAN}  [02]${RESET} System Monitor"
        echo -e "${CYAN}  [03]${RESET} Developer Center"
        echo -e "${CYAN}  [04]${RESET} Package Center"
        echo -e "${CYAN}  [05]${RESET} Network Center"
        echo -e "${CYAN}  [06]${RESET} LUNEX Doctor"
        echo -e "${CYAN}  [07]${RESET} Update Center"
        echo
        echo -e "${GRAY}  [08]${RESET} Help"
        echo -e "${RED}  [00]${RESET} Exit"
        echo

        read -r -p "lunex@android:~$ " choice

        case "$choice" in
            1|01) lunex_dispatch info; ui_pause ;;
            2|02) lunex_dispatch monitor; ui_pause ;;
            3|03) lunex_dispatch dev; ui_pause ;;
            4|04) lunex_dispatch packages; ui_pause ;;
            5|05) lunex_dispatch network; ui_pause ;;
            6|06) lunex_dispatch doctor; ui_pause ;;
            7|07) lunex_dispatch update; ui_pause ;;
            8|08) lunex_help; ui_pause ;;
            0|00) clear; return 0 ;;
            *) ui_error "Pilihan tidak tersedia"; sleep 1 ;;
        esac
    done
}
