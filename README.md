<div align="center">LUNEX TERMINAL

Premium Android Shell Environment

Transform your Termux into a powerful developer and hosting environment.

""Platform" (https://img.shields.io/badge/Platform-Android-green?style=for-the-badge&logo=android)" (https://android.com)
""Shell" (https://img.shields.io/badge/Shell-Bash-4EAA25?style=for-the-badge&logo=gnubash)" (https://www.gnu.org/software/bash/)
""Interface" (https://img.shields.io/badge/Interface-Hybrid_TUI_%2B_CLI-blueviolet?style=for-the-badge)" (#commands)
""License" (https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)" (LICENSE)

</div>---

Overview

LUNEX Terminal is a modular terminal environment built specifically for Termux on Android.

It transforms your existing Termux installation into a clean, modern, and practical environment with a premium dark interface, developer utilities, hosting tools, system management, and simplified commands.

LUNEX uses a Hybrid TUI + CLI architecture, allowing users to work through an interactive dashboard or execute commands directly.

- No separate APK.
- No root access required.
- Compatible with original Termux.
- Uses the existing Termux package manager.
- Modular and expandable architecture.

Features

Core System

- Premium dark terminal interface.
- Interactive dashboard.
- Hybrid TUI + CLI.
- Short command aliases.
- Device information.
- System information.
- Custom shell environment.
- Configuration management.

Developer Center

- Node.js and NPM environment.
- Python and PIP environment.
- PHP development tools.
- Git management.
- C/C++ development tools.
- Java development tools.
- Project management utilities.

Hosting Center — Planned

- Node.js bot management.
- PHP and Python server management.
- Website hosting.
- Background process management.
- Server logs.
- Database management.
- Cloudflare Tunnel integration.
- Hosting monitoring.

Font Manager

- Custom Termux font installation.
- JetBrains Mono.
- Fira Code.
- Cascadia Code.
- Ubuntu Mono.
- Font backup and restore.
- Reset to default font.

System Utilities

- Package management.
- Storage access.
- Environment configuration.
- Command aliases.
- Terminal customization.
- Configuration backup.
- System diagnostics.

Network Center

- Ping testing.
- DNS lookup.
- HTTP testing.
- SSH client support.
- Network diagnostics.

Installation

Install LUNEX directly from GitHub without cloning the repository.

Requirements

- Android device.
- Termux.
- Internet connection.

Quick Install

pkg install curl -y

bash <(curl -fsSL https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main/install.sh)

Launch LUNEX:

lunex

Short command:

lx

Commands

Main Commands

Command| Description
"lunex"| Open dashboard
"lx"| Short dashboard command
"lx info"| Device information
"lx m"| System monitor
"lx dev"| Developer center
"lx pkg"| Package center
"lx net"| Network center
"lx fix"| System diagnostics
"lx up"| Update LUNEX
"lx help"| Command reference

Font Manager

Command| Description
"lx font"| Open Font Manager
"lx font list"| List available fonts
"lx font set jetbrains"| Install JetBrains Mono
"lx font set fira"| Install Fira Code
"lx font set cascadia"| Install Cascadia Code
"lx font set ubuntu"| Install Ubuntu Mono
"lx font restore"| Restore font backup
"lx font reset"| Reset custom font

Hosting Commands — Planned

Command| Description
"lx h"| Hosting Center
"lx s"| Server Manager
"lx db"| Database Manager
"lx web"| Website Hosting
"lx bot"| Bot Manager
"lx t"| Tunnel Manager
"lx b"| Backup Manager

Customization

LUNEX uses a configurable Bash environment.

Configuration directory:

~/.config/lunex/

Termux font configuration:

~/.termux/font.ttf

LUNEX application directory:

~/.local/share/lunex/app/

Update

Update LUNEX directly:

lx up

Or:

lunex update

Uninstallation

Run the uninstaller provided by your installed version.

Example:

bash ~/.local/share/lunex/app/uninstall.sh

Personal configuration and data should be preserved unless the user explicitly chooses to remove them.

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
│   ├── font/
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

Some directories represent planned modules and may not yet be implemented.

Development Roadmap

- [x] Original Termux compatibility.
- [x] Hybrid TUI + CLI architecture design.
- [x] Short command system design.
- [x] Font Manager implementation draft.
- [ ] Dashboard improvements.
- [ ] Hosting Center.
- [ ] Server Manager.
- [ ] Database Manager.
- [ ] Website Hosting.
- [ ] Cloudflare Tunnel Manager.
- [ ] Advanced monitoring.
- [ ] Backup and restore.
- [ ] Plugin manager.
- [ ] Theme engine.

Build & Release

GitHub Actions is used to validate shell scripts and package source code.

Create a release using Git tags:

git tag v1.0.0
git push origin v1.0.0

Compatibility

LUNEX is designed for the Android Termux environment.

It is suitable for development, lightweight server workloads, and automation. Android battery management, background execution restrictions, and network availability can affect long-running hosting services.

LUNEX does not replace a dedicated VPS for guaranteed 24/7 hosting.

License

This project is licensed under the MIT License.

---

<div align="center">LUNEX TERMINAL

Built for Android. Designed for Developers.

</div>
