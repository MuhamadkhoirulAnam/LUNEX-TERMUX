# 🌙 LUNEX TERMINAL

<p align="center">
  <img src="assets/banner.txt" width="100%" alt="LUNEX TERMINAL Banner">
</p>

<h3 align="center">A Modular Terminal Environment for Android</h3>

<p align="center">
  <b>Build • Run • Innovate</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.1.0--dev-blue?style=for-the-badge" alt="Version">
  <img src="https://img.shields.io/badge/platform-Android-green?style=for-the-badge" alt="Platform">
  <img src="https://img.shields.io/badge/environment-Termux-black?style=for-the-badge" alt="Environment">
  <img src="https://img.shields.io/badge/license-MIT-yellow?style=for-the-badge" alt="License">
</p>

<p align="center">
  <a href="https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX">Repository</a> •
  <a href="https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX/issues">Issues</a> •
  <a href="https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX/discussions">Discussions</a>
</p>

---

## 📸 Screenshots

<p align="center">
  <img src="assets/dashboard.png" width="100%" alt="LUNEX Dashboard">
</p>

---

## 📖 About

**LUNEX TERMINAL** is a modular terminal environment built for Android using Termux.

It combines development utilities, hosting management, system tools, and an expandable module architecture into one organized environment.

LUNEX aims to transform Android into a practical development environment directly from your phone.

## ✨ Features

### 🖥️ Terminal Environment

- Hybrid CLI and TUI interface.
- Modular command system.
- Environment setup.
- System diagnostics.
- Development utilities.

### 🌐 Hosting Center

- Python server management.
- PHP server management.
- Node.js server management.
- Server process control.
- Server logs.

### 📊 Hosting Panel

- Web-based management dashboard.
- File Manager.
- Code Editor.
- Server management.
- Resource monitoring.

### 🤖 Local AI

- Experimental local AI integration.
- llama.cpp runtime.
- GGUF model support.
- Local inference on supported Android devices.
- Optional installation.

> Local AI is an optional feature and requires additional storage, memory, and processing resources.

## 📱 Requirements

- Android device.
- Termux.
- Internet connection for installation.
- Additional dependencies depending on enabled modules.

## ⚡ Installation

Clone the repository:

```bash
git clone https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX.git
cd LUNEX-TERMUX
```

Run the installer:

```bash
bash install.sh
```

## 🚀 Quick Start

Open LUNEX:

```bash
lx
```

### Main Commands

| Command | Description |
|---|---|
| `lx` | Open dashboard |
| `lx help` | Command reference |
| `lx setup` | Setup environment |
| `lx info` | Device information |
| `lx monitor` | System monitor |
| `lx doctor` | System diagnostics |
| `lx dev` | Developer Center |
| `lx packages` | Package Center |
| `lx network` | Network Center |
| `lx hosting` | Hosting Center |
| `lx update` | Update LUNEX |

## 🌐 Hosting Examples

### Python Server

```bash
lx hosting start python 8080 ./project
```

### PHP Server

```bash
lx hosting start php 8000 ./project
```

### Node.js Server

```bash
lx hosting start node 3000 ./project index.js
```

### Hosting Panel

```bash
lx hosting panel
```

## 🤖 Local AI

LUNEX includes an optional Local AI module powered by llama.cpp.

### Available Commands

```bash
lx hosting ai install
lx hosting ai status
lx hosting ai start
lx hosting ai stop
lx hosting ai model
lx hosting ai logs
lx hosting ai uninstall
```

Local AI supports GGUF models.

Performance depends on device hardware, available memory, and model size.

## 📂 Project Structure

```text
LUNEX-TERMUX/
├── bin/
│   └── lunex
├── core/
│   ├── config.sh
│   ├── helpers.sh
│   ├── router.sh
│   └── ui.sh
├── modules/
│   ├── dashboard/
│   ├── development/
│   ├── hosting/
│   │   ├── ai/
│   │   └── panel/
│   ├── system/
│   └── ...
├── scripts/
├── install.sh
├── README.md
└── LICENSE
```

## 📈 Development Status

LUNEX TERMINAL is actively under development.

Features, commands, and internal architecture may change between versions.

Some modules may be experimental and device-dependent.

## 🗺️ Roadmap

- [ ] Improve terminal interface.
- [ ] Expand Hosting Panel.
- [ ] Improve resource monitoring.
- [ ] Expand Local AI integration.
- [ ] Improve installation reliability.
- [ ] Improve documentation.
- [ ] Build an open-source community.

## 🤝 Contributing

Contributions are welcome!

You can help improve LUNEX by:

- Reporting bugs.
- Suggesting new features.
- Improving documentation.
- Submitting code improvements.
- Testing LUNEX on different Android devices.

### Contribution Steps

1. Fork this repository.
2. Create a new branch.
3. Make your changes.
4. Test your changes.
5. Submit a Pull Request.

You can also join the community through [GitHub Discussions](https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX/discussions).

## 📜 License

LUNEX TERMINAL is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <b>🌙 LUNEX TERMINAL</b>
  <br>
  Built for developers on Android.
  <br><br>
  <b>Build • Run • Innovate</b>
  <br><br>
  <a href="https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX">
    Explore LUNEX on GitHub
  </a>
</p>
