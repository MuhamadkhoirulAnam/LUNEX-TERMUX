#!/data/data/com.termux/files/usr/bin/bash

# ==========================================================
# LUNEX TERMINAL - FONT MANAGER
# Termux compatible | No Root
# ==========================================================

FONT_DIR="$HOME/.termux"
FONT_FILE="$FONT_DIR/font.ttf"
BACKUP_DIR="$FONT_DIR/lunex-backups"
TEMP_DIR=""

FONT_RELEASE="https://github.com/ryanoasis/nerd-fonts/releases/latest/download"

# ----------------------------------------------------------
# UI
# ----------------------------------------------------------

font_line() {
    printf '%s\n' "------------------------------------------"
}

font_header() {
    clear
    printf '\033[1;36m'
    echo "       LUNEX FONT MANAGER"
    printf '\033[0m'
    font_line
}

font_message() {
    printf '\n\033[1;32m[ LUNEX ]\033[0m %s\n' "$1"
}

font_error() {
    printf '\n\033[1;31m[ ERROR ]\033[0m %s\n' "$1"
}

font_pause() {
    echo
    read -r -p "Tekan Enter untuk kembali..."
}

font_dependencies() {
    local missing=()

    command -v curl >/dev/null 2>&1 || missing+=("curl")
    command -v unzip >/dev/null 2>&1 || missing+=("unzip")

    if [ "${#missing[@]}" -gt 0 ]; then
        font_message "Menginstal dependensi: ${missing[*]}"
        pkg install "${missing[@]}" -y || return 1
    fi
}

font_cleanup() {
    if [ -n "$TEMP_DIR" ] && [ -d "$TEMP_DIR" ]; then
        rm -rf "$TEMP_DIR"
    fi
    TEMP_DIR=""
}

# ----------------------------------------------------------
# FONT BACKUP
# ----------------------------------------------------------

font_backup() {
    mkdir -p "$BACKUP_DIR"

    if [ -f "$FONT_FILE" ]; then
        local backup="$BACKUP_DIR/font-$(date +%Y%m%d-%H%M%S).ttf"

        cp "$FONT_FILE" "$backup" || return 1
        font_message "Backup tersimpan: $backup"
    else
        font_message "Belum ada font custom untuk di-backup."
    fi
}

# ----------------------------------------------------------
# FONT VALIDATION
# ----------------------------------------------------------

font_validate() {
    local file="$1"

    [ -s "$file" ] || return 1

    local signature
    signature=$(od -An -tx1 -N4 "$file" 2>/dev/null | tr -d ' \n')

    case "$signature" in
        00010000|4f54544f|74746366|774f4632)
            return 0
            ;;
        *)
            return 1
            ;;
    esac
}

# ----------------------------------------------------------
# FONT INSTALL
# ----------------------------------------------------------

font_install() {
    local font_name="$1"
    local archive="$2"

    font_header
    font_message "Memasang $font_name..."

    font_dependencies || {
        font_error "Gagal menyiapkan dependensi."
        font_pause
        return 1
    }

    TEMP_DIR=$(mktemp -d) || return 1

    local zip_file="$TEMP_DIR/font.zip"
    local selected_font="$TEMP_DIR/font.ttf"

    if ! curl -fL --retry 2 \
        "$FONT_RELEASE/$archive.zip" \
        -o "$zip_file"; then

        font_error "Download font gagal."
        font_cleanup
        font_pause
        return 1
    fi

    local font_entry=""

    font_entry=$(
        unzip -Z1 "$zip_file" |
        grep -E '/[^/]*NerdFont-Regular\.ttf$' |
        head -n 1
    )

    if [ -z "$font_entry" ]; then
        font_entry=$(
            unzip -Z1 "$zip_file" |
            grep -E '/[^/]*Regular\.ttf$' |
            head -n 1
        )
    fi

    if [ -z "$font_entry" ]; then
        font_error "File font TTF tidak ditemukan."
        font_cleanup
        font_pause
        return 1
    fi

    if ! unzip -p "$zip_file" "$font_entry" > "$selected_font"; then
        font_error "Ekstraksi font gagal."
        font_cleanup
        font_pause
        return 1
    fi

    if ! font_validate "$selected_font"; then
        font_error "File font tidak valid."
        font_cleanup
        font_pause
        return 1
    fi

    mkdir -p "$FONT_DIR"

    # Backup font lama sebelum mengganti.
    font_backup

    local new_font="$FONT_DIR/font.ttf.new"

    if ! cp "$selected_font" "$new_font"; then
        font_error "Gagal menyiapkan font baru."
        rm -f "$new_font"
        font_cleanup
        font_pause
        return 1
    fi

    if ! mv "$new_font" "$FONT_FILE"; then
        font_error "Gagal menerapkan font."
        rm -f "$new_font"
        font_cleanup
        font_pause
        return 1
    fi

    font_cleanup

    font_message "$font_name berhasil diterapkan!"
    echo
    echo "Tutup dan buka kembali Termux untuk melihat perubahan."

    font_pause
}

