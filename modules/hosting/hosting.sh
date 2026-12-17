#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - LOCAL HOSTING CENTER
# Python / PHP / Node.js
# ==========================================================

HOSTING_DIR="$HOME/.local/share/lunex/hosting"
HOSTING_INSTANCES="$HOSTING_DIR/instances"
HOSTING_LOGS="$HOSTING_DIR/logs"

mkdir -p "$HOSTING_INSTANCES" "$HOSTING_LOGS"

# ----------------------------------------------------------
# UTILITIES
# ----------------------------------------------------------

hosting_valid_id() {
    [[ "$1" =~ ^[a-zA-Z0-9_-]+$ ]]
}

hosting_get_pid() {
    local id="$1"
    local file="$HOSTING_INSTANCES/$id.pid"

    [[ -f "$file" ]] || return 1
    cat "$file"
}

hosting_is_running() {
    local id="$1"
    local pid
    local signature
    local process

    pid="$(hosting_get_pid "$id")" || return 1
    signature="$(cat "$HOSTING_INSTANCES/$id.signature" 2>/dev/null)"

    [[ "$pid" =~ ^[0-9]+$ ]] || return 1
    kill -0 "$pid" 2>/dev/null || return 1

    process="$(ps -p "$pid" -o args= 2>/dev/null)"

    [[ -n "$signature" && "$process" == *"$signature"* ]]
}

hosting_cleanup() {
    local id="$1"

    rm -f \
        "$HOSTING_INSTANCES/$id.pid" \
        "$HOSTING_INSTANCES/$id.signature" \
        "$HOSTING_INSTANCES/$id.port" \
        "$HOSTING_INSTANCES/$id.type" \
        "$HOSTING_INSTANCES/$id.directory"
}

hosting_error() {
    ui_error "$1"
    return 1
}

# ----------------------------------------------------------
# START SERVER
# ----------------------------------------------------------

hosting_start() {
    local type="${1:-python}"
    local port="${2:-8000}"
    local directory="${3:-$PWD}"
    local entry="${4:-index.js}"

    if [[ ! "$port" =~ ^[0-9]+$ ]] || (( port < 1 || port > 65535 )); then
        hosting_error "Port harus berada di antara 1-65535."
        return 1
    fi

    if [[ ! -d "$directory" ]]; then
        hosting_error "Direktori tidak ditemukan: $directory"
        return 1
    fi

    directory="$(cd "$directory" 2>/dev/null && pwd -P)" || return 1

    local id="${type}-${port}"
    local log_file="$HOSTING_LOGS/$id.log"
    local pid_file="$HOSTING_INSTANCES/$id.pid"

    if hosting_is_running "$id"; then
        hosting_error "Server $id sudah berjalan."
        return 1
    fi

    hosting_cleanup "$id"

    local -a server_command

    case "$type" in
        python)
            if command -v python >/dev/null 2>&1; then
                server_command=(python -m http.server "$port" --bind 0.0.0.0)
            elif command -v python3 >/dev/null 2>&1; then
                server_command=(python3 -m http.server "$port" --bind 0.0.0.0)
            else
                hosting_error "Python belum terinstall. Jalankan: pkg install python"
                return 1
            fi
            ;;

        php)
            if ! command -v php >/dev/null 2>&1; then
                hosting_error "PHP belum terinstall. Jalankan: pkg install php"
                return 1
            fi

            server_command=(php -S "0.0.0.0:$port" -t "$directory")
            ;;

        node)
            if ! command -v node >/dev/null 2>&1; then
                hosting_error "Node.js belum terinstall. Jalankan: pkg install nodejs"
                return 1
            fi

            if [[ ! -f "$directory/$entry" ]]; then
                hosting_error "File Node.js tidak ditemukan: $directory/$entry"
                return 1
            fi

            server_command=(node "$entry")
            ;;

        *)
            hosting_error "Tipe server tidak dikenal: $type"
            return 1
            ;;
    esac

    if command -v python >/dev/null 2>&1; then
        :
    fi

    local signature="${server_command[0]}"

    if [[ "$type" == "python" ]]; then
        signature="http.server"
    elif [[ "$type" == "php" ]]; then
        signature="php -S"
    else
        signature="$entry"
    fi

    (
        cd "$directory" || exit 1
        nohup "${server_command[@]}" >> "$log_file" 2>&1 </dev/null &
        echo "$!" > "$pid_file"
    )

    local pid
    pid="$(cat "$pid_file" 2>/dev/null)"

    if [[ ! "$pid" =~ ^[0-9]+$ ]]; then
        hosting_cleanup "$id"
        hosting_error "Gagal menjalankan server."
        return 1
    fi

    echo "$signature" > "$HOSTING_INSTANCES/$id.signature"
    echo "$port" > "$HOSTING_INSTANCES/$id.port"
    echo "$type" > "$HOSTING_INSTANCES/$id.type"
    echo "$directory" > "$HOSTING_INSTANCES/$id.directory"

    sleep 1

    if ! hosting_is_running "$id"; then
        hosting_cleanup "$id"
        hosting_error "Server gagal berjalan. Periksa log: $log_file"
        return 1
    fi

    echo
    ui_title "HOSTING SERVER STARTED"
    echo "  ID       : $id"
    echo "  Type     : $type"
    echo "  Port     : $port"
    echo "  PID      : $pid"
    echo "  Directory: $directory"
    echo "  URL      : http://127.0.0.1:$port"
    echo "  Log      : $log_file"
    echo
}

# ----------------------------------------------------------
# STOP SERVER
# ----------------------------------------------------------

