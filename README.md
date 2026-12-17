<div align="center">LUNEX TERMINAL

Premium Android Shell Environment

Transform your Termux into a powerful developer and hosting environment.

""Platform" (https://img.shields.io/badge/Platform-Android-green?style=for-the-badge&logo=android)" (https://android.com)
""Shell" (https://img.shields.io/badge/Shell-Bash-4EAA25?style=for-the-badge&logo=gnubash)" (https://www.gnu.org/software/bash/)
""Interface" (https://img.shields.io/badge/Interface-Hybrid_TUI_%2B_CLI-blueviolet?style=for-the-badge)" (#commands)
""License" (https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)" (LICENSE)

</div>---

Overview

LUNEX Terminal is a custom terminal environment designed for Termux on Android.

Built to provide a clean, modern, and practical command-line experience with a premium dark interface, developer tools, hosting utilities, system management, and simplified commands.

LUNEX works directly inside your existing Termux installation.

- No separate APK.
- No root access required.
- Compatible with original Termux.
- Uses the existing Termux package manager.
- Hybrid TUI + CLI architecture.
- Modular and expandable system.

Features

Core System

- Premium dark terminal interface
- Interactive dashboard
- Hybrid TUI + CLI
- Main command alias
- Device information
- System information
- Custom shell environment
- Configuration management

Developer Center

- Node.js and NPM
- Python and PIP
- PHP
- Git
- C/C++ development tools
- Java development tools
- Project utilities

Hosting Center

- Node.js bot management
- PHP and Python server management
- Website hosting
- Background process management
- Server start, stop, and restart
- Server logs
- Local web management panel
- File Manager
- Built-in code editor
- Hosting instance management

System Utilities

- Package management
- Storage access
- Environment configuration
- Command aliases
- Terminal customization
- Configuration backup
- System diagnostics

Network Center

- Ping testing
- DNS lookup
- HTTP testing
- SSH client
- Network diagnostics

Installation

Install LUNEX directly from GitHub without cloning the repository.

Requirements

- Android device
- Termux
- Internet connection

Quick Install

pkg install curl -y

bash <(curl -fsSL https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main/install.sh)

Launch LUNEX:

lunex

Or use the short command:

lx

Commands

Main Commands

Command| Description
"lunex"| Open dashboard
"lx"| Short dashboard command
"lx dashboard"| Open dashboard
"lx info"| Device information
"lx monitor"| System monitor
"lx developer"| Developer Center
"lx packages"| Package Center
"lx network"| Network Center
"lx doctor"| System diagnostics
"lx update"| Update LUNEX
"lx help"| Command reference

Hosting Commands

Command| Description
"lx hosting"| Hosting Center
"lx hosting start"| Start a hosting instance
"lx hosting stop"| Stop a hosting instance
"lx hosting restart"| Restart a hosting instance
"lx hosting list"| List hosting instances
"lx hosting logs"| View server logs
"lx hosting panel"| Open local web panel
"lx hosting panel open"| Open existing panel
"lx hosting panel stop"| Stop web panel
"lx hosting panel restart"| Restart web panel

Hosting Examples

Start a Node.js application:

lx hosting start node 3000 ~/STM-BOOMBOX index.js

Start a Python server:

lx hosting start python 8000 .

Start a PHP server:

lx hosting start php 8080 .

List hosting instances:

lx hosting list

View server logs:

lx hosting logs node-3000

Open the local Hosting Panel:

lx hosting panel

Local panel address:

http://127.0.0.1:8080

Customization

LUNEX uses a configurable Bash environment.

Configuration directory:

~/.config/lunex/

Application directory:

~/.local/share/lunex/app/

Hosting data directory:

~/.local/share/lunex/hosting/

Update

Update LUNEX using:

lx update

Or:

lunex update

Uninstallation

Run the uninstaller:

bash ~/.local/share/lunex/app/uninstall.sh

Personal configuration and data should be preserved unless explicitly requested otherwise.

Project Structure

LUNEX-TERMUX/
├── .github/
│   └── workflows/
│       ├── validate.yml
│       └── release.yml
├── assets/
│   └── banner.txt
├── bin/
│   └── lunex
├── core/
│   ├── bootstrap.sh
│   ├── config.sh
│   ├── ui.sh
│   ├── helpers.sh
│   └── router.sh
├── config/
│   └── default.conf
├── modules/
│   ├── dashboard/
│   ├── system/
│   ├── developer/
│   ├── packages/
│   ├── network/
│   ├── doctor/
│   ├── hosting/
│   ├── server/
│   ├── database/
│   ├── tunnel/
│   └── backup/
├── scripts/
│   ├── install.sh
│   ├── update.sh
│   └── uninstall.sh
├── install.sh
├── uninstall.sh
├── README.md
├── LICENSE
└── .gitignore

Development Roadmap

- [x] Termux compatibility
- [x] Hybrid TUI + CLI architecture
- [x] Main command alias ("lx")
- [x] Basic Hosting Center
- [x] Node.js, Python, and PHP hosting
- [x] Hosting process management
- [x] Server logs
- [x] Local Hosting Panel
- [x] File Manager
- [x] Basic file editor
- [ ] Dashboard improvements
- [ ] Server Manager
- [ ] Database Manager
- [ ] Website Hosting improvements
- [ ] Cloudflare Tunnel Manager
- [ ] Advanced monitoring
- [ ] Backup and restore
- [ ] Plugin manager
- [ ] Theme engine

Build & Release

GitHub Actions is used to validate shell scripts and package source code.

Create a release using Git tags:

git tag v1.0.0
git push origin v1.0.0

Compatibility

LUNEX is designed for Android Termux.

It supports development, lightweight server workloads, and automation. Android battery management, background execution restrictions, and network availability may affect long-running services.

LUNEX is not a replacement for a dedicated VPS with guaranteed 24/7 uptime.

License

This project is licensed under the MIT License.

---

<div align="center">LUNEX TERMINAL

Built for Android. Designed for Developers.

</div>
