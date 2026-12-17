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
    [[ "${1:-}" =~ ^[a-zA-Z0-9_-]+$ ]]
}

hosting_get_pid() {
    local id="$1"
    local file="$HOSTING_INSTANCES/$id.pid"

    [[ -f "$file" ]] || return 1
    cat "$file"
}

hosting_get_signature() {
    local id="$1"
    cat "$HOSTING_INSTANCES/$id.signature" 2>/dev/null
}

hosting_process_command() {
    local pid="$1"
    local process=""

    process="$(ps -p "$pid" -o args= 2>/dev/null)"

    if [[ -z "$process" && -r "/proc/$pid/cmdline" ]]; then
        process="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null)"
    fi

    printf '%s' "$process"
}

hosting_is_running() {
    local id="$1"
    local pid signature process

    hosting_valid_id "$id" || return 1

    pid="$(hosting_get_pid "$id")" || return 1
    signature="$(hosting_get_signature "$id")"

    [[ "$pid" =~ ^[0-9]+$ ]] || return 1
    [[ -n "$signature" ]] || return 1
    kill -0 "$pid" 2>/dev/null || return 1

    process="$(hosting_process_command "$pid")"

    [[ -n "$process" && "$process" == *"$signature"* ]]
}

hosting_cleanup() {
    local id="$1"

    hosting_valid_id "$id" || return 1

    rm -f \
        "$HOSTING_INSTANCES/$id.pid" \
        "$HOSTING_INSTANCES/$id.signature" \
        "$HOSTING_INSTANCES/$id.port" \
        "$HOSTING_INSTANCES/$id.type" \
        "$HOSTING_INSTANCES/$id.directory" \
        "$HOSTING_INSTANCES/$id.entry"
}

hosting_error() {
    ui_error "$1"
    return 1
}

hosting_require_id() {
    if ! hosting_valid_id "${1:-}"; then
        hosting_error "ID server tidak valid."
        return 1
    fi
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

    directory="$(cd "$directory" 2>/dev/null && pwd -P)" || {
        hosting_error "Tidak dapat mengakses direktori."
        return 1
    }

    local id="${type}-${port}"
    local log_file="$HOSTING_LOGS/$id.log"
    local pid_file="$HOSTING_INSTANCES/$id.pid"
    local signature=""
    local -a server_command

    if hosting_is_running "$id"; then
        hosting_error "Server $id sudah berjalan."
        return 1
    fi

    hosting_cleanup "$id"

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

            signature="http.server"
            ;;

        php)
            if ! command -v php >/dev/null 2>&1; then
                hosting_error "PHP belum terinstall. Jalankan: pkg install php"
                return 1
            fi

            server_command=(php -S "0.0.0.0:$port" -t "$directory")
            signature="php -S"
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
            signature="$entry"
            ;;

        *)
            hosting_error "Tipe server tidak dikenal: $type"
            return 1
            ;;
    esac

    : > "$log_file"

    (
        cd "$directory" || exit 1

        if [[ "$type" == "node" ]]; then
            nohup env PORT="$port" HOST="0.0.0.0" \
                "${server_command[@]}" \
                >> "$log_file" 2>&1 </dev/null &
        else
            nohup "${server_command[@]}" \
                >> "$log_file" 2>&1 </dev/null &
        fi

        echo "$!" > "$pid_file"
    )

    local pid
    pid="$(cat "$pid_file" 2>/dev/null)"

    if [[ ! "$pid" =~ ^[0-9]+$ ]]; then
        hosting_cleanup "$id"
        hosting_error "Gagal mendapatkan PID server."
        return 1
    fi

    echo "$signature" > "$HOSTING_INSTANCES/$id.signature"
    echo "$port" > "$HOSTING_INSTANCES/$id.port"
    echo "$type" > "$HOSTING_INSTANCES/$id.type"
    echo "$directory" > "$HOSTING_INSTANCES/$id.directory"
    echo "$entry" > "$HOSTING_INSTANCES/$id.entry"

    sleep 1

    if ! hosting_is_running "$id"; then
        hosting_cleanup "$id"
        hosting_error "Server gagal berjalan. Periksa log: $log_file"
        return 1
    fi

    echo
    ui_title "HOSTING SERVER STARTED"
    echo "  ID        : $id"
    echo "  Type      : $type"
    echo "  Port      : $port"
    echo "  PID       : $pid"
    echo "  Directory : $directory"

    if [[ "$type" == "node" ]]; then
        echo "  Entry     : $entry"
    fi

    echo "  Local URL : http://127.0.0.1:$port"
    echo "  Network   : http://IP-ANDROID:$port"
    echo "  Log       : $log_file"
    echo
}