# ----------------------------------------------------------
# FONT RESTORE
# ----------------------------------------------------------

font_restore() {
    font_header

    mkdir -p "$BACKUP_DIR"

    local backups=()
    local index=1

    while IFS= read -r -d '' file; do
        backups+=("$file")
    done < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name '*.ttf' -print0 | sort -zr)

    if [ "${#backups[@]}" -eq 0 ]; then
        font_error "Tidak ada backup font."
        font_pause
        return
    fi

    echo "DAFTAR BACKUP"
    font_line

    for file in "${backups[@]}"; do
        echo "[$index] $(basename "$file")"
        ((index++))
    done

    echo
    read -r -p "Pilih backup: " choice

    if ! [[ "$choice" =~ ^[0-9]+$ ]] ||
       [ "$choice" -lt 1 ] ||
       [ "$choice" -gt "${#backups[@]}" ]; then
        font_error "Pilihan tidak valid."
        font_pause
        return
    fi

    local selected="${backups[$((choice - 1))]}"

    if ! font_validate "$selected"; then
        font_error "Backup tidak valid."
        font_pause
        return
    fi

    mkdir -p "$FONT_DIR"
    font_backup

    cp "$selected" "$FONT_FILE.new" &&
        mv "$FONT_FILE.new" "$FONT_FILE"

    font_message "Font berhasil dipulihkan."
    echo "Buka ulang Termux untuk melihat perubahan."

    font_pause
}

# ----------------------------------------------------------
# FONT RESET
# ----------------------------------------------------------

font_reset() {
    font_header

    echo "Reset akan menghapus font custom LUNEX."
    echo "Termux akan menggunakan font default jika tersedia."
    echo

    read -r -p "Lanjutkan? [y/N]: " confirm

    case "$confirm" in
        y|Y)
            font_backup
            rm -f "$FONT_FILE"
            font_message "Font custom dihapus."
            echo "Buka ulang Termux untuk melihat perubahan."
            ;;
        *)
            font_message "Reset dibatalkan."
            ;;
    esac

    font_pause
}

# ----------------------------------------------------------
# FONT MENU
# ----------------------------------------------------------

font_menu() {
    while true; do
        font_header

        echo " [1] JetBrains Mono"
        echo " [2] Fira Code"
        echo " [3] Cascadia Code"
        echo " [4] Ubuntu Mono"
        echo
        echo " [5] Restore Backup"
        echo " [6] Reset Font"
        echo " [0] Kembali"

        font_line

        if [ -f "$FONT_FILE" ]; then
            echo "Status: Custom font terpasang"
        else
            echo "Status: Font default Termux"
        fi

        echo
        read -r -p "LUNEX Font > " choice

        case "$choice" in
            1) font_install "JetBrains Mono" "JetBrainsMono" ;;
            2) font_install "Fira Code" "FiraCode" ;;
            3) font_install "Cascadia Code" "CascadiaCode" ;;
            4) font_install "Ubuntu Mono" "UbuntuMono" ;;
            5) font_restore ;;
            6) font_reset ;;
            0) return ;;
            *) font_error "Pilihan tidak tersedia."; sleep 1 ;;
        esac
    done
}

# ----------------------------------------------------------
# CLI COMMAND
# ----------------------------------------------------------

font_command() {
    case "${1:-menu}" in
        menu|open)
            font_menu
            ;;
        list)
            echo "JetBrains Mono"
            echo "Fira Code"
            echo "Cascadia Code"
            echo "Ubuntu Mono"
            ;;
        set)
            case "${2:-}" in
                jetbrains)
                    font_install "JetBrains Mono" "JetBrainsMono"
                    ;;
                fira)
                    font_install "Fira Code" "FiraCode"
                    ;;
                cascadia)
                    font_install "Cascadia Code" "CascadiaCode"
                    ;;
                ubuntu)
                    font_install "Ubuntu Mono" "UbuntuMono"
                    ;;
                *)
                    font_error "Gunakan: lx font set [jetbrains|fira|cascadia|ubuntu]"
                    ;;
            esac
            ;;
        restore)
            font_restore
            ;;
        reset)
            font_reset
            ;;
        *)
            echo "LUNEX Font Manager"
            echo "Usage:"
            echo "  lx font"
            echo "  lx font list"
            echo "  lx font set jetbrains"
            echo "  lx font set fira"
            echo "  lx font set cascadia"
            echo "  lx font set ubuntu"
            echo "  lx font restore"
            echo "  lx font reset"
            ;;
    esac
}
