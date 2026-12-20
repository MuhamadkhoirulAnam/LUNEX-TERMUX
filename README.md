<div align="center">

# LUNEX TERMINAL

### Premium Android Shell Environment

**A powerful developer, hosting, and system management environment for Android.**

[![Version](https://img.shields.io/badge/Version-1.1.0--dev-blue?style=for-the-badge)](https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX)
[![Platform](https://img.shields.io/badge/Platform-Android-green?style=for-the-badge&logo=android)](https://android.com)
[![Shell](https://img.shields.io/badge/Shell-Bash-4EAA25?style=for-the-badge&logo=gnubash)](https://www.gnu.org/software/bash/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**LUNEX Terminal** is a customized terminal environment built for Termux on Android.

It transforms the traditional Termux experience into a modern developer and hosting environment, combining command-line functionality with an interactive terminal interface and a local web management panel.

Designed with modular architecture, LUNEX provides tools for development, hosting, file management, server operations, network utilities, and system diagnostics.

### Key Highlights

- No separate APK required.
- No root access required.
- Built for the original Termux environment.
- Hybrid TUI + CLI architecture.
- Integrated web-based Hosting Panel.
- Modular and extensible architecture.
- Developer-oriented environment.
- GitHub-based installation and updates.
- Local hosting management.
- Integrated file management and code editing.

---

## Features

### 1. Core System

- Premium dark terminal interface.
- Interactive dashboard.
- Hybrid TUI + CLI.
- Device information.
- System information.
- Custom shell environment.
- Environment configuration.
- Command management.
- Terminal customization.
- System diagnostics.

### 2. Developer Center

Development utilities for working with different programming languages and development environments.

**Supported Tools:**

- Node.js and NPM.
- Python and PIP.
- PHP.
- Git.
- C/C++ development tools.
- Java development tools.
- Development environment management.
- Package installation and management.

### 3. Hosting Center

A hosting environment designed to run development projects directly from Termux.

**Hosting Features:**

- Node.js hosting.
- Python hosting.
- PHP hosting.
- Hosting instance management.
- Server start, stop, and restart.
- Server process management.
- Server logs.
- Startup configuration.
- Hosting environment management.
- Local web management panel.

### 4. Web Hosting Panel

A local web-based interface for managing hosting environments directly from a browser.

**Dashboard:**

- Modern dashboard interface.
- Hosting overview.
- Server management.
- Hosting navigation.
- Management interface.

**Server Manager:**

- Server listing.
- Server status.
- Start server.
- Stop server.
- Restart server.
- Delete hosting instance.
- Server process management.
- Server logs.

**File Manager:**

- Browse project directories.
- Navigate folders.
- Create files.
- Create directories.
- Edit files.
- Save file changes.
- Delete files.
- Download files.
- Server-based file management.

**Code Editor:**

- Built-in code editor.
- Open project files.
- Edit source code.
- Save changes.
- Close editor.
- Work directly with hosting project files.

**Startup Manager:**

- Startup configuration.
- Startup command management.
- Application execution configuration.
- Hosting startup settings.

**Custom Commands:**

- Custom command management.
- Command execution.
- Hosting-related command operations.

### 5. System Utilities

- Package management.
- Storage access.
- Environment configuration.
- Terminal customization.
- System diagnostics.
- LUNEX Doctor.
- System monitoring.
- Update management.
- System maintenance.

### 6. Network Center

- Ping testing.
- DNS lookup.
- HTTP testing.
- SSH client.
- Network diagnostics.
- Connectivity testing.

---

## Installation

### Requirements

- Android device.
- Original Termux.
- Internet connection.
- Available storage space.

### Quick Install

Install the required packages:

```bash
pkg update && pkg upgrade -y
pkg install curl -y
```

Install LUNEX Terminal directly from GitHub:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/MuhamadkhoirulAnam/LUNEX-TERMUX/main/install.sh)
```

### Launch LUNEX

After installation, launch LUNEX using:

```bash
lunex
```

Short command alias:

```bash
lx
```

---

## Command Interface

LUNEX supports two interaction modes:

- TUI (Text User Interface).
- CLI (Command Line Interface).

### Main Commands

| Command | Description |
|---|---|
| `lunex` | Main LUNEX interface |
| `lx` | Short alias for LUNEX |
| `lx hosting` | Access Hosting Center |
| `lx update` | Update LUNEX |
| `lx monitor` | System monitoring |
| `lx doctor` | System diagnostics |

### Command Examples

Launch LUNEX:

```bash
lunex
```

Open Hosting Center:

```bash
lx hosting
```

Update LUNEX:

```bash
lx update
```

Run system diagnostics:

```bash
lx doctor
```

Monitor system information:

```bash
lx monitor
```

---

## Developer Center

LUNEX provides access to development tools available through the Termux package ecosystem.

### Node.js Development

Check Node.js:

```bash
node --version
```

Check NPM:

```bash
npm --version
```

Install Node.js:

```bash
pkg install nodejs-lts -y
```

### Python Development

Check Python:

```bash
python --version
```

Install Python:

```bash
pkg install python -y
```

Install Python packages:

```bash
pip install package-name
```

### PHP Development

Check PHP:

```bash
php --version
```

Install PHP:

```bash
pkg install php -y
```

### Git Development

Install Git:

```bash
pkg install git -y
```

Check Git:

```bash
git --version
```

Clone a repository:

```bash
git clone https://github.com/username/repository.git
```

### C/C++ Development

Install Clang:

```bash
pkg install clang -y
```

Check compiler:

```bash
clang --version
```

### Java Development

Install OpenJDK:

```bash
pkg install openjdk-17 -y
```

Check Java:

```bash
java --version
```

---

## Hosting Center

LUNEX Hosting Center provides tools for managing and running development projects directly inside Termux.

### Supported Environments

| Runtime | Technology |
|---|---|
| Node.js | JavaScript |
| Python | Python |
| PHP | PHP |

### Hosting Management

Hosting instances can be managed through the Hosting Center and Web Management Panel.

Available management operations:

- Create hosting instances.
- View hosting instances.
- Start servers.
- Stop servers.
- Restart servers.
- Delete hosting instances.
- View server logs.
- Configure startup settings.

### Hosting Workflow

1. Launch LUNEX Terminal.
2. Open Hosting Center.
3. Create or select a hosting instance.
4. Configure the project.
5. Configure the startup settings.
6. Start the server.
7. Monitor server output through logs.

### Node.js Hosting Example

Create a project directory:

```bash
mkdir my-node-app
cd my-node-app
```

Initialize the project:

```bash
npm init -y
```

Create an application:

```bash
nano index.js
```

Example application:

```javascript
const http = require('http');

const server = http.createServer((req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/plain'
    });

    res.end('Hello from LUNEX Terminal!');
});

server.listen(3000, '0.0.0.0', () => {
    console.log('Server running on port 3000');
});
```

Run the application:

```bash
node index.js
```

### Python Hosting Example

Create a project directory:

```bash
mkdir my-python-app
cd my-python-app
```

Create an application:

```bash
nano app.py
```

Example application:

```python
from http.server import HTTPServer, BaseHTTPRequestHandler

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"Hello from LUNEX Terminal!")

server = HTTPServer(
    ("0.0.0.0", 8000),
    Handler
)

print("Server running on port 8000")
server.serve_forever()
```

Run the application:

```bash
python app.py
```

### PHP Hosting Example

Create a project directory:

```bash
mkdir my-php-app
cd my-php-app
```

Create an application:

```bash
nano index.php
```

Example application:

```php
<?php

echo "Hello from LUNEX Terminal!";

?>
```

Run the PHP development server:

```bash
php -S 0.0.0.0:8000
```

---

## Web Management Panel

The LUNEX Web Management Panel provides a browser-based interface for managing hosting environments.

### Panel Features

| Module | Description |
|---|---|
| Dashboard | Hosting overview and navigation |
| Servers | Hosting instance management |
| File Manager | Project file management |
| Code Editor | Source code editing |
| Startup | Startup configuration |
| Commands | Custom command management |

### Local Access

The panel runs locally within the Termux environment.

Open the local address displayed by the Hosting Panel after starting the service.

The panel is intended for local management and should not be exposed publicly without appropriate security configuration.

### Server Management

The server management interface provides operations for hosting instances.

- View server instances.
- Check server status.
- Start servers.
- Stop servers.
- Restart servers.
- Delete hosting instances.
- View server logs.

### Server Logs

Logs help monitor application output and identify runtime problems.

Use the Hosting Panel to inspect available server logs.

---

## File Manager

The integrated File Manager provides browser-based project file management.

### Supported Operations

- Browse directories.
- Navigate folders.
- Create files.
- Create directories.
- Edit files.
- Save changes.
- Delete files.
- Download files.

The File Manager is designed to simplify project management without requiring a separate file management application.

### File Management Workflow

1. Open the Web Management Panel.
2. Navigate to File Manager.
3. Select a hosting instance.
4. Browse the project directory.
5. Select a file or directory.
6. Perform the required operation.

---

## Code Editor

The built-in Code Editor provides an interface for editing project files through the Hosting Panel.

### Capabilities

- Open files.
- Edit source code.
- Save file changes.
- Close the editor.
- Work with hosting project files.

### Editing Workflow

1. Open the File Manager.
2. Select a project file.
3. Open the file in the Code Editor.
4. Modify the source code.
5. Save the changes.
6. Return to the project directory.

---

## Startup Manager

Startup Manager provides configuration options for running hosting applications.

### Configuration

- Startup command.
- Runtime selection.
- Project execution settings.
- Application startup configuration.

Startup settings depend on the selected hosting environment.

---

## Custom Commands

LUNEX provides custom command management through its Hosting Panel.

Custom commands can be used to simplify frequently executed hosting operations.

Always review commands before executing them.

---

## System Utilities

LUNEX includes system utilities for managing and inspecting the Termux environment.

### Package Management

Update package repositories:

```bash
pkg update
```

Upgrade installed packages:

```bash
pkg upgrade -y
```

Install a package:

```bash
pkg install package-name
```

Search for packages:

```bash
pkg search package-name
```

### Storage Access

Enable Android shared storage access:

```bash
termux-setup-storage
```

Grant the requested Android storage permission when prompted.

### Environment Information

Check the current shell:

```bash
echo $SHELL
```

Check the current directory:

```bash
pwd
```

Check the user:

```bash
whoami
```

Check system information:

```bash
uname -a
```

---

## System Monitoring

LUNEX includes system utilities for checking the Android environment.

### Monitoring Information

- Device information.
- System information.
- Runtime environment.
- Available system resources.
- Hosting process information.

Access the monitoring interface:

```bash
lx monitor
```

---

## System Diagnostics

LUNEX includes diagnostic utilities to help identify environment and configuration problems.

### Diagnostic Areas

- Environment configuration.
- Required package availability.
- Runtime availability.
- Hosting configuration.
- System compatibility.

Run diagnostics using:

```bash
lx doctor
```

---

## Network Center

LUNEX provides network utilities for connectivity testing and troubleshooting.

### Ping Testing

```bash
ping -c 4 google.com
```

### DNS Lookup

```bash
pkg install dnsutils -y
```

```bash
nslookup google.com
```

### HTTP Testing

```bash
curl -I https://github.com
```

### SSH Client

Install OpenSSH:

```bash
pkg install openssh -y
```

Connect to a remote server:

```bash
ssh username@server-ip
```

---

## Updating LUNEX

Keep LUNEX Terminal updated to receive the latest improvements and fixes.

### Update Using CLI

```bash
lx update
```

### Update Requirements

- Active internet connection.
- GitHub repository accessibility.
- Sufficient storage space.
- Compatible Termux environment.

Allow the update process to finish before closing Termux.

---

## Troubleshooting

### 1. Command Not Found

If the `lunex` or `lx` command is unavailable:

```bash
command -v lunex
command -v lx
```

Check whether the installation completed successfully.

### 2. Installation Failed

Update Termux packages:

```bash
pkg update && pkg upgrade -y
```

Install the required download utility:

```bash
pkg install curl -y
```

Run the installation process again.

### 3. Hosting Server Cannot Start

Check the installed runtimes:

```bash
node --version
npm --version
python --version
php --version
```

Check the project startup command and review server logs.

### 4. File Access Problems

Enable Android shared storage access:

```bash
termux-setup-storage
```

Make sure the selected project directory is accessible by Termux.

### 5. Web Panel Cannot Be Accessed

Check:

- Whether the Hosting Panel process is running.
- Whether the configured port is available.
- Whether the browser uses the correct local address.
- Whether another application is using the same port.

### 6. Update Problems

Check internet connectivity and GitHub accessibility.

Make sure there is enough available storage before updating.

### 7. Node.js Problems

Check Node.js:

```bash
node --version
```

Check NPM:

```bash
npm --version
```

Reinstall Node.js if the runtime is missing:

```bash
pkg install nodejs-lts -y
```

### 8. Python Problems

Check Python:

```bash
python --version
```

Reinstall Python if necessary:

```bash
pkg install python -y
```

---

## Project Architecture

LUNEX uses a modular architecture to separate core functionality from individual modules.

The project contains separate areas for core functionality, developer utilities, hosting, networking, and the web management panel.

### Main Components

| Component | Purpose |
|---|---|
| Core | Main terminal environment |
| Developer | Development utilities |
| Package | Package management |
| Network | Network utilities |
| Hosting | Hosting management |
| Hosting Panel | Browser-based management |

### Directory Structure

```text
LUNEX-TERMUX/
│
├── install.sh
│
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
```

Directory structure is representative; additional modules and files may exist.

---

## Security

LUNEX Terminal is designed to operate within the Android Termux environment.

Users should follow basic security practices:

- Only install software from trusted sources.
- Review custom commands before executing them.
- Protect hosting configuration files.
- Avoid exposing local management panels to untrusted networks.
- Keep project dependencies updated.
- Back up important project files.
- Avoid sharing sensitive environment variables.
- Use trusted SSH connections.

---

## Performance & Optimization

For a better experience when using LUNEX Terminal:

- Keep Termux packages updated.
- Remove unnecessary temporary files.
- Avoid running too many hosting processes simultaneously.
- Monitor available device storage.
- Stop unused hosting instances.
- Keep development dependencies updated.
- Avoid unnecessary background processes.

---

## Development Roadmap

LUNEX is continuously evolving.

### Core Development

| Feature | Status |
|---|---|
| Core System | Available |
| TUI + CLI | Available |
| Developer Center | Available |
| Package Center | Available |
| Network Center | Available |
| System Diagnostics | Available |

### Hosting Development

| Feature | Status |
|---|---|
| Hosting Management | Available |
| Hosting Panel | In Development |
| Server Management | In Development |
| File Manager | In Development |
| Code Editor | In Development |
| Startup Manager | In Development |
| Advanced Monitoring | Planned |

### Future Improvements

| Feature | Status |
|---|---|
| Database Manager | Planned |
| Backup & Restore | Planned |
| Plugin Manager | Planned |
| Theme Engine | Planned |
| Advanced Security | Planned |
| Expanded Runtime Support | Planned |
| Performance Optimization | Planned |

---

## Version Information

**Current Development Version:** `v1.1.0-dev`

**Previous Milestone:** `v1.0.0`

This development version focuses on expanding the hosting environment, improving file management, developing the web panel, and strengthening the overall command interface.

### Version History

| Version | Description |
|---|---|
| v1.0.0 | Initial development milestone |
| v1.1.0-dev | Hosting and management panel development |

Development features may change before a stable release.

---

## Compatibility

LUNEX is designed for the original Termux environment.

### Platform Requirements

- Android-based Linux environment.
- Bash shell.
- Termux package ecosystem.
- Internet connection for installation and updates.
- No root privileges required.

---

## Contributing

Contributions, suggestions, and bug reports are welcome.

### How to Contribute

1. Fork the repository.
2. Create a development branch.
3. Make your changes.
4. Test your changes in Termux.
5. Submit a Pull Request.

Please ensure that changes remain compatible with the Termux environment.

---

## Support & Bug Reports

If you encounter problems or want to suggest improvements, open an issue in the GitHub repository.

**GitHub Issues:**

https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX/issues

When reporting a bug, include:

- LUNEX version.
- Android version.
- Termux environment information.
- Steps to reproduce the issue.
- Relevant error messages.

---

## Repository

**GitHub:**

https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX

**Source Code:**

https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX

**Issue Tracker:**

https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX/issues

---

## License

LUNEX TERMINAL is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

<div align="center">

# LUNEX TERMINAL

**Built for Developers. Designed for Android.**

*Powering your Android terminal experience.*

</div>
