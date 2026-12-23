
#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - LOCAL HOSTING CENTER
# Python / PHP / Node.js / Web Panel
# ==========================================================

HOSTING_MODULE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"

HOSTING_DIR="$HOME/.local/share/lunex/hosting"
HOSTING_INSTANCES="$HOSTING_DIR/instances"
HOSTING_LOGS="$HOSTING_DIR/logs"

HOSTING_PANEL_PORT=8080
HOSTING_PANEL_HOST="127.0.0.1"

mkdir -p "$HOSTING_INSTANCES" "$HOSTING_LOGS"

# ----------------------------------------------------------
# UTILITIES
# ----------------------------------------------------------

hosting_valid_id() {
    [[ "${1:-}" =~ ^[a-zA-Z0-9_-]+$ ]]
}

hosting_get_pid() {
    local file="$HOSTING_INSTANCES/$1.pid"
    [[ -f "$file" ]] || return 1
    cat "$file"
}

hosting_get_signature() {
    cat "$HOSTING_INSTANCES/$1.signature" 2>/dev/null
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
        "$HOSTING_INSTANCES/$id.stdin"
}

hosting_error() {
    if declare -F ui_error >/dev/null 2>&1; then
        ui_error "$1"
    else
        echo "[ERROR] $1"
    fi

    return 1
}

hosting_success() {
    if declare -F ui_success >/dev/null 2>&1; then
        ui_success "$1"
    else
        echo "[SUCCESS] $1"
    fi
}

hosting_title() {
    if declare -F ui_title >/dev/null 2>&1; then
        ui_title "$1"
    else
        echo
        echo "======================================"
        echo " $1"
        echo "======================================"
    fi
}

hosting_require_id() {
    if ! hosting_valid_id "${1:-}"; then
        hosting_error "ID server tidak valid."
        return 1
    fi
}

hosting_open_url() {
    local url="$1"

    if command -v termux-open-url >/dev/null 2>&1; then
        termux-open-url "$url" >/dev/null 2>&1 && return 0
    fi

    if command -v am >/dev/null 2>&1; then
        am start \
            -a android.intent.action.VIEW \
            -d "$url" >/dev/null 2>&1 && return 0
    fi

    echo "[WARNING] Browser tidak dapat dibuka otomatis."
    echo "Buka manual: $url"

    return 1
}

# ----------------------------------------------------------
# ENVIRONMENT CONFIGURATION
# ----------------------------------------------------------