# ----------------------------------------------------------
# STOP SERVER
# ----------------------------------------------------------

hosting_stop() {
    local id="$1"

    hosting_require_id "$id" || return 1

    if ! hosting_is_running "$id"; then
        hosting_cleanup "$id"
        hosting_error "Server $id tidak sedang berjalan."
        return 1
    fi

    local pid
    pid="$(hosting_get_pid "$id")"

    # Pastikan proses masih cocok sebelum dihentikan.
    if ! hosting_is_running "$id"; then
        hosting_cleanup "$id"
        hosting_error "Identitas proses berubah. Server tidak dihentikan."
        return 1
    fi

    kill "$pid" 2>/dev/null || {
        hosting_error "Tidak dapat menghentikan server."
        return 1
    }

    local count=0

    while kill -0 "$pid" 2>/dev/null && (( count < 5 )); do
        if ! hosting_is_running "$id"; then
            break
        fi

        sleep 1
        ((count += 1))
    done

    # Jangan kirim SIGKILL jika PID sudah dipakai proses lain.
    if hosting_is_running "$id"; then
        kill -9 "$pid" 2>/dev/null
    fi

    hosting_cleanup "$id"

    ui_success "Server $id berhasil dihentikan."
}

# ----------------------------------------------------------
# LIST SERVERS
# ----------------------------------------------------------

