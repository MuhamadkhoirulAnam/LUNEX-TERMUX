<div align="center">LUNEX TERMINAL

Premium Android Shell Environment

A powerful developer, hosting, and system management environment for Android.

""Version" (https://img.shields.io/badge/Version-1.1.0--dev-blue?style=for-the-badge)" (https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX)
""Platform" (https://img.shields.io/badge/Platform-Android-green?style=for-the-badge&logo=android)" (https://android.com)
""Shell" (https://img.shields.io/badge/Shell-Bash-4EAA25?style=for-the-badge&logo=gnubash)" (https://www.gnu.org/software/bash/)
""License" (https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)" (LICENSE)

</div>---

Overview

LUNEX Terminal is a customized terminal environment built for Termux on Android.

It transforms the traditional Termux experience into a modern developer and hosting environment, combining command-line functionality with an interactive terminal interface and a local web management panel.

Designed with modular architecture, LUNEX provides tools for development, hosting, file management, server operations, and system diagnostics.

Key Highlights

- No separate APK required.
- No root access required.
- Built for the original Termux environment.
- Hybrid TUI + CLI architecture.
- Integrated web-based Hosting Panel.
- Modular and extensible architecture.
- GitHub-based installation and updates.

Features

1. Core System

- Premium terminal interface.
- Interactive dashboard.
- Hybrid TUI + CLI.
- Device information.
- System information.
- Environment configuration.
- Custom shell integration.
- Command management.

2. Developer Center

- Node.js and NPM.
- Python and PIP.
- PHP.
- Git.
- C/C++ development tools.
- Java development tools.
- Development environment management.

3. Hosting Center

- Node.js hosting.
- Python hosting.
- PHP hosting.
- Hosting instance management.
- Start, stop, and restart operations.
- Server process management.
- Server logs.
- Startup configuration.
- Local web management panel.

4. Web Hosting Panel

A local web-based interface for managing hosting environments directly from a browser.

Panel Features:

- Modern dashboard.
- Server management.
- File Manager.
- Built-in Code Editor.
- File editing and saving.
- File download support.
- Startup configuration.
- Custom commands.
- Server actions.
- Hosting management interface.

5. System Utilities

- Package management.
- Storage access.
- Environment configuration.
- Terminal customization.
- System diagnostics.
- LUNEX Doctor.
- System monitoring.
- Automatic update support.

6. Network Center

- Ping testing.
- DNS lookup.
- HTTP testing.
- SSH client.
- Network diagnostics.

Installation

Requirements

- Android device.
- Original Termux.
- Internet connection.
- Available storage space.

Quick Install

Install LUNEX Terminal directly from GitHub:

pkg update && pkg upgrade -y
pkg install curl -y

bash <(curl -fsSL https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main/install.sh)

After installation, launch LUNEX using:

lunex

Short command alias:

lx

Command Interface

LUNEX supports two interaction modes:

Command| Description
"lunex"| Main LUNEX interface
"lx"| Short alias for LUNEX
"lx hosting"| Access Hosting Center
"lx update"| Update LUNEX
"lx monitor"| System monitoring
"lx doctor"| System diagnostics

Project Architecture

LUNEX uses a modular architecture to separate core functionality from individual modules.

LUNEX-TERMUX/
│
├── install.sh
├── scripts/
│   └── update.sh
│
├── modules/
│   ├── core/
│   ├── developer/
│   ├── package/
│   ├── network/
│   └── hosting/
│       └── panel/
│           ├── server.js
│           └── public/
│               ├── index.html
│               ├── style.css
│               └── app.js
│
└── README.md

Directory structure is representative; additional modules and files may exist.

Development Roadmap

LUNEX is continuously evolving.

Feature| Status
Core System| Available
TUI + CLI| Available
Developer Center| Available
Package Center| Available
Network Center| Available
System Diagnostics| Available
Hosting Panel| In Development
File Manager| In Development
Code Editor| In Development
Advanced Monitoring| Planned
Database Manager| Planned
Backup & Restore| Planned
Plugin Manager| Planned
Theme Engine| Planned

Version Information

Current Development Version: "v1.1.0-dev"

Previous milestone: "v1.0.0"

This version focuses on expanding the hosting environment, improving file management, developing the web panel, and strengthening the overall command interface.

Compatibility

LUNEX is designed for the original Termux environment.

- Android-based Linux environment.
- Bash shell.
- Termux package ecosystem.
- No root privileges required.

Repository

GitHub:
https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX

License

This project is licensed under the MIT License.

See the "LICENSE" (LICENSE) file for details.

---

<div align="center">LUNEX TERMINAL

Built for Developers. Designed for Android.

Powering your Android terminal experience.

</div>
