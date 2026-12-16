#!/data/data/com.termux/files/usr/bin/bash

system_info() {
    ui_title "SYSTEM INFORMATION"

    echo "Device       : $(getprop ro.product.model 2>/dev/null || echo Unknown)"
    echo "Manufacturer : $(getprop ro.product.manufacturer 2>/dev/null || echo Unknown)"
    echo "Android      : $(getprop ro.build.version.release 2>/dev/null || echo Unknown)"
    echo "Architecture : $(uname -m)"
    echo "Kernel       : $(uname -r)"
    echo "Shell        : $SHELL"
    echo "Hostname     : $(hostname)"
    echo "Termux       : $PREFIX"
    echo "Home         : $HOME"

    echo
    ui_title "STORAGE"

    df -h "$HOME" 2>/dev/null | head -n 2

    echo
    ui_title "MEMORY"

    if command -v free >/dev/null 2>&1; then
        free -h
    else
        echo "Memory information unavailable."
    fi
}

system_monitor() {
    ui_title "SYSTEM MONITOR"

    echo "CPU architecture : $(uname -m)"
    echo "CPU cores        : $(getconf _NPROCESSORS_ONLN 2>/dev/null || echo Unknown)"
    echo "Uptime           : $(uptime 2>/dev/null || echo Unknown)"
    echo

    if command -v free >/dev/null 2>&1; then
        free -h
    fi

    echo
    echo "Storage:"
    df -h "$HOME" 2>/dev/null

    echo
    echo "Top processes:"
    ps -A -o PID,NAME 2>/dev/null | head -n 15 ||
        ps | head -n 15
}
