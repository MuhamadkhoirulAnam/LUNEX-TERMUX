::: {align="center"}
# LUNEX TERMINAL

### A Modular Terminal Environment for Android

Build • Run • Innovate

![Version](https://img.shields.io/badge/version-1.1.0--dev-blue?style=for-the-badge)
![Platform](https://img.shields.io/badge/platform-Android-green?style=for-the-badge)
![Environment](https://img.shields.io/badge/environment-Termux-black?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-yellow?style=for-the-badge)

[Repository](https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX)
:::

![LUNEX-TERMUX](assets/dashboard.png)

------------------------------------------------------------------------

## About

**LUNEX TERMINAL** is a modular terminal environment built for Android
using Termux.

It combines development utilities, hosting management, system tools, and
an expandable module architecture into one organized environment.

LUNEX aims to make Android a practical development environment directly
from your phone.

## Features

### Terminal Environment

-   Hybrid CLI and TUI interface.
-   Modular command system.
-   Environment setup.
-   System diagnostics.
-   Development utilities.

### Hosting Center

-   Python server management.
-   PHP server management.
-   Node.js server management.
-   Server process control.
-   Server logs.

### Hosting Panel

-   Web-based management dashboard.
-   File Manager.
-   Code Editor.
-   Server management.
-   Resource monitoring.

### Local AI

-   Experimental local AI integration.
-   llama.cpp runtime.
-   GGUF model support.
-   Local inference on supported Android devices.
-   Optional installation.

> Local AI is an optional feature and requires additional storage,
> memory, and processing resources.

## Requirements

-   Android device.
-   Termux.
-   Internet connection for installation.
-   Additional dependencies depending on enabled modules.

## Installation

Clone the repository:

``` bash
git clone https://github.com/MuhamadkhoirulAnam/LUNEX-TERMUX.git
cd LUNEX-TERMUX
```

Run the installer:

``` bash
bash install.sh
```

## Quick Start

Open LUNEX:

``` bash
lx
```

### Main Commands

  Command         Description
  --------------- --------------------
  `lx`            Open dashboard
  `lx help`       Command reference
  `lx setup`      Setup environment
  `lx info`       Device information
  `lx monitor`    System monitor
  `lx doctor`     System diagnostics
  `lx dev`        Developer Center
  `lx packages`   Package Center
  `lx network`    Network Center
  `lx hosting`    Hosting Center
  `lx update`     Update LUNEX

## Hosting Examples

### Python

``` bash
lx hosting start python 8080 ./project
```

### PHP

``` bash
lx hosting start php 8000 ./project
```

### Node.js

``` bash
lx hosting start node 3000 ./project index.js
```

### Hosting Panel

``` bash
lx hosting panel
```

## Local AI

LUNEX includes an optional Local AI module.

Available commands:

``` bash
lx hosting ai install
lx hosting ai status
lx hosting ai start
lx hosting ai stop
lx hosting ai model
lx hosting ai logs
lx hosting ai uninstall
```

Local AI uses llama.cpp and GGUF models.

Performance depends on device hardware, available memory, and model
size.

## Project Structure

``` text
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

## Development Status

LUNEX TERMINAL is actively under development.

Features, commands, and internal architecture may change between
versions.

Some modules may be experimental and device-dependent.

## Roadmap

-   [ ] Improve terminal interface.
-   [ ] Expand Hosting Panel.
-   [ ] Improve resource monitoring.
-   [ ] Expand Local AI integration.
-   [ ] Improve installation reliability.
-   [ ] Improve documentation.
-   [ ] Build an open-source community.

## Contributing

Contributions are welcome!

You can help by:

-   Reporting bugs.
-   Suggesting new features.
-   Improving documentation.
-   Submitting code improvements.
-   Testing LUNEX on different Android devices.

### Contribution Steps

1.  Fork this repository.
2.  Create a new branch.
3.  Make your changes.
4.  Test your changes.
5.  Submit a Pull Request.

## License

LUNEX TERMINAL is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

------------------------------------------------------------------------

::: {align="center"}
**LUNEX TERMINAL**

Built for developers on Android.

**Build • Run • Innovate**
:::