hosting_load_environment() {
    local id="$1"
    local file="$HOSTING_INSTANCES/$id.environment.json"
    local line key encoded value

    hosting_valid_id "$id" || return 1

    [[ -f "$file" ]] || return 0

    if ! command -v node >/dev/null 2>&1; then
        hosting_error "Node.js diperlukan untuk membaca Environment Variables."
        return 1
    fi

    while IFS=$'\t' read -r key encoded; do
        [[ -n "$key" && -n "$encoded" ]] || continue

        if [[ ! "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
            hosting_error "Nama Environment Variable tidak valid: $key"
            return 1
        fi

        value="$(printf '%s' "$encoded" | base64 -d 2>/dev/null)" || {
            hosting_error "Gagal membaca Environment Variable: $key"
            return 1
        }

        export "$key=$value"
    done < <(
        node -e '
            const fs = require("fs");
            const file = process.argv[1];

            try {
                const data = JSON.parse(fs.readFileSync(file, "utf8"));

                if (!data || typeof data !== "object" || Array.isArray(data)) {
                    process.exit(1);
                }

                for (const [key, value] of Object.entries(data)) {
                    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
                        process.exit(1);
                    }

                    process.stdout.write(
                        key + "\t" +
                        Buffer.from(String(value)).toString("base64") +
                        "\n"
                    );
                }
            } catch {
                process.exit(1);
            }
        ' "$file"
    )

    return 0
}

hosting_get_startup_command() {
    local id="$1"
    local file="$HOSTING_INSTANCES/$id.startup-command"

    [[ -f "$file" ]] || return 0

    cat "$file"
}

hosting_get_install_command() {
    local id="$1"
    local file="$HOSTING_INSTANCES/$id.install-command"

    [[ -f "$file" ]] || return 0

    cat "$file"
}

# ----------------------------------------------------------
# SERVER CONFIGURATION
# ----------------------------------------------------------

hosting_save_config() {
    local id="$1"
    local type="$2"
    local port="$3"
    local directory="$4"
    local entry="$5"

    hosting_valid_id "$id" || return 1

    printf '%s\n' "$type" > "$HOSTING_INSTANCES/$id.type"
    printf '%s\n' "$port" > "$HOSTING_INSTANCES/$id.port"
    printf '%s\n' "$directory" > "$HOSTING_INSTANCES/$id.directory"
    printf '%s\n' "$entry" > "$HOSTING_INSTANCES/$id.entry"
}

hosting_config_exists() {
    local id="$1"

    hosting_valid_id "$id" || return 1

    [[ -f "$HOSTING_INSTANCES/$id.type" &&
       -f "$HOSTING_INSTANCES/$id.port" &&
       -f "$HOSTING_INSTANCES/$id.directory" ]]
}

hosting_read_config() {
    local id="$1"

    hosting_config_exists "$id" || return 1

    HOSTING_CONFIG_TYPE="$(cat "$HOSTING_INSTANCES/$id.type" 2>/dev/null)"
    HOSTING_CONFIG_PORT="$(cat "$HOSTING_INSTANCES/$id.port" 2>/dev/null)"
    HOSTING_CONFIG_DIRECTORY="$(cat "$HOSTING_INSTANCES/$id.directory" 2>/dev/null)"
    HOSTING_CONFIG_ENTRY="$(cat "$HOSTING_INSTANCES/$id.entry" 2>/dev/null)"

    [[ -n "$HOSTING_CONFIG_TYPE" &&
       -n "$HOSTING_CONFIG_PORT" &&
       -n "$HOSTING_CONFIG_DIRECTORY" ]]
}

# ----------------------------------------------------------
# INSTALL COMMAND
# ----------------------------------------------------------

hosting_install() {
    local id="${1:-}"
    local directory command log_file

    hosting_require_id "$id" || return 1

    if ! hosting_read_config "$id"; then
        hosting_error "Konfigurasi server tidak ditemukan: $id"
        return 1
    fi

    if hosting_is_running "$id"; then
        hosting_error "Hentikan server sebelum menjalankan Install Command."
        return 1
    fi

    directory="$HOSTING_CONFIG_DIRECTORY"
    command="$(hosting_get_install_command "$id")"

    if [[ -z "$command" ]]; then
        hosting_error "Install Command belum dikonfigurasi."
        return 1
    fi

    if [[ ! -d "$directory" ]]; then
        hosting_error "Direktori server tidak ditemukan."
        return 1
    fi

    log_file="$HOSTING_LOGS/$id.install.log"

    hosting_load_environment "$id" || return 1

    (
        cd "$directory" || exit 1

        export PORT="$HOSTING_CONFIG_PORT"
        export HOST="0.0.0.0"

        bash -lc "$command"
    ) > "$log_file" 2>&1

    local status=$?

    if (( status != 0 )); then
        hosting_error "Install Command gagal. Periksa: $log_file"
        return "$status"
    fi

    hosting_success "Install Command berhasil dijalankan."
    echo "Log: $log_file"
}

# ----------------------------------------------------------
# START SERVER
# ----------------------------------------------------------

hosting_start() {
    local type="${1:-python}"
    local port="${2:-8000}"
    local directory="${3:-$PWD}"
    local entry="${4:-index.js}"

    if [[ ! "$port" =~ ^[0-9]+$ ]] ||
        (( port < 1 || port > 65535 )); then
        hosting_error "Port harus berada di antara 1-65535."
        return 1
    fi

    case "$type" in
        python|php|node) ;;
        *)
            hosting_error "Tipe server tidak dikenal: $type"
            return 1
            ;;
    esac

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
    local startup_command=""
    local -a server_command

    if (( $# >= 5 )); then
        startup_command="${5:-}"
        printf '%s\\n' "$startup_command" > "$HOSTING_INSTANCES/$id.startup-command"
    else
        startup_command="$(hosting_get_startup_command "$id")"
    fi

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

    esac

    if hosting_is_running "$id"; then
        hosting_error "Server $id sudah berjalan."
        return 1
    fi

    hosting_cleanup "$id"

    hosting_save_config "$id" "$type" "$port" "$directory" "$entry" || {
        hosting_error "Gagal menyimpan konfigurasi server."
        return 1
    }

    # Load environment variables for this server.
    hosting_load_environment "$id" || return 1

    touch "$log_file"

    local project_log="$directory/lunex-console.log"

    if [[ -L "$project_log" ]] ||
        { [[ -e "$project_log" ]] && [[ ! -f "$project_log" ]]; }; then
        hosting_error "File log project tidak valid."
        return 1
    fi

    touch "$project_log" || {
        hosting_error "Tidak dapat membuat file log project."
        return 1
    }

    (
        cd "$directory" || exit 1

        export PORT="$port"
        export HOST="0.0.0.0"

        if [[ -n "$startup_command" ]]; then
            signature="$startup_command"

            nohup bash -lc "$startup_command" \
                > >(tee -a "$project_log" "$log_file" >/dev/null) 2>&1 </dev/null &

        elif [[ "$type" == "node" ]]; then
            nohup env PORT="$port" HOST="0.0.0.0" \
                "${server_command[@]}" \
                > >(tee -a "$project_log" "$log_file" >/dev/null) 2>&1 </dev/null &

        else
            nohup "${server_command[@]}" \
                > >(tee -a "$project_log" "$log_file" >/dev/null) 2>&1 </dev/null &
        fi

        echo "$!" > "$pid_file"

        printf '%s\n' "$signature" > "$HOSTING_INSTANCES/$id.signature"
    )

    local pid
    pid="$(cat "$pid_file" 2>/dev/null)"

    if [[ ! "$pid" =~ ^[0-9]+$ ]]; then
        hosting_cleanup "$id"
        hosting_error "Gagal mendapatkan PID server."
        return 1
    fi

    sleep 1

    if ! hosting_is_running "$id"; then
        if kill -0 "$pid" 2>/dev/null; then
            local process
            process="$(hosting_process_command "$pid")"

            if [[ "$process" == *"$signature"* ]]; then
                kill "$pid" 2>/dev/null
            fi
        fi

        hosting_cleanup "$id"

        hosting_error "Server gagal berjalan. Periksa log: $log_file"
        return 1
    fi

    echo
    hosting_title "HOSTING SERVER STARTED"

    echo "  ID        : $id"
    echo "  Type      : $type"
    echo "  Port      : $port"
    echo "  PID       : $pid"
    echo "  Directory : $directory"

    [[ "$type" == "node" ]] && echo "  Entry     : $entry"

    if [[ -n "$startup_command" ]]; then
        echo "  Startup   : Custom Command"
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
    local id="${1:-}"

    hosting_require_id "$id" || return 1

    if ! hosting_config_exists "$id"; then
        hosting_error "Konfigurasi server tidak ditemukan: $id"
        return 1
    fi

    if ! hosting_is_running "$id"; then
        hosting_cleanup "$id"
        hosting_error "Server $id memang sudah berhenti. Konfigurasi tetap tersimpan."
        return 1
    fi

    local pid
    pid="$(hosting_get_pid "$id")"

    if ! hosting_is_running "$id"; then
        hosting_error "Identitas proses berubah. Server tidak dihentikan."
        return 1
    fi

    kill "$pid" 2>/dev/null || {
        hosting_error "Tidak dapat menghentikan server."
        return 1
    }

    local count=0

    while (( count < 5 )); do
        if ! hosting_is_running "$id"; then
            break
        fi

        sleep 1
        ((count += 1))
    done

    if hosting_is_running "$id"; then
        local current_pid
        current_pid="$(hosting_get_pid "$id")"

        if [[ "$current_pid" != "$pid" ]] || ! hosting_is_running "$id"; then
            hosting_error "Identitas proses berubah. Force kill dibatalkan."
            return 1
        fi

        kill -9 "$pid" 2>/dev/null
        sleep 1
    fi

    if hosting_is_running "$id"; then
        hosting_error "Server masih berjalan."
        return 1
    fi

    hosting_cleanup "$id"

    hosting_success "Server $id berhasil dihentikan."
    echo "Konfigurasi server tetap tersimpan."
}

# ----------------------------------------------------------
# LIST SERVERS
# ----------------------------------------------------------

hosting_list() {
    hosting_title "HOSTING PROCESS MANAGER"

    local found=0
    local file id pid port type directory

    for file in "$HOSTING_INSTANCES"/*.type; do
        [[ -f "$file" ]] || continue

        id="$(basename "$file" .type)"

        hosting_config_exists "$id" || continue

        type="$(cat "$HOSTING_INSTANCES/$id.type" 2>/dev/null)"
        port="$(cat "$HOSTING_INSTANCES/$id.port" 2>/dev/null)"
        directory="$(cat "$HOSTING_INSTANCES/$id.directory" 2>/dev/null)"
        pid="$(hosting_get_pid "$id" 2>/dev/null || true)"

        if hosting_is_running "$id"; then
            echo "  [RUNNING] $id"
            echo "            PID       : $pid"
        else
            echo "  [STOPPED] $id"
            hosting_cleanup "$id"
        fi

        echo "            Type      : $type"
        echo "            Port      : $port"
        echo "            Directory : $directory"
        echo

        found=1
    done

    if (( found == 0 )); then
        echo "  Belum ada server yang terdaftar."
    fi
}

# ----------------------------------------------------------
# LOGS
# ----------------------------------------------------------

hosting_logs() {
    local id="${1:-}"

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
    local id="${1:-}"

    hosting_require_id "$id" || return 1

    if ! hosting_read_config "$id"; then
        hosting_error "Konfigurasi server tidak ditemukan atau tidak lengkap: $id"
        return 1
    fi

    local type="$HOSTING_CONFIG_TYPE"
    local port="$HOSTING_CONFIG_PORT"
    local directory="$HOSTING_CONFIG_DIRECTORY"
    local entry="$HOSTING_CONFIG_ENTRY"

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

# ==========================================================
# HOSTING PANEL
# ==========================================================

hosting_panel_file() {
    printf '%s' "$HOSTING_MODULE_DIR/panel/server.js"
}

hosting_panel_pid_file() {
    printf '%s' "$HOSTING_DIR/panel.pid"
}

hosting_panel_log_file() {
    printf '%s' "$HOSTING_LOGS/panel.log"
}

hosting_panel_is_running() {
    local pid_file pid process panel_file

    pid_file="$(hosting_panel_pid_file)"
    panel_file="$(hosting_panel_file)"

    [[ -f "$pid_file" ]] || return 1

    pid="$(cat "$pid_file" 2>/dev/null)"

    [[ "$pid" =~ ^[0-9]+$ ]] || return 1
    kill -0 "$pid" 2>/dev/null || return 1

    process="$(hosting_process_command "$pid")"

    [[ -n "$process" && "$process" == *"$panel_file"* ]]
}

hosting_panel_open() {
    local url="http://$HOSTING_PANEL_HOST:$HOSTING_PANEL_PORT"

    echo
    echo "  LUNEX HOSTING PANEL"
    echo "  $url"
    echo

    hosting_open_url "$url"
}

hosting_panel_start() {
    local panel_file pid_file log_file pid

    panel_file="$(hosting_panel_file)"
    pid_file="$(hosting_panel_pid_file)"
    log_file="$(hosting_panel_log_file)"

    if ! command -v node >/dev/null 2>&1; then
        hosting_error "Node.js belum terinstall. Jalankan: pkg install nodejs"
        return 1
    fi

    if [[ ! -f "$panel_file" ]]; then
        hosting_error "Panel server.js tidak ditemukan: $panel_file"
        return 1
    fi

    if [[ ! -f "$HOSTING_MODULE_DIR/panel/public/index.html" ]]; then
        hosting_error "Panel index.html tidak ditemukan."
        return 1
    fi

    if hosting_panel_is_running; then
        hosting_success "LUNEX Hosting Panel sudah berjalan."
        hosting_panel_open
        return 0
    fi

    rm -f "$pid_file"
    touch "$log_file"

    nohup node "$panel_file" >> "$log_file" 2>&1 </dev/null &
    pid=$!

    echo "$pid" > "$pid_file"

    sleep 2

    if ! hosting_panel_is_running; then
        rm -f "$pid_file"

        hosting_error "LUNEX Hosting Panel gagal dijalankan."

        echo
        echo "Periksa log:"
        echo "$log_file"
        echo

        tail -n 20 "$log_file" 2>/dev/null
        return 1
    fi

    hosting_success "LUNEX Hosting Panel berhasil dijalankan."

    echo "  PID  : $pid"
    echo "  Host : $HOSTING_PANEL_HOST"
    echo "  Port : $HOSTING_PANEL_PORT"

    hosting_panel_open
}

hosting_panel_stop() {
    local pid_file panel_file pid process
    local count=0

    pid_file="$(hosting_panel_pid_file)"
    panel_file="$(hosting_panel_file)"

    if ! hosting_panel_is_running; then
        rm -f "$pid_file"
        hosting_error "LUNEX Hosting Panel tidak sedang berjalan."
        return 1
    fi

    pid="$(cat "$pid_file" 2>/dev/null)"
    process="$(hosting_process_command "$pid")"

    if [[ "$process" != *"$panel_file"* ]]; then
        hosting_error "Identitas proses panel tidak cocok."
        return 1
    fi

    kill "$pid" 2>/dev/null || {
        hosting_error "Tidak dapat menghentikan panel."
        return 1
    }

    while (( count < 5 )); do
        if ! kill -0 "$pid" 2>/dev/null; then
            break
        fi

        process="$(hosting_process_command "$pid")"

        if [[ "$process" != *"$panel_file"* ]]; then
            break
        fi

        sleep 1
        ((count += 1))
    done

    if kill -0 "$pid" 2>/dev/null; then
        process="$(hosting_process_command "$pid")"

        if [[ "$process" == *"$panel_file"* ]]; then
            kill -9 "$pid" 2>/dev/null
        fi
    fi

    sleep 1

    if kill -0 "$pid" 2>/dev/null &&
        [[ "$(hosting_process_command "$pid")" == *"$panel_file"* ]]; then
        hosting_error "Panel belum berhasil dihentikan."
        return 1
    fi

    rm -f "$pid_file"
    hosting_success "LUNEX Hosting Panel berhasil dihentikan."
}

hosting_panel_restart() {
    if hosting_panel_is_running; then
        hosting_panel_stop || return 1
        sleep 1
    fi

    hosting_panel_start
}

hosting_panel_logs() {
    local log_file

    log_file="$(hosting_panel_log_file)"

    if [[ ! -f "$log_file" ]]; then
        hosting_error "Log Hosting Panel belum tersedia."
        return 1
    fi

    echo "LUNEX HOSTING PANEL LOGS"
    echo "Tekan CTRL+C untuk keluar."
    echo

    tail -n 50 -f "$log_file"
}

hosting_panel() {
    local action="${1:-start}"

    case "$action" in
        start)
            hosting_panel_start
            ;;
        stop)
            hosting_panel_stop
            ;;
        restart)
            hosting_panel_restart
            ;;
        logs)
            hosting_panel_logs
            ;;
        open)
            if ! hosting_panel_is_running; then
                hosting_error "Panel belum berjalan."
                return 1
            fi

            hosting_panel_open
            ;;
        *)
            hosting_error "Aksi panel tidak dikenal: $action"

            echo
            echo "Penggunaan:"
            echo "  lx hosting panel"
            echo "  lx hosting panel start"
            echo "  lx hosting panel stop"
            echo "  lx hosting panel restart"
            echo "  lx hosting panel logs"
            echo "  lx hosting panel open"

            return 1
            ;;
    esac
}

# ==========================================================
# HOSTING DASHBOARD
# ==========================================================

hosting_menu() {
    while true; do
        clear

        if declare -F ui_banner >/dev/null 2>&1; then
            ui_banner
        fi

        hosting_title "LOCAL HOSTING CENTER"

        echo "  [01] Start Python Server"
        echo "  [02] Start PHP Server"
        echo "  [03] Start Node.js App"
        echo "  [04] Process Manager"
        echo "  [05] View Server Logs"
        echo "  [06] Open Web Panel"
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
            06)
                hosting_panel
                read -r -p "Enter untuk lanjut..."
                ;;
            00)
                return
                ;;
            *)
                hosting_error "Pilihan tidak valid."
                sleep 1
                ;;
        esac
    done
}

# ==========================================================
# COMMAND ROUTER
# ==========================================================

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
            hosting_stop "${1:-}"
            ;;
        restart)
            hosting_restart "${1:-}"
            ;;
        list)
            hosting_list
            ;;
        logs)
            hosting_logs "${1:-}"
            ;;
        install)
            hosting_install "${1:-}"
            ;;
        ai)
            local ai_file="$HOSTING_MODULE_DIR/ai/ai.sh"

            if [[ ! -f "$ai_file" ]]; then
                hosting_error "Local AI module tidak ditemukan."
                return 1
            fi

            source "$ai_file" || return 1
            hosting_ai_command "$@"
            ;;
        panel)
            hosting_panel "${1:-start}"
            ;;
        server)
            hosting_list
            ;;
        database)
            hosting_error "Database Manager belum tersedia."
            return 1
            ;;
        tunnel)
            hosting_error "Tunnel Manager belum tersedia."
            return 1
            ;;
        backup)
            hosting_error "Backup Manager belum tersedia."
            return 1
            ;;
        help|-h|--help)
            echo "LUNEX HOSTING COMMANDS"
            echo
            echo "  lx hosting"
            echo "  lx hosting start python PORT DIRECTORY"
            echo "  lx hosting start php PORT DIRECTORY"
            echo "  lx hosting start node PORT DIRECTORY ENTRY"
            echo "  lx hosting stop ID"
            echo "  lx hosting restart ID"
            echo "  lx hosting list"
            echo "  lx hosting logs ID"
            echo "  lx hosting install ID"
            echo
            echo "  lx hosting panel"
            echo "  lx hosting panel start"
            echo "  lx hosting panel stop"
            echo "  lx hosting panel restart"
            echo "  lx hosting panel logs"
            echo "  lx hosting panel open"
            ;;
        *)
            hosting_error "Perintah Hosting tidak dikenal: $action"

            echo
            echo "Gunakan: lx hosting [start|stop|restart|list|logs|install|panel|help]"

            return 1
            ;;
    esac
}
