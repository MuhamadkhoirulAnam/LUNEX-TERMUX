#!/data/data/com.termux/files/usr/bin/bash

HOSTING_AI_DIR="$HOSTING_DIR/ai"
AI_SRC_DIR="$HOSTING_AI_DIR/src"
AI_REPO="$AI_SRC_DIR/llama.cpp"
AI_BIN="$AI_REPO/build/bin/llama-server"
AI_MODELS="$HOSTING_AI_DIR/models"
AI_MODEL="$AI_MODELS/Qwen2.5-0.5B-Instruct-Q4_K_M.gguf"
AI_PID="$HOSTING_AI_DIR/ai.pid"
AI_LOG="$HOSTING_AI_DIR/ai.log"
AI_PORT=8090

mkdir -p "$AI_SRC_DIR" "$AI_MODELS"

ai_msg() {
    echo "[LUNEX AI] $1"
}

ai_error() {
    echo "[LUNEX AI ERROR] $1" >&2
    return 1
}

ai_running() {
    local pid process

    [[ -f "$AI_PID" ]] || return 1
    pid="$(cat "$AI_PID" 2>/dev/null)"

    [[ "$pid" =~ ^[0-9]+$ ]] || return 1
    kill -0 "$pid" 2>/dev/null || return 1

    process="$(hosting_process_command "$pid")"
    [[ "$process" == *"$AI_BIN"* ]]
}

ai_install() {
    local available

    echo
    echo "================================"
    echo "       LUNEX LOCAL AI"
    echo "================================"

    if [[ "$(uname -m)" != "aarch64" ]]; then
        ai_error "Runtime installer ini membutuhkan ARM64."
        return 1
    fi

    available="$(df -Pk "$HOME" | awk 'NR==2 {print $4}')"

    if [[ ! "$available" =~ ^[0-9]+$ ]] || (( available < 2097152 )); then
        ai_error "Minimal 2 GB ruang kosong diperlukan."
        return 1
    fi

    for command in git cmake make clang curl sha256sum; do
        if ! command -v "$command" >/dev/null 2>&1; then
            ai_msg "Memasang dependency: $command"
            pkg install -y "$command" || return 1
        fi
    done

    if [[ ! -d "$AI_REPO" ]]; then
        ai_msg "Mengunduh llama.cpp..."
        git clone --depth 1 \
            https://github.com/ggml-org/llama.cpp.git \
            "$AI_REPO" || return 1
    fi

    if [[ ! -f "$AI_REPO/CMakeLists.txt" ]]; then
        ai_error "Source llama.cpp tidak lengkap. File tidak dihapus."
        return 1
    fi

    if [[ ! -x "$AI_BIN" ]]; then
        ai_msg "Membangun llama-server. Mohon tunggu..."

        cmake -S "$AI_REPO" -B "$AI_REPO/build" \
            -DCMAKE_BUILD_TYPE=Release \
            -DGGML_OPENMP=OFF \
            -DGGML_NATIVE=OFF \
            -DLLAMA_CURL=OFF \
            -DLLAMA_BUILD_TESTS=OFF \
            -DLLAMA_BUILD_SERVER=ON || return 1

        cmake --build "$AI_REPO/build" \
            --config Release -j 1 \
            --target llama-server || return 1
    fi

    if [[ ! -x "$AI_BIN" ]]; then
        ai_error "Executable llama-server tidak ditemukan."
        return 1
    fi

    if [[ ! -s "$AI_MODEL" ]]; then
        ai_msg "Mengunduh model Qwen2.5 0.5B (398 MB)..."

        curl -fL --retry 3 \
            "https://huggingface.co/bartowski/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/Qwen2.5-0.5B-Instruct-Q4_K_M.gguf" \
            -o "$AI_MODEL" || {
                rm -f "$AI_MODEL"
                return 1
            }
    fi

    ai_msg "Memverifikasi model..."

    echo "6eb923e7d26e9cea28811e1a8e852009b21242fb157b26149d3b188f3a8c8653  $AI_MODEL" \
        | sha256sum -c - || {
            ai_error "SHA-256 model tidak cocok."
            rm -f "$AI_MODEL"
            return 1
        }

    ai_msg "Instalasi runtime dan model selesai."

    ai_start
}

