<div align="center">LUNEX TERMINAL

Premium Android Shell Environment

Transform your Termux into a powerful developer and hosting environment.

""Platform" (https://img.shields.io/badge/Platform-Android-green?style=for-the-badge&logo=android)" (https://android.com)
""Shell" (https://img.shields.io/badge/Shell-Bash-4EAA25?style=for-the-badge&logo=gnubash)" (https://www.gnu.org/software/bash/)
""Interface" (https://img.shields.io/badge/Interface-Hybrid_TUI_%2B_CLI-blueviolet?style=for-the-badge)" (#commands)
""License" (https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)" (LICENSE)

</div>---

Overview

LUNEX Terminal is a custom terminal environment built for Termux on Android.

It transforms the standard Termux experience into a modern developer environment with a premium dark interface, interactive dashboard, hosting management, system utilities, and modular command-line tools.

LUNEX operates directly inside your existing Termux installation.

Key Highlights

- No separate APK required.
- No root access required.
- Compatible with Termux.
- Uses the native Termux package manager.
- Hybrid TUI + CLI architecture.
- Modular and expandable structure.
- Local hosting management.
- Custom terminal environment.

Features

Core System

- Premium dark terminal interface.
- Interactive dashboard.
- Hybrid TUI + CLI architecture.
- Device information.
- System information.
- Custom shell environment.
- Configuration management.
- Command routing system.

Developer Center

- Node.js and NPM environment.
- Python and PIP environment.
- PHP development.
- Git integration.
- C/C++ development tools.
- Java development tools.
- Project utilities.

Hosting Center

- Node.js server management.
- Python server management.
- PHP server management.
- Website hosting.
- Background process management.
- Server start, stop, and restart.
- Server logs.
- Local web management panel.
- File Manager.
- Built-in code editor.
- Resource monitoring.
- Cloudflare Tunnel integration.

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
- SSH client.
- Network diagnostics.

---

Installation

Install LUNEX directly from GitHub without cloning the repository.

Requirements

- Android device.
- Termux.
- Internet connection.

Quick Install

pkg install curl -y

bash <(curl -fsSL https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main/install.sh)

Launch LUNEX

lunex

Or use the short command:

lx

Both commands open the LUNEX dashboard.

---

Commands

LUNEX uses a simple command structure.

The main executable is "lunex", with "lx" as its short alias. All subcommands retain their full names for consistency.

Main Commands

Command| Description
"lunex"| Open LUNEX dashboard
"lx"| Short dashboard command
"lx dashboard"| Open dashboard
"lx help"| Display command reference
"lx info"| Device information
"lx monitor"| System monitoring
"lx developer"| Developer Center
"lx packages"| Package management
"lx network"| Network Center
"lx doctor"| System diagnostics
"lx update"| Update LUNEX

Hosting Commands

Command| Description
"lx hosting"| Open Hosting Center
"lx hosting start"| Start a server
"lx hosting stop"| Stop a server
"lx hosting restart"| Restart a server
"lx hosting list"| List hosting instances
"lx hosting logs"| View server logs
"lx hosting panel"| Open local web panel
"lx hosting panel open"| Open existing panel
"lx hosting panel stop"| Stop hosting panel
"lx hosting panel restart"| Restart hosting panel

Hosting Examples

Start a Node.js application:

lx hosting start node 3000 ~/STM-BOOMBOX index.js

Start a Python server:

lx hosting start python 8000 .

Start a PHP server:

lx hosting start php 8080 .

View running and stopped instances:

lx hosting list

View server logs:

lx hosting logs node-3000

Stop a server:

lx hosting stop node-3000

Restart a server:

lx hosting restart node-3000

Open the local Hosting Panel:

lx hosting panel

Local panel address:

http://127.0.0.1:8080

---

Hosting Panel

LUNEX Hosting Center includes a local web-based management interface.

Designed for managing applications directly from an Android device.

Panel Features

- Dashboard overview.
- Hosting instance management.
- Server status monitoring.
- Start, stop, and restart controls.
- Console log viewer.
- File Manager.
- File creation and deletion.
- Folder management.
- File renaming.
- Built-in text editor.
- Save file changes directly to local storage.

The panel runs locally on "127.0.0.1" and does not require an external hosting service.

---

Customization

LUNEX uses a modular Bash environment with configurable settings.

Configuration Directory

~/.config/lunex/

Application Directory

~/.local/share/lunex/app/

Hosting Data Directory

~/.local/share/lunex/hosting/

Hosting instances and logs are stored separately from the application files.

---

Update

Update LUNEX using:

lx update

The update command retrieves the latest published project files from GitHub.

Local changes that have not been committed and pushed to the repository are not included in the update.

---

Uninstallation

Run the uninstaller:

bash ~/.local/share/lunex/app/uninstall.sh

Personal configuration and hosting data should be preserved unless explicitly requested otherwise.

---

Project Structure

LUNEX-TERMUX/
├── .github/
│   └── workflows/
│       ├── validate.yml
│       └── release.yml
│
├── assets/
│   └── banner.txt
│
├── bin/
│   └── lunex
│
├── core/
│   ├── bootstrap.sh
│   ├── config.sh
│   ├── ui.sh
│   ├── helpers.sh
│   └── router.sh
│
├── config/
│   └── default.conf
│
├── modules/
│   ├── dashboard/
│   ├── system/
│   ├── developer/
│   ├── packages/
│   ├── network/
│   ├── doctor/
│   ├── hosting/
│   │   └── panel/
│   ├── server/
│   ├── database/
│   ├── tunnel/
│   └── backup/
│
├── scripts/
│   ├── install.sh
│   ├── update.sh
│   └── uninstall.sh
│
├── install.sh
├── uninstall.sh
├── README.md
├── LICENSE
└── .gitignore

---

Development Roadmap

Core System

- [x] Termux compatibility.
- [x] Hybrid TUI + CLI architecture.
- [x] Main command alias.
- [x] Modular command system.
- [ ] Dashboard improvements.
- [ ] Theme engine.
- [ ] Plugin manager.

Developer Center

- [ ] Advanced project utilities.
- [ ] Development environment improvements.

Hosting Center

- [x] Basic hosting process management.
- [x] Node.js hosting.
- [x] Python hosting.
- [x] PHP hosting.
- [x] Server logs.
- [x] Local web management panel.
- [x] File Manager.
- [x] Basic code editor.
- [ ] Advanced resource monitoring.
- [ ] Interactive console.

Additional Modules

- [ ] Server Manager.
- [ ] Database Manager.
- [ ] Website Hosting improvements.
- [ ] Cloudflare Tunnel Manager.
- [ ] Backup and Restore.
- [ ] Advanced monitoring.

---

Build & Release

LUNEX uses GitHub Actions to validate shell scripts and package project releases.

Create a Release

git tag v1.0.0
git push origin v1.0.0

---

Compatibility

LUNEX is designed specifically for Android Termux.

It supports:

- Development environments.
- Lightweight server workloads.
- Local website hosting.
- Automation scripts.
- Bot applications.
- Command-line utilities.

Android battery optimization, background execution restrictions, and network availability may affect long-running processes.

LUNEX Terminal is not a replacement for a dedicated VPS with guaranteed 24/7 uptime.

---

License

This project is licensed under the MIT License.

See "LICENSE" (LICENSE) for details.

---

<div align="center">LUNEX TERMINAL

Built for Android. Designed for Developers.

Powerful tools. Simple commands. One terminal.

</div>
