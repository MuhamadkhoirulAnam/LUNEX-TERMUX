
<div align="center">

# LUNEX TERMINAL

### Premium Android Shell Environment

**Transform your Termux into a powerful developer environment.**

[![Platform](https://img.shields.io/badge/Platform-Android-green?style=for-the-badge&logo=android)](https://android.com)
[![Shell](https://img.shields.io/badge/Shell-Bash-4EAA25?style=for-the-badge&logo=gnubash)](https://www.gnu.org/software/bash/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**LUNEX Terminal** is a custom terminal environment designed for Termux on Android.

Built to provide a clean, modern, and practical command-line experience with a premium dark interface, developer tools, system utilities, and custom commands.

LUNEX works directly inside your existing Termux installation.

No separate APK. No root access required.

## Features

### Core System
- Premium terminal interface
- Custom LUNEX command system
- Device information
- System information
- Interactive dashboard
- Custom shell prompt

### Developer Environment
- Node.js & NPM
- Python & PIP
- PHP
- Git
- C/C++ development tools
- Java development tools

### System Utilities
- Package management
- Storage access
- Environment configuration
- Command aliases
- Terminal customization
- Configuration backup

### Network Tools
- Ping
- DNS lookup
- HTTP testing
- SSH client
- Network diagnostics

## Installation

Install LUNEX directly from GitHub without cloning the repository.

### Requirements

- Android device
- Termux
- Internet connection

### Quick Install

```bash
pkg install curl -y

bash <(curl -fsSL https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main/install.sh)
```

After installation, launch LUNEX:

```bash
lunex
```

## Commands

| Command | Description |
|---|---|
| `lunex` | Open main dashboard |
| `lunex info` | Device information |
| `lunex update` | Update LUNEX |
| `lunex packages` | Package manager |
| `lunex help` | Command help |

## Customization

LUNEX uses a configurable Bash environment.

Configuration directory:

```text
~/.config/lunex/
```

Main configuration:

```text
~/.config/lunex/lunex.bash
```

## Update

Update LUNEX using:

```bash
lunex update
```

## Uninstallation

Run the uninstaller:

```bash
bash ~/.local/share/lunex/repo/uninstall.sh
```

Note: The installer version currently uses direct downloads. The uninstaller location may differ depending on your installed version.

## Project Structure

```text
LUNEX-TERMUX/
├── .github/
│   └── workflows/
│       └── release.yml
├── assets/
│   └── banner.txt
├── bin/
│   └── lunex
├── config/
│   └── lunex.bash
├── install.sh
├── uninstall.sh
├── README.md
└── .gitignore
```

## Development

LUNEX Terminal is designed as a modular project.

Future development plans include:

- Advanced system monitoring
- Interactive file manager
- Developer center
- Package center
- Plugin manager
- Theme engine
- Project generator
- Backup and restore
- Network center

## Build & Release

GitHub Actions automatically validates shell scripts and packages the source code.

Releases can be created using Git tags:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## License

This project is licensed under the MIT License.

---

<div align="center">

**LUNEX TERMINAL**

*Built for Android. Designed for Developers.*

</div>