hosting_list() {
    ui_title "HOSTING PROCESS MANAGER"

    local found=0
    local file id pid port type directory

    for file in "$HOSTING_INSTANCES"/*.pid; do
        [[ -f "$file" ]] || continue

        id="$(basename "$file" .pid)"
        pid="$(cat "$file" 2>/dev/null)"
        port="$(cat "$HOSTING_INSTANCES/$id.port" 2>/dev/null)"
        type="$(cat "$HOSTING_INSTANCES/$id.type" 2>/dev/null)"
        directory="$(cat "$HOSTING_INSTANCES/$id.directory" 2>/dev/null)"

        if hosting_is_running "$id"; then
            echo "  [RUNNING] $id"
            echo "            PID       : $pid"
            echo "            Type      : $type"
            echo "            Port      : $port"
            echo "            Directory : $directory"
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

    hosting_require_id "$id" || return 1

    local file="$HOSTING_LOGS/$id.log"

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

    hosting_require_id "$id" || return 1

    local type port directory entry

    type="$(cat "$HOSTING_INSTANCES/$id.type" 2>/dev/null)"
    port="$(cat "$HOSTING_INSTANCES/$id.port" 2>/dev/null)"
    directory="$(cat "$HOSTING_INSTANCES/$id.directory" 2>/dev/null)"
    entry="$(cat "$HOSTING_INSTANCES/$id.entry" 2>/dev/null)"

    if [[ -z "$type" || -z "$port" || -z "$directory" ]]; then
        hosting_error "Informasi server tidak lengkap."
        return 1
    fi

    if [[ "$type" == "node" && -z "$entry" ]]; then
        hosting_error "Entry point Node.js tidak tersimpan."
        return 1
    fi

    if hosting_is_running "$id"; then
        hosting_stop "$id" || return 1
    else
        hosting_cleanup "$id"
    fi

    hosting_start "$type" "$port" "$directory" "$entry"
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
                read -r -p "Port [8000]: " port
                read -r -p "Directory [$PWD]: " directory

                hosting_start python "${port:-8000}" "${directory:-$PWD}"
                read -r -p "Enter untuk lanjut..."
                ;;

            02)
                read -r -p "Port [8000]: " port
                read -r -p "Directory [$PWD]: " directory

                hosting_start php "${port:-8000}" "${directory:-$PWD}"
                read -r -p "Enter untuk lanjut..."
                ;;

            03)
                read -r -p "Port [3000]: " port
                read -r -p "Directory [$PWD]: " directory
                read -r -p "Entry point [index.js]: " entry

                hosting_start node "${port:-3000}" \
                    "${directory:-$PWD}" "${entry:-index.js}"

                read -r -p "Enter untuk lanjut..."
                ;;

            04)
                hosting_list
                echo
                read -r -p "ID server untuk dihentikan (kosong untuk kembali): " id

                if [[ -n "$id" ]]; then
                    hosting_stop "$id"
                fi

                read -r -p "Enter untuk lanjut..."
                ;;

            05)
                hosting_list
                echo
                read -r -p "ID server: " id

                if [[ -n "$id" ]]; then
                    hosting_logs "$id"
                fi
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
# HOSTING WEB PANEL
# ----------------------------------------------------------

hosting_panel() {
    local panel_dir="$LUNEX_ROOT/modules/hosting/panel"
    local panel_file="$panel_dir/server.js"
    local pid_file="$HOSTING_DIR/panel.pid"
    local log_file="$HOSTING_LOGS/panel.log"

    local action="${1:-start}"

    if ! command -v node >/dev/null 2>&1; then
        hosting_error "Node.js belum terinstall."
        return 1
    fi

    if [[ ! -f "$panel_file" ]]; then
        hosting_error "Panel server.js tidak ditemukan."
        return 1
    fi

    case "$action" in
        start)
            if [[ -f "$pid_file" ]]; then
                local old_pid
                old_pid="$(cat "$pid_file" 2>/dev/null)"

                if [[ "$old_pid" =~ ^[0-9]+$ ]] &&
                    kill -0 "$old_pid" 2>/dev/null &&
                    tr '\0' ' ' < "/proc/$old_pid/cmdline" 2>/dev/null |
                    grep -Fq "$panel_file"; then
                    ui_success "LUNEX Hosting Panel sudah berjalan."
                    termux-open-url "http://127.0.0.1:8080" 2>/dev/null ||
                        am start -a android.intent.action.VIEW \
                            -d "http://127.0.0.1:8080" >/dev/null 2>&1
                    return 0
                fi
            fi

            nohup node "$panel_file" >> "$log_file" 2>&1 </dev/null &
            local panel_pid=$!

            echo "$panel_pid" > "$pid_file"

            sleep 1

            if ! kill -0 "$panel_pid" 2>/dev/null; then
                rm -f "$pid_file"
                hosting_error "Panel gagal dijalankan. Periksa $log_file"
                return 1
            fi

            ui_success "LUNEX Hosting Panel berhasil dijalankan."
            echo "  URL : http://127.0.0.1:8080"
            echo "  PID : $panel_pid"

            termux-open-url "http://127.0.0.1:8080" 2>/dev/null ||
                am start -a android.intent.action.VIEW \
                    -d "http://127.0.0.1:8080" >/dev/null 2>&1
            ;;

        stop)
            if [[ ! -f "$pid_file" ]]; then
                hosting_error "Panel tidak terdaftar."
                return 1
            fi

            local panel_pid
            panel_pid="$(cat "$pid_file" 2>/dev/null)"

            if [[ "$panel_pid" =~ ^[0-9]+$ ]] &&
                kill -0 "$panel_pid" 2>/dev/null; then
                local cmdline
                cmdline="$(tr '\0' ' ' < "/proc/$panel_pid/cmdline" 2>/dev/null)"

                if [[ "$cmdline" == *"$panel_file"* ]]; then
                    kill "$panel_pid" 2>/dev/null
                fi
            fi

            rm -f "$pid_file"
            ui_success "Permintaan penghentian panel selesai."
            ;;

        restart)
            hosting_panel stop || true
            sleep 1
            hosting_panel start
            ;;

        logs)
            tail -n 50 -f "$log_file"
            ;;

        *)
            hosting_error "Aksi panel tidak dikenal."
            return 1
            ;;
    esac
}

# ----------------------------------------------------------
# COMMAND ROUTER
# ----------------------------------------------------------

hosting_command() {
    local action="${1:-menu}"
    shift || true

    case "$action" in
        menu)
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

        list)
            hosting_list
            ;;

        logs)
            hosting_logs "$1"
            ;;

        server)
            hosting_list
            ;;

        database)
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
            echo
            echo "Penggunaan:"
            echo "  lx hosting"
            echo "  lx hosting start python PORT DIRECTORY"
            echo "  lx hosting start php PORT DIRECTORY"
            echo "  lx hosting start node PORT DIRECTORY ENTRY"
            echo "  lx hosting stop ID"
            echo "  lx hosting restart ID"
            echo "  lx hosting list"
            echo "  lx hosting logs ID"
            return 1
            ;;
    esac
}