ai_start() {
    if ai_running; then
        ai_msg "Local AI sudah berjalan."
        return 0
    fi

    if [[ ! -x "$AI_BIN" ]]; then
        ai_error "Runtime belum terpasang. Jalankan lx hosting ai install."
        return 1
    fi

    if [[ ! -s "$AI_MODEL" ]]; then
        ai_error "Model belum tersedia. Jalankan lx hosting ai install."
        return 1
    fi

    rm -f "$AI_PID"
    : > "$AI_LOG"

    nohup "$AI_BIN" \
        -m "$AI_MODEL" \
        --host 127.0.0.1 \
        --port "$AI_PORT" \
        --ctx-size 4096 \
        --threads 2 \
        --parallel 1 \
        >> "$AI_LOG" 2>&1 </dev/null &

    echo "$!" > "$AI_PID"

    sleep 3

    if ! ai_running; then
        rm -f "$AI_PID"
        ai_error "Local AI gagal berjalan. Periksa: lx hosting ai logs"
        return 1
    fi

    ai_msg "Local AI berhasil dijalankan."
    ai_msg "Endpoint: http://127.0.0.1:$AI_PORT"
}

ai_stop() {
    local pid process count=0

    if ! ai_running; then
        rm -f "$AI_PID"
        ai_msg "Local AI tidak sedang berjalan."
        return 0
    fi

    pid="$(cat "$AI_PID")"
    process="$(hosting_process_command "$pid")"

    if [[ "$process" != *"$AI_BIN"* ]]; then
        ai_error "Identitas proses tidak cocok."
        return 1
    fi

    kill "$pid" 2>/dev/null || return 1

    while (( count < 10 )); do
        kill -0 "$pid" 2>/dev/null || break
        sleep 1
        ((count += 1))
    done

    if kill -0 "$pid" 2>/dev/null &&
        [[ "$(hosting_process_command "$pid")" == *"$AI_BIN"* ]]; then
        ai_error "AI belum berhasil dihentikan."
        return 1
    fi

    rm -f "$AI_PID"
    ai_msg "Local AI berhasil dihentikan."
}

ai_status() {
    echo
    echo "LUNEX LOCAL AI STATUS"
    echo "------------------------------"

    if [[ -x "$AI_BIN" ]]; then
        echo "Runtime : Installed"
    else
        echo "Runtime : Not installed"
    fi

    if [[ -s "$AI_MODEL" ]]; then
        echo "Model   : Qwen2.5 0.5B Q4_K_M"
        du -h "$AI_MODEL"
    else
        echo "Model   : Not installed"
    fi

    if ai_running; then
        echo "Status  : Running"
        echo "Endpoint: http://127.0.0.1:$AI_PORT"
    else
        echo "Status  : Stopped"
    fi

    echo "------------------------------"
}

ai_model() {
    echo
    echo "LUNEX AI MODEL"
    echo "------------------------------"

    if [[ -s "$AI_MODEL" ]]; then
        echo "Installed: Qwen2.5 0.5B Instruct Q4_K_M"
        du -h "$AI_MODEL"
    else
        echo "No model installed."
        echo "Run: lx hosting ai install"
    fi
}

ai_logs() {
    if [[ ! -f "$AI_LOG" ]]; then
        ai_error "Log belum tersedia."
        return 1
    fi

    echo "LUNEX LOCAL AI LOGS"
    echo "Press CTRL+C to exit."
    tail -n 50 -f "$AI_LOG"
}

ai_uninstall() {
    echo "Uninstall Local AI runtime?"
    echo "Model dan riwayat pengguna akan dipertahankan."
    read -r -p "Continue? [y/N]: " answer

    [[ "$answer" =~ ^[Yy]$ ]] || return 0

    ai_stop || return 1

    rm -rf "$AI_REPO"

    ai_msg "Runtime dihapus."
    ai_msg "Model dan data pengguna tetap disimpan."
}

hosting_ai_command() {
    local action="${1:-help}"
    shift || true

    case "$action" in
        install)   ai_install ;;
        start)     ai_start ;;
        stop)      ai_stop ;;
        status)    ai_status ;;
        model)     ai_model ;;
        logs)      ai_logs ;;
        uninstall) ai_uninstall ;;
        help|-h|--help)
            echo "LUNEX LOCAL AI COMMANDS"
            echo
            echo "  lx hosting ai install"
            echo "  lx hosting ai status"
            echo "  lx hosting ai start"
            echo "  lx hosting ai stop"
            echo "  lx hosting ai model"
            echo "  lx hosting ai logs"
            echo "  lx hosting ai uninstall"
            ;;
        *)
            ai_error "Unknown AI command: $action"
            return 1
            ;;
    esac
}
