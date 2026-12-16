#!/data/data/com.termux/files/usr/bin/bash

network_menu() {
    while true; do
        ui_title "NETWORK CENTER"

        echo "[1] Ping test"
        echo "[2] DNS lookup"
        echo "[3] HTTP headers"
        echo "[4] Public IP"
        echo "[0] Back"
        echo

        read -r -p "network@lunex:~$ " choice

        case "$choice" in
            1)
                read -r -p "Host: " host
                if [[ "$host" =~ ^[a-zA-Z0-9.-]+$ ]]; then
                    ping -c 4 "$host"
                else
                    ui_error "Invalid hostname"
                fi
                ;;
            2)
                read -r -p "Domain: " domain
                if [[ "$domain" =~ ^[a-zA-Z0-9.-]+$ ]]; then
                    if command -v nslookup >/dev/null 2>&1; then
                        nslookup "$domain"
                    else
                        ui_warning "Install dnsutils first."
                    fi
                else
                    ui_error "Invalid domain"
                fi
                ;;
            3)
                read -r -p "HTTPS URL: " url
                if [[ "$url" =~ ^https://[a-zA-Z0-9.-]+(/.*)?$ ]]; then
                    curl -I --max-time 15 "$url"
                else
                    ui_error "Only HTTPS URLs are allowed."
                fi
                ;;
            4)
                curl -fsSL --max-time 10 https://api.ipify.org
                echo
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