hosting_stop() {
    local id="$1"

    if ! hosting_valid_id "$id"; then
        hosting_error "ID server tidak valid."
        return 1
    fi

    if ! hosting_is_running "$id"; then
        hosting_cleanup "$id"
        hosting_error "Server $id tidak sedang berjalan."
        return 1
    fi

    local pid
    pid="$(hosting_get_pid "$id")"

    kill "$pid" 2>/dev/null || {
        hosting_error "Tidak dapat menghentikan server."
        return 1
    }

    sleep 1

    if kill -0 "$pid" 2>/dev/null; then
        kill -9 "$pid" 2>/dev/null
    fi

    hosting_cleanup "$id"

    echo "Server $id berhasil dihentikan."
}

# ----------------------------------------------------------
# LIST SERVERS
# ----------------------------------------------------------

hosting_list() {
    ui_title "HOSTING PROCESS MANAGER"

    local found=0
    local file id pid port type

    for file in "$HOSTING_INSTANCES"/*.pid; do
        [[ -f "$file" ]] || continue

        id="$(basename "$file" .pid)"
        pid="$(cat "$file" 2>/dev/null)"
        port="$(cat "$HOSTING_INSTANCES/$id.port" 2>/dev/null)"
        type="$(cat "$HOSTING_INSTANCES/$id.type" 2>/dev/null)"

        if hosting_is_running "$id"; then
            echo "  [RUNNING] $id"
            echo "            PID: $pid | Port: $port | Type: $type"
        else
            echo "  [STOPPED] $id"
            hosting_cleanup "$id"
        fi

        found=1
        echo
    done

    if (( found == 0 )); then
        echo "  Belum ada server yang terdaftar."
    fi
}

# ----------------------------------------------------------
# LIVE LOGS
# ----------------------------------------------------------

hosting_logs() {
    local id="$1"
    local file="$HOSTING_LOGS/$id.log"

    if ! hosting_valid_id "$id"; then
        hosting_error "ID server tidak valid."
        return 1
    fi

    if [[ ! -f "$file" ]]; then
        hosting_error "Log server tidak ditemukan."
        return 1
    fi

    echo "Menampilkan log: $id"
    echo "Tekan CTRL+C untuk keluar."
    echo

    tail -n 50 -f "$file"
}

# ----------------------------------------------------------
# RESTART SERVER
# ----------------------------------------------------------

hosting_restart() {
    local id="$1"

    if ! hosting_valid_id "$id"; then
        hosting_error "ID server tidak valid."
        return 1
    fi

    local type port directory

    type="$(cat "$HOSTING_INSTANCES/$id.type" 2>/dev/null)"
    port="$(cat "$HOSTING_INSTANCES/$id.port" 2>/dev/null)"
    directory="$(cat "$HOSTING_INSTANCES/$id.directory" 2>/dev/null)"

    if [[ -z "$type" || -z "$port" || -z "$directory" ]]; then
        hosting_error "Informasi server tidak lengkap."
        return 1
    fi

    if hosting_is_running "$id"; then
        hosting_stop "$id" || return 1
    else
        hosting_cleanup "$id"
    fi

    hosting_start "$type" "$port" "$directory"
}

# ----------------------------------------------------------
# HOSTING DASHBOARD
# ----------------------------------------------------------

hosting_menu() {
    while true; do
        clear
        ui_banner
        ui_title "LOCAL HOSTING CENTER"

        echo "  [01] Start Python Server"
        echo "  [02] Start PHP Server"
        echo "  [03] Start Node.js App"
        echo "  [04] Process Manager"
        echo "  [05] View Server Logs"
        echo "  [00] Back"
        echo

        read -r -p "lunex@hosting:~$ " choice

        case "$choice" in
            01)
                hosting_start python
                read -r -p "Enter untuk lanjut..."
                ;;
            02)
                hosting_start php 8000
                read -r -p "Enter untuk lanjut..."
                ;;
            03)
                hosting_start node 3000
                read -r -p "Enter untuk lanjut..."
                ;;
            04)
                hosting_list
                echo
                read -r -p "ID server untuk dihentikan (kosong untuk kembali): " id
                [[ -n "$id" ]] && hosting_stop "$id"
                read -r -p "Enter untuk lanjut..."
                ;;
            05)
                hosting_list
                echo
                read -r -p "ID server: " id
                [[ -n "$id" ]] && hosting_logs "$id"
                ;;
            00)
                return
                ;;
            *)
                ui_error "Pilihan tidak valid."
                sleep 1
                ;;
        esac
    done
}

# ----------------------------------------------------------
# COMMAND ROUTER
# ----------------------------------------------------------

hosting_command() {
    local action="${1:-menu}"
    shift || true

    case "$action" in
        menu|dashboard)
            hosting_menu
            ;;
        start)
            hosting_start "$@"
            ;;
        stop)
            hosting_stop "$1"
            ;;
        restart)
            hosting_restart "$1"
            ;;
        list|ps)
            hosting_list
            ;;
        logs|log)
            hosting_logs "$1"
            ;;
        server)
            hosting_list
            ;;
        website|web)
            hosting_start python "$@"
            ;;
        bot)
            hosting_start node "$@"
            ;;
        database|db)
            hosting_error "Database Manager belum tersedia."
            ;;
        tunnel)
            hosting_error "Tunnel Manager belum tersedia."
            ;;
        backup)
            hosting_error "Backup Manager belum tersedia."
            ;;
        *)
            hosting_error "Perintah Hosting tidak dikenal: $action"
            echo "Gunakan: lx h [start|stop|restart|list|logs]"
            return 1
            ;;
    esac
}
