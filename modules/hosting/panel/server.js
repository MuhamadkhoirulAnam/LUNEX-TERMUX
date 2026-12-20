
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../../..');
const HOSTING_FILE = path.join(ROOT, 'modules/hosting/hosting.sh');
const PUBLIC_DIR = path.join(__dirname, 'public');

const HOME_DIR = path.resolve(os.homedir());
const SHARED_DIR = path.join(HOME_DIR, 'storage/shared');

const DATA_DIR = path.join(HOME_DIR, '.local/share/lunex/hosting');
const INSTANCES_DIR = path.join(DATA_DIR, 'instances');
const LOGS_DIR = path.join(DATA_DIR, 'logs');
const COMMANDS_DIR = path.join(DATA_DIR, 'commands');

const HOST = '127.0.0.1';
const PORT = 8080;
const VERSION = '2.4.0';

const MAX_BODY = 1024 * 1024;
const MAX_FILE = 512 * 1024;
const MAX_UPLOAD = 100 * 1024 * 1024;
const MAX_UPLOAD_FILES = 100;

const COMMAND_TIMEOUT = 120000;
const MAX_COMMAND_OUTPUT = 1024 * 1024;
const MAX_COMMANDS = 50;

for (const dir of [
    INSTANCES_DIR,
    LOGS_DIR,
    COMMANDS_DIR
]) {
    fs.mkdirSync(dir, { recursive: true });
}

// ==========================================================
// UTILITIES
// ==========================================================

function readFile(file) {
    try {
        return fs.readFileSync(file, 'utf8').trim();
    } catch {
        return '';
    }
}

function writeFile(file, value) {
    fs.writeFileSync(file, String(value), 'utf8');
}

function safeId(id) {
    return typeof id === 'string' &&
        /^[a-zA-Z0-9_-]+$/.test(id);
}

function validPort(port) {
    const number = Number(port);

    return Number.isInteger(number) &&
        number >= 1 &&
        number <= 65535;
}

function instanceFile(id, extension) {
    if (!safeId(id)) {
        throw new Error('Invalid server ID.');
    }

    return path.join(INSTANCES_DIR, `${id}.${extension}`);
}

function readJSONFile(file, fallback) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return fallback;
    }
}

function getInstance(id) {
    if (!safeId(id)) return null;

    const directory = readFile(instanceFile(id, 'directory'));
    const type = readFile(instanceFile(id, 'type'));
    const port = readFile(instanceFile(id, 'port'));

    if (
        !directory ||
        !type ||
        !port ||
        !['python', 'php', 'node'].includes(type) ||
        !validPort(port) ||
        !fs.existsSync(directory) ||
        !fs.statSync(directory).isDirectory()
    ) {
        return null;
    }

    return {
        id,
        name: readFile(instanceFile(id, 'name')) || id,
        pid: readFile(instanceFile(id, 'pid')),
        signature: readFile(instanceFile(id, 'signature')),
        type,
        port,
        directory: path.resolve(directory),
        entry: readFile(instanceFile(id, 'entry')),
        startupCommand: readFile(instanceFile(id, 'startup-command')),
        installCommand: readFile(instanceFile(id, 'install-command')),
        environment: readJSONFile(
            instanceFile(id, 'environment.json'),
            {}
        )
    };
}

function isRunning(id) {
    const instance = getInstance(id);

    if (!instance || !/^\d+$/.test(instance.pid)) {
        return false;
    }

    try {
        process.kill(Number(instance.pid), 0);

        const cmdline = fs.readFileSync(
            `/proc/${instance.pid}/cmdline`,
            'utf8'
        ).replace(/\0/g, ' ');

        return Boolean(
            instance.signature &&
            cmdline.includes(instance.signature)
        );
    } catch {
        return false;
    }
}

function getServers() {
    let files = [];

    try {
        files = fs.readdirSync(INSTANCES_DIR);
    } catch {}

    return files
        .filter(file => file.endsWith('.type'))
        .map(file => {
            const id = file.slice(0, -5);
            const instance = getInstance(id);

            if (!instance) return null;

            return {
                ...instance,
                status: isRunning(id) ? 'running' : 'stopped'
            };
        })
        .filter(Boolean)
        .sort((a, b) => a.id.localeCompare(b.id));
}

function sendJSON(res, status, data) {
    if (res.headersSent) return;

    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer'
    });

    res.end(JSON.stringify(data));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        let size = 0;
        let rejected = false;

        req.on('data', chunk => {
            if (rejected) return;

            size += chunk.length;

            if (size > MAX_BODY) {
                rejected = true;
                req.resume();
                reject(new Error('Request body is too large.'));
                return;
            }

            body += chunk;
        });

        req.on('end', () => {
            if (rejected) return;

            try {
                resolve(JSON.parse(body || '{}'));
            } catch {
                reject(new Error('Invalid JSON format.'));
            }
        });

        req.on('error', error => {
            if (!rejected) reject(error);
        });
    });
}

function runHosting(action, args = []) {
    const scripts = {
        start: 'source "$1" || exit 1; if [ "$#" -ge 6 ]; then hosting_start "$2" "$3" "$4" "$5" "$6"; else hosting_start "$2" "$3" "$4" "$5"; fi',
        stop: 'source "$1" || exit 1; hosting_stop "$2"',
        restart: 'source "$1" || exit 1; hosting_restart "$2"'
    };

    if (!scripts[action]) {
        return {
            success: false,
            output: 'Invalid action.'
        };
    }

    const result = spawnSync(
        'bash',
        [
            '-c',
            scripts[action],
            'lunex-panel',
            HOSTING_FILE,
            ...args.map(String)
        ],
        {
            encoding: 'utf8',
            timeout: 30000,
            maxBuffer: MAX_COMMAND_OUTPUT,
            env: process.env
        }
    );

    return {
        success: result.status === 0 && !result.error,
        output: (
            (result.stdout || '') +
            (result.stderr || '')
        ).slice(0, MAX_COMMAND_OUTPUT),
        error: result.error ? result.error.message : ''
    };
}

// ==========================================================
// INSTALL COMMAND
// ==========================================================

function runInstall(id) {
    if (!safeId(id)) {
        return {
            success: false,
            output: 'Invalid server ID.'
        };
    }

    const instance = getInstance(id);

    if (!instance) {
        return {
            success: false,
            output: 'Server not found.'
        };
    }

    if (isRunning(id)) {
        return {
            success: false,
            output: 'Stop the server before running the install command.'
        };
    }

    if (!instance.installCommand) {
        return {
            success: false,
            output: 'No Install Command configured.'
        };
    }

    if (!fs.existsSync(HOSTING_FILE)) {
        return {
            success: false,
            output: 'Hosting script not found.'
        };
    }

    const result = spawnSync(
        'bash',
        [
            '-c',
            'source "$1" || exit 1; hosting_install "$2"',
            'lunex-install',
            HOSTING_FILE,
            id
        ],
        {
            encoding: 'utf8',
            timeout: COMMAND_TIMEOUT,
            maxBuffer: MAX_COMMAND_OUTPUT,
            env: process.env
        }
    );

    const output = (
        (result.stdout || '') +
        (result.stderr || '')
    ).slice(0, MAX_COMMAND_OUTPUT);

    return {
        success: !result.error && result.status === 0,
        id,
        output: output || '(No output)',
        exitCode: result.status,
        error: result.error ? result.error.message : ''
    };
}

// ==========================================================
// DIRECTORY BROWSER
// ==========================================================

function getAllowedRoots() {
    const roots = [HOME_DIR];

    try {
        if (fs.existsSync(SHARED_DIR)) {
            roots.push(fs.realpathSync(SHARED_DIR));
        }
    } catch {}

    return [...new Set(roots)];
}

function isInsideRoot(target, root) {
    const relative = path.relative(root, target);

    return relative === '' ||
        (
            relative !== '..' &&
            !relative.startsWith('..' + path.sep) &&
            !path.isAbsolute(relative)
        );
}

function expandDirectory(input) {
    let value = String(input || '').trim();

    if (!value || value === '~') {
        value = HOME_DIR;
    } else if (value.startsWith('~/')) {
        value = path.join(HOME_DIR, value.slice(2));
    }

    return path.resolve(value);
}

function validateBrowserDirectory(input, allowMissing = false) {
    const requested = expandDirectory(input);
    const roots = getAllowedRoots();

    let existing = requested;

    while (!fs.existsSync(existing)) {
        const parent = path.dirname(existing);

        if (parent === existing) {
            throw new Error('Directory does not exist.');
        }

        existing = parent;
    }

    const realExisting = fs.realpathSync(existing);

    const allowed = roots.some(root => {
        let realRoot;

        try {
            realRoot = fs.realpathSync(root);
        } catch {
            return false;
        }

        return isInsideRoot(realExisting, realRoot);
    });

    if (!allowed) {
        throw new Error(
            'Access denied. Only Termux Home and Android Shared Storage are allowed.'
        );
    }

    if (!allowMissing && !fs.existsSync(requested)) {
        throw new Error('Directory does not exist.');
    }

    if (fs.existsSync(requested)) {
        const realRequested = fs.realpathSync(requested);

        const valid = roots.some(root => {
            try {
                return isInsideRoot(
                    realRequested,
                    fs.realpathSync(root)
                );
            } catch {
                return false;
            }
        });

        if (!valid) {
            throw new Error('Directory is outside allowed locations.');
        }

        if (!fs.statSync(realRequested).isDirectory()) {
            throw new Error('Selected path is not a directory.');
        }

        return realRequested;
    }

    return requested;
}

function listDirectories(input) {
    const directory = validateBrowserDirectory(input || HOME_DIR);

    const parent = path.dirname(directory);
    const directories = [];

    for (const item of fs.readdirSync(directory, {
        withFileTypes: true
    })) {
        if (!item.isDirectory() && !item.isSymbolicLink()) {
            continue;
        }

        const fullPath = path.join(directory, item.name);

        try {
            const realPath = fs.realpathSync(fullPath);

            const allowed = getAllowedRoots().some(root => {
                try {
                    return isInsideRoot(
                        realPath,
                        fs.realpathSync(root)
                    );
                } catch {
                    return false;
                }
            });

            if (!allowed || !fs.statSync(realPath).isDirectory()) {
                continue;
            }

            directories.push({
                name: item.name,
                path: realPath
            });
        } catch {}
    }

    directories.sort((a, b) => a.name.localeCompare(b.name));

    return {
        current: directory,
        parent: directory === HOME_DIR ? null : parent,
        directories
    };
}

function createServerDirectory(input) {
    const requested = validateBrowserDirectory(input || HOME_DIR, true);

    fs.mkdirSync(requested, { recursive: true });

    return validateBrowserDirectory(requested);
}

// ==========================================================
// CUSTOM COMMANDS
// ==========================================================

function commandsFile(id) {
    if (!safeId(id)) {
        throw new Error('Invalid server ID.');
    }

    return path.join(COMMANDS_DIR, `${id}.json`);
}

function getCustomCommands(id) {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server not found.');
    }

    const commands = readJSONFile(commandsFile(id), []);

    if (!Array.isArray(commands)) return [];

    return commands;
}

function saveCustomCommands(id, input) {
    if (!getInstance(id)) {
        throw new Error('Server not found.');
    }

    if (!Array.isArray(input) || input.length > MAX_COMMANDS) {
        throw new Error(`Maximum ${MAX_COMMANDS} custom commands allowed.`);
    }

    const commands = input.map(item => {
        if (!item || typeof item !== 'object') {
            throw new Error('Invalid command data.');
        }

        const name = String(item.name || '').trim();
        const command = String(item.command || '').trim();
        const description = String(item.description || '').trim();

        if (!name || name.length > 60) {
            throw new Error('Command name must be 1–60 characters.');
        }

        if (!command || command.length > 4000) {
            throw new Error('Command must be 1–4000 characters.');
        }

        if (description.length > 250) {
            throw new Error('Description is too long.');
        }

        const idValue = /^[a-f0-9-]{36}$/i.test(String(item.id || ''))
            ? String(item.id)
            : crypto.randomUUID();

        return {
            id: idValue,
            name,
            command,
            description
        };
    });

    const ids = new Set();

    for (const command of commands) {
        if (ids.has(command.id)) {
            throw new Error('Duplicate command ID.');
        }

        ids.add(command.id);
    }

    fs.writeFileSync(
        commandsFile(id),
        JSON.stringify(commands, null, 2),
        'utf8'
    );

    return commands;
}

function runCustomCommand(id, commandId) {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server not found.');
    }

    const commands = getCustomCommands(id);
    const command = commands.find(item => item.id === commandId);

    if (!command) {
        throw new Error('Custom command not found.');
    }

    if (!fs.existsSync(instance.directory)) {
        throw new Error('Server directory does not exist.');
    }

    const result = spawnSync(
        'bash',
        ['-c', command.command],
        {
            cwd: instance.directory,
            encoding: 'utf8',
            timeout: COMMAND_TIMEOUT,
            maxBuffer: MAX_COMMAND_OUTPUT,
            env: process.env
        }
    );

    const output = (
        (result.stdout || '') +
        (result.stderr || '')
    ).slice(0, MAX_COMMAND_OUTPUT);

    return {
        success: !result.error && result.status === 0,
        command: command.name,
        output: output || '(No output)',
        exitCode: result.status,
        error: result.error ? result.error.message : ''
    };
}

// ==========================================================
// FILE MANAGER
// ==========================================================

function getSafePath(id, relativePath = '') {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server not found.');
    }

    const base = fs.realpathSync(instance.directory);
    const requested = path.resolve(base, String(relativePath || '.'));

    if (
        requested !== base &&
        !requested.startsWith(base + path.sep)
    ) {
        throw new Error('Directory access denied.');
    }

    let existing = requested;

    while (!fs.existsSync(existing)) {
        const parent = path.dirname(existing);

        if (parent === existing) {
            throw new Error('Invalid path.');
        }

        existing = parent;
    }

    const realExisting = fs.realpathSync(existing);

    if (
        realExisting !== base &&
        !realExisting.startsWith(base + path.sep)
    ) {
        throw new Error('Symlink outside server directory is not allowed.');
    }

    if (fs.existsSync(requested)) {
        const realRequested = fs.realpathSync(requested);

        if (
            realRequested !== base &&
            !realRequested.startsWith(base + path.sep)
        ) {
            throw new Error('Symlink outside server directory is not allowed.');
        }
    }

    return requested;
}

function validateItemName(name) {
    if (
        typeof name !== 'string' ||
        !name.trim() ||
        name === '.' ||
        name === '..' ||
        name.includes('/') ||
        name.includes('\\') ||
        name.includes('\0')
    ) {
        throw new Error('Invalid file or folder name.');
    }

    return name.trim();
}

function listFiles(id, relativePath = '') {
    const directory = getSafePath(id, relativePath);

    if (!fs.statSync(directory).isDirectory()) {
        throw new Error('Path is not a directory.');
    }

    return fs.readdirSync(directory, {
        withFileTypes: true
    }).map(item => {
        const fullPath = path.join(directory, item.name);

        let stats = null;

        try {
            stats = fs.lstatSync(fullPath);
        } catch {}

        return {
            name: item.name,
            type: item.isDirectory() ? 'directory' :
                item.isSymbolicLink() ? 'symlink' : 'file',
            size: stats ? stats.size : 0,
            modified: stats ? stats.mtime.toISOString() : null
        };
    }).sort((a, b) => {
        if (a.type === 'directory' && b.type !== 'directory') return -1;
        if (b.type === 'directory' && a.type !== 'directory') return 1;

        return a.name.localeCompare(b.name);
    });
}

// ==========================================================
// UPLOAD FILE
// ==========================================================

function readRawBody(req, limit = MAX_UPLOAD) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        let settled = false;

        req.on('data', chunk => {
            if (settled) return;

            size += chunk.length;

            if (size > limit) {
                settled = true;
                chunks.length = 0;
                req.resume();

                reject(new Error('Upload exceeds the 100 MB limit.'));
                return;
            }

            chunks.push(chunk);
        });

        req.on('end', () => {
            if (!settled) {
                resolve(Buffer.concat(chunks));
            }
        });

        req.on('error', error => {
            if (!settled) {
                settled = true;
                reject(error);
            }
        });
    });
}

function parseMultipart(buffer, contentType) {
    const match = String(contentType || '').match(
        /boundary=(?:"([^"]+)"|([^;]+))/i
    );

    const boundary = match && (match[1] || match[2]).trim();

    if (!boundary) {
        throw new Error('Multipart boundary not found.');
    }

    const delimiter = Buffer.from('--' + boundary);
    const separator = Buffer.from('\r\n\r\n');

    const files = [];
    let cursor = 0;

    while (cursor < buffer.length) {
        let start = buffer.indexOf(delimiter, cursor);

        if (start === -1) break;

        start += delimiter.length;

        if (buffer.slice(start, start + 2).toString() === '--') {
            break;
        }

        if (buffer.slice(start, start + 2).toString() === '\r\n') {
            start += 2;
        }

        const headerEnd = buffer.indexOf(separator, start);

        if (headerEnd === -1) break;

        const headers = buffer
            .slice(start, headerEnd)
            .toString('utf8');

        const nextBoundary = buffer.indexOf(
            Buffer.concat([
                Buffer.from('\r\n'),
                delimiter
            ]),
            headerEnd + separator.length
        );

        if (nextBoundary === -1) break;

        const disposition = headers.match(
            /content-disposition:\s*form-data;([^\r\n]+)/i
        );

        if (disposition) {
            const field = disposition[1].match(
                /(?:^|;)\s*name="([^"]*)"/i
            );

            const filename = disposition[1].match(
                /(?:^|;)\s*filename="([^"]*)"/i
            );

            if (
                field &&
                field[1] === 'files' &&
                filename &&
                filename[1]
            ) {
                let originalName = filename[1].replace(/\\/g, '/');
                originalName = originalName.split('/').pop();

                const name = validateItemName(originalName);
                const dataStart = headerEnd + separator.length;

                files.push({
                    name,
                    data: buffer.slice(dataStart, nextBoundary)
                });

                if (files.length > MAX_UPLOAD_FILES) {
                    throw new Error(
                        `Maximum ${MAX_UPLOAD_FILES} files per upload.`
                    );
                }
            }
        }

        cursor = nextBoundary + 2;
    }

    if (!files.length) {
        throw new Error('No files selected for upload.');
    }

    return files;
}

async function uploadFiles(id, req, relativePath = '') {
    if (!safeId(id)) {
        throw new Error('Invalid server ID.');
    }

    const directory = getSafePath(id, relativePath);

    if (!fs.statSync(directory).isDirectory()) {
        throw new Error('Upload destination is not a directory.');
    }

    const contentType = req.headers['content-type'] || '';

    if (!/^multipart\/form-data\b/i.test(contentType)) {
        throw new Error('Upload must use multipart/form-data.');
    }

    const buffer = await readRawBody(req);
    const files = parseMultipart(buffer, contentType);

    const destinations = [];
    const names = new Set();

    for (const file of files) {
        if (names.has(file.name)) {
            throw new Error('Duplicate filename: ' + file.name);
        }

        names.add(file.name);

        const target = getSafePath(
            id,
            path.join(relativePath || '', file.name)
        );

        if (fs.existsSync(target)) {
            throw new Error(
                `File "${file.name}" already exists. Existing files are not overwritten.`
            );
        }

        destinations.push({
            ...file,
            target
        });
    }

    let uploaded = 0;

    try {
        for (const file of destinations) {
            fs.writeFileSync(file.target, file.data, {
                flag: 'wx',
                mode: 0o644
            });

            uploaded++;
        }
    } catch (error) {
        for (const file of destinations.slice(0, uploaded)) {
            try {
                fs.unlinkSync(file.target);
            } catch {}
        }

        throw new Error('Upload failed: ' + error.message);
    }

    return {
        success: true,
        count: uploaded,
        files: destinations.map(file => file.name),
        message: `${uploaded} file(s) uploaded successfully.`
    };
}

// ==========================================================
// EXTRACT ZIP
// ==========================================================

function extractZip(id, relativePath, archiveName) {
    const name = validateItemName(archiveName);

    if (!/\.zip$/i.test(name)) {
        throw new Error('Selected file is not a ZIP archive.');
    }

    const directory = getSafePath(id, relativePath);

    if (!fs.statSync(directory).isDirectory()) {
        throw new Error('Invalid extraction destination.');
    }

    const archive = getSafePath(
        id,
        path.join(relativePath || '', name)
    );

    if (!fs.existsSync(archive)) {
        throw new Error('ZIP archive not found.');
    }

    const archiveStats = fs.lstatSync(archive);

    if (
        archiveStats.isSymbolicLink() ||
        !archiveStats.isFile()
    ) {
        throw new Error('ZIP archive must be a regular file.');
    }

    const pythonScript = [
        'import sys, stat, zipfile',
        'from pathlib import Path',
        '',
        'archive = Path(sys.argv[1]).resolve()',
        'destination = Path(sys.argv[2]).resolve()',
        'max_total = 500 * 1024 * 1024',
        'total = 0',
        '',
        'if not zipfile.is_zipfile(archive):',
        '    raise SystemExit("Invalid or corrupted ZIP archive.")',
        '',
        'with zipfile.ZipFile(archive, "r") as zf:',
        '    entries = zf.infolist()',
        '    if len(entries) > 10000:',
        '        raise SystemExit("Archive contains too many items.")',
        '',
        '    checked = []',
        '    for item in entries:',
        '        raw = item.filename.replace("\\\\", "/")',
        '        is_dir = item.is_dir() or raw.endswith("/")',
        '        raw = raw.rstrip("/") if is_dir else raw',
        '        parts = raw.split("/")',
        '',
        '        if not raw or raw.startswith("/") or any(p in ("", ".", "..") for p in parts):',
        '            raise SystemExit("Unsafe archive path detected.")',
        '        if ":" in parts[0]:',
        '            raise SystemExit("Absolute archive paths are not allowed.")',
        '',
        '        mode = (item.external_attr >> 16) & 0xFFFF',
        '        if stat.S_ISLNK(mode):',
        '            raise SystemExit("Symbolic links are not allowed.")',
        '',
        '        total += item.file_size',
        '        if total > max_total:',
        '            raise SystemExit("Extracted size exceeds 500 MB.")',
        '',
        '        target = destination.joinpath(*parts)',
        '        resolved = target.resolve()',
        '        if resolved != destination and destination not in resolved.parents:',
        '            raise SystemExit("Archive path escapes destination.")',
        '',
        '        checked.append((item, target, is_dir))',
        '',
        '    for item, target, is_dir in checked:',
        '        if is_dir:',
        '            target.mkdir(parents=True, exist_ok=True)',
        '            continue',
        '',
        '        target.parent.mkdir(parents=True, exist_ok=True)',
        '        parent = target.parent.resolve()',
        '        if parent != destination and destination not in parent.parents:',
        '            raise SystemExit("Unsafe extraction directory.")',
        '',
        '        with zf.open(item, "r") as source, open(target, "xb") as output:',
        '            while True:',
        '                chunk = source.read(1024 * 1024)',
        '                if not chunk:',
        '                    break',
        '                output.write(chunk)',
        '',
        'print("EXTRACT_OK")'
    ].join('\n');

    let result = spawnSync(
        'python',
        ['-c', pythonScript, archive, directory],
        {
            encoding: 'utf8',
            timeout: 120000,
            maxBuffer: 1024 * 1024
        }
    );

    if (result.error && result.error.code === 'ENOENT') {
        result = spawnSync(
            'python3',
            ['-c', pythonScript, archive, directory],
            {
                encoding: 'utf8',
                timeout: 120000,
                maxBuffer: 1024 * 1024
            }
        );
    }

    if (result.error) {
        throw new Error(
            'Python is not installed. Run: pkg install python'
        );
    }

    if (result.status !== 0) {
        throw new Error(
            (
                result.stderr ||
                result.stdout ||
                'ZIP extraction failed.'
            ).trim().slice(0, 1000)
        );
    }

    return {
        success: true,
        message: `ZIP "${name}" extracted successfully.`,
        output: (result.stdout || '').trim()
    };
}

// ==========================================================
// FILE ACTIONS
// ==========================================================

function handleFileAction(id, body) {
    const relativePath = String(body.path || '');
    const action = body.action;

    const base = getSafePath(id, '');

    if (action === 'extract') {
        return extractZip(id, relativePath, body.name);
    }

    if (action === 'create') {
        const name = validateItemName(body.name);
        const directory = getSafePath(id, relativePath);

        if (!fs.statSync(directory).isDirectory()) {
            throw new Error('Destination is not a directory.');
        }

        const target = getSafePath(
            id,
            path.join(relativePath, name)
        );

        if (fs.existsSync(target)) {
            throw new Error('File already exists.');
        }

        fs.writeFileSync(target, '', { flag: 'wx' });

        return {
            success: true,
            message: 'File created successfully.'
        };
    }

    if (action === 'mkdir') {
        const name = validateItemName(body.name);
        const directory = getSafePath(id, relativePath);

        if (!fs.statSync(directory).isDirectory()) {
            throw new Error('Destination is not a directory.');
        }

        const target = getSafePath(
            id,
            path.join(relativePath, name)
        );

        if (fs.existsSync(target)) {
            throw new Error('Folder already exists.');
        }

        fs.mkdirSync(target);

        return {
            success: true,
            message: 'Folder created successfully.'
        };
    }

    if (action === 'save') {
        const target = getSafePath(id, relativePath);

        if (!fs.existsSync(target)) {
            throw new Error('File not found.');
        }

        const stats = fs.lstatSync(target);

        if (stats.isSymbolicLink() || !stats.isFile()) {
            throw new Error('Target is not a regular file.');
        }

        if (
            typeof body.content !== 'string' ||
            Buffer.byteLength(body.content, 'utf8') > MAX_FILE
        ) {
            throw new Error('File content is invalid or too large.');
        }

        fs.writeFileSync(target, body.content, 'utf8');

        return {
            success: true,
            message: 'File saved successfully.'
        };
    }

    if (action === 'rename') {
        const newName = validateItemName(body.name);
        const oldPath = getSafePath(id, relativePath);

        if (oldPath === base) {
            throw new Error('Cannot rename the server root directory.');
        }

        if (!fs.existsSync(oldPath)) {
            throw new Error('Item to rename was not found.');
        }

        const oldStats = fs.lstatSync(oldPath);

        if (oldStats.isSymbolicLink()) {
            throw new Error('Renaming symbolic links is not allowed.');
        }

        const parentRelative = path.posix.dirname(
            relativePath.replace(/\\/g, '/')
        );

        const parent = getSafePath(
            id,
            parentRelative === '.' ? '' : parentRelative
        );

        if (!fs.statSync(parent).isDirectory()) {
            throw new Error('Invalid destination directory.');
        }

        const newPath = getSafePath(
            id,
            path.join(
                parentRelative === '.' ? '' : parentRelative,
                newName
            )
        );

        if (oldPath === newPath) {
            throw new Error('Filename has not changed.');
        }

        if (fs.existsSync(newPath)) {
            throw new Error('Destination name is already in use.');
        }

        fs.renameSync(oldPath, newPath);

        return {
            success: true,
            message: 'Item renamed successfully.'
        };
    }

    if (action === 'delete') {
        const target = getSafePath(id, relativePath);

        if (target === base) {
            throw new Error('Cannot delete the server root directory.');
        }

        if (!fs.existsSync(target)) {
            throw new Error('File or folder not found.');
        }

        const stats = fs.lstatSync(target);

        if (stats.isSymbolicLink()) {
            throw new Error('Deleting symbolic links is not allowed.');
        }

        fs.rmSync(target, {
            recursive: true,
            force: false
        });

        return {
            success: true,
            message: 'Item deleted successfully.'
        };
    }

    throw new Error('Unknown File Manager action.');
}

// ==========================================================
// RESOURCE MONITOR
// ==========================================================

function getMemory() {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;

    return {
        total,
        free,
        used,
        usage: total
            ? Number((used / total * 100).toFixed(2))
            : 0
    };
}

function getCPU() {
    const cpus = os.cpus();

    let total = 0;
    let idle = 0;

    for (const cpu of cpus) {
        const times = cpu.times;

        idle += times.idle;

        total +=
            times.user +
            times.nice +
            times.sys +
            times.idle +
            times.irq;
    }

    return {
        cores: cpus.length,
        total,
        idle
    };
}

let previousCPU = getCPU();

function getCPUUsage() {
    const current = getCPU();

    const total = current.total - previousCPU.total;
    const idle = current.idle - previousCPU.idle;

    previousCPU = current;

    if (total <= 0) return 0;

    return Number(((1 - idle / total) * 100).toFixed(2));
}

function getDisk() {
    const result = spawnSync(
        'df',
        ['-k', HOME_DIR],
        {
            encoding: 'utf8',
            timeout: 5000
        }
    );

    if (result.status !== 0) {
        return null;
    }

    const lines = result.stdout.trim().split('\n');

    if (lines.length < 2) return null;

    const columns = lines[lines.length - 1].trim().split(/\s+/);

    const total = Number(columns[1]) * 1024;
    const used = Number(columns[2]) * 1024;
    const available = Number(columns[3]) * 1024;

    if (
        !Number.isFinite(total) ||
        !Number.isFinite(used) ||
        !Number.isFinite(available)
    ) {
        return null;
    }

    return {
        total,
        used,
        available,
        usage: total
            ? Number((used / total * 100).toFixed(2))
            : 0
    };
}

function getResources() {
    const memory = getMemory();
    const disk = getDisk();
    const cpus = os.cpus();

    return {
        cpu: {
            usage: getCPUUsage(),
            cores: cpus.length,
            model: cpus[0]?.model || 'Unknown'
        },
        memory,
        disk,
        uptime: os.uptime(),
        loadAverage: os.loadavg(),
        platform: os.platform(),
        architecture: os.arch(),
        hostname: os.hostname()
    };
}

// ==========================================================
// CONSOLE
// ==========================================================

function getLogs(id) {
    if (!safeId(id)) {
        throw new Error('Invalid server ID.');
    }

    const file = path.join(LOGS_DIR, `${id}.log`);

    if (!fs.existsSync(file)) return '';

    return fs.readFileSync(file, 'utf8').slice(-50000);
}

function sendConsoleInput(id, input) {
    const instance = getInstance(id);

    if (!instance || !isRunning(id)) {
        throw new Error('Server is not running.');
    }

    if (typeof input !== 'string' || input.length > 4096) {
        throw new Error('Invalid Console input.');
    }

    const fifo = instanceFile(id, 'stdin');

    if (!fs.existsSync(fifo)) {
        throw new Error(
            'Interactive Console is not available. The server currently uses stdin /dev/null.'
        );
    }

    const stats = fs.lstatSync(fifo);

    if (!stats.isFIFO()) {
        throw new Error('Invalid Console channel.');
    }

    const result = spawnSync(
        'bash',
        [
            '-c',
            'printf "%s\\n" "$1" > "$2"',
            'lunex-console',
            input,
            fifo
        ],
        {
            encoding: 'utf8',
            timeout: 3000
        }
    );

    if (result.status !== 0) {
        throw new Error(
            result.stderr || 'Failed to send Console input.'
        );
    }

    return true;
}

// ==========================================================
// STARTUP CONFIGURATION
// ==========================================================

function getStartup(id) {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server not found.');
    }

    return {
        id,
        type: instance.type,
        port: instance.port,
        directory: instance.directory,
        entry: instance.entry,
        startupCommand: instance.startupCommand,
        installCommand: instance.installCommand,
        environment: instance.environment,
        running: isRunning(id)
    };
}

function validateEnvironment(input) {
    if (
        !input ||
        typeof input !== 'object' ||
        Array.isArray(input)
    ) {
        throw new Error('Environment variables must be an object.');
    }

    const result = {};

    for (const [key, value] of Object.entries(input)) {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
            throw new Error(`Invalid environment variable name: ${key}`);
        }

        if (
            typeof value !== 'string' &&
            typeof value !== 'number' &&
            typeof value !== 'boolean'
        ) {
            throw new Error(`Invalid value for environment variable: ${key}`);
        }

        result[key] = String(value);

        if (result[key].length > 4096) {
            throw new Error(`Environment variable is too long: ${key}`);
        }
    }

    if (Object.keys(result).length > 100) {
        throw new Error('Maximum 100 environment variables allowed.');
    }

    return result;
}

function updateStartup(id, body) {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server not found.');
    }

    if (isRunning(id)) {
        throw new Error('Stop the server before changing configuration.');
    }

    const type = body.type || instance.type;
    const port = String(body.port || instance.port);

    const directory = validateBrowserDirectory(
        body.directory || instance.directory
    );

    const entry = String(
        body.entry || instance.entry || 'index.js'
    );

    const startupCommand = String(
        body.startupCommand ?? instance.startupCommand ?? ''
    ).trim();

    const installCommand = String(
        body.installCommand ?? instance.installCommand ?? ''
    ).trim();

    const environment = validateEnvironment(
        body.environment ?? instance.environment ?? {}
    );

    if (!['python', 'php', 'node'].includes(type)) {
        throw new Error('Invalid server type.');
    }

    if (!validPort(port)) {
        throw new Error('Invalid port.');
    }

    if (startupCommand.length > 4000) {
        throw new Error('Startup command is too long.');
    }

        if (installCommand.length > 4000) {
        throw new Error('Install command is too long.');
    }

    if (
        type === 'node' &&
        (
            !entry ||
            entry.includes('/') ||
            entry.includes('\\') ||
            entry === '.' ||
            entry === '..'
        )
    ) {
        throw new Error('Invalid entry file.');
    }

    const newId = `${type}-${port}`;

    if (
        newId !== id &&
        fs.existsSync(instanceFile(newId, 'type'))
    ) {
        throw new Error('New server ID is already in use.');
    }

    const fields = {
        type,
        port,
        directory,
        entry,
        startupCommand,
        installCommand,
        environment
    };

    const serverName = readFile(instanceFile(id, 'name')) || id;

    const extensions = [
        'type',
        'port',
        'name',
        'directory',
        'entry',
        'startup-command',
        'install-command'
    ];

    const writeConfiguration = targetId => {
        writeFile(instanceFile(targetId, 'type'), type);
        writeFile(instanceFile(targetId, 'port'), port);
        writeFile(instanceFile(targetId, 'name'), serverName);
        writeFile(instanceFile(targetId, 'directory'), directory);
        writeFile(instanceFile(targetId, 'entry'), entry);
        writeFile(instanceFile(targetId, 'startup-command'), startupCommand);
        writeFile(instanceFile(targetId, 'install-command'), installCommand);

        fs.writeFileSync(
            instanceFile(targetId, 'environment.json'),
            JSON.stringify(environment, null, 2),
            'utf8'
        );
    };

    if (newId !== id) {
        writeConfiguration(newId);

        for (const extension of extensions) {
            try {
                fs.unlinkSync(instanceFile(id, extension));
            } catch {}
        }

        try {
            fs.unlinkSync(instanceFile(id, 'environment.json'));
        } catch {}

        try {
            fs.renameSync(
                commandsFile(id),
                commandsFile(newId)
            );
        } catch {}
    } else {
        writeConfiguration(id);
    }

    return {
        success: true,
        id: newId,
        configuration: fields,
        message: 'Configuration saved successfully.'
    };
}

// ==========================================================
// REMOVE SERVER FROM PANEL
// ==========================================================

function removeServerFromPanel(id) {
    if (!safeId(id)) {
        throw new Error('Invalid server ID.');
    }

    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server not found.');
    }

    if (isRunning(id)) {
        throw new Error(
            'Stop the server before removing it from the panel.'
        );
    }

    const extensions = [
        'type',
        'port',
        'directory',
        'entry',
        'pid',
        'signature',
        'stdin',
        'startup-command',
        'install-command',
        'environment.json'
    ];

    for (const extension of extensions) {
        const file = instanceFile(id, extension);

        try {
            if (fs.existsSync(file)) {
                const stats = fs.lstatSync(file);

                if (stats.isFile() || stats.isFIFO()) {
                    fs.unlinkSync(file);
                }
            }
        } catch (error) {
            throw new Error(
                `Failed to remove panel data ${extension}: ${error.message}`
            );
        }
    }

    try {
        fs.unlinkSync(commandsFile(id));
    } catch {}

    return {
        success: true,
        id,
        message:
            `Server ${id} removed from panel. Server files remain untouched.`
    };
}

// ==========================================================
// API HANDLER
// ==========================================================

async function handleAPI(req, res, url) {
    const pathname = url.pathname;

    // STATUS
    if (req.method === 'GET' && pathname === '/api/status') {
        const servers = getServers();

        return sendJSON(res, 200, {
            success: true,
            panel: 'LUNEX Hosting',
            version: VERSION,
            hostname: os.hostname(),
            platform: os.platform(),
            total: servers.length,
            running: servers.filter(s => s.status === 'running').length,
            stopped: servers.filter(s => s.status === 'stopped').length,
            servers
        });
    }

    // RESOURCES
    if (req.method === 'GET' && pathname === '/api/resources') {
        return sendJSON(res, 200, {
            success: true,
            resources: getResources()
        });
    }

    // DIRECTORY BROWSER
    if (req.method === 'GET' && pathname === '/api/directories') {
        const directory = url.searchParams.get('path') || HOME_DIR;

        return sendJSON(res, 200, {
            success: true,
            ...listDirectories(directory)
        });
    }

    // CUSTOM COMMAND LIST
    let match = pathname.match(
        /^\/api\/commands\/([a-zA-Z0-9_-]+)$/
    );

    if (req.method === 'GET' && match) {
        return sendJSON(res, 200, {
            success: true,
            id: match[1],
            commands: getCustomCommands(match[1])
        });
    }

    // LOGS
    match = pathname.match(
        /^\/api\/logs\/([a-zA-Z0-9_-]+)$/
    );

    if (req.method === 'GET' && match) {
        const id = match[1];

        return sendJSON(res, 200, {
            success: true,
            id,
            logs: getLogs(id)
        });
    }

    // FILE LIST
    match = pathname.match(
        /^\/api\/files\/([a-zA-Z0-9_-]+)$/
    );

    if (req.method === 'GET' && match) {
        const id = match[1];
        const directory = url.searchParams.get('path') || '';

        return sendJSON(res, 200, {
            success: true,
            id,
            path: directory,
            files: listFiles(id, directory)
        });
    }

    // READ FILE
    match = pathname.match(
        /^\/api\/file\/([a-zA-Z0-9_-]+)$/
    );

    if (req.method === 'GET' && match) {
        const id = match[1];
        const relativePath = url.searchParams.get('path') || '';
        const file = getSafePath(id, relativePath);

        if (!fs.existsSync(file)) {
            throw new Error('File not found.');
        }

        const stats = fs.lstatSync(file);

        if (stats.isSymbolicLink() || !stats.isFile()) {
            throw new Error('Target is not a regular file.');
        }

        if (stats.size > MAX_FILE) {
            throw new Error('File is too large for the editor.');
        }

        return sendJSON(res, 200, {
            success: true,
            path: relativePath,
            content: fs.readFileSync(file, 'utf8')
        });
    }

    // GET STARTUP
    match = pathname.match(
        /^\/api\/startup\/([a-zA-Z0-9_-]+)$/
    );

    if (req.method === 'GET' && match) {
        return sendJSON(res, 200, {
            success: true,
            startup: getStartup(match[1])
        });
    }

    if (req.method !== 'POST') {
        return sendJSON(res, 404, {
            success: false,
            message: 'API endpoint not found.'
        });
    }

    // LOCAL ORIGIN CHECK
    if (
        req.headers.origin &&
        req.headers.origin !== `http://${HOST}:${PORT}`
    ) {
        return sendJSON(res, 403, {
            success: false,
            message: 'Origin not allowed.'
        });
    }

    // UPLOAD FILES
    match = pathname.match(
        /^\/api\/upload\/([a-zA-Z0-9_-]+)$/
    );

    if (match) {
        const result = await uploadFiles(
            match[1],
            req,
            url.searchParams.get('path') || ''
        );

        return sendJSON(res, 200, result);
    }

    let body;

    try {
        body = await readBody(req);
    } catch (error) {
        return sendJSON(res, 400, {
            success: false,
            message: error.message
        });
    }

    // SAVE CUSTOM COMMANDS
    match = pathname.match(
        /^\/api\/commands\/([a-zA-Z0-9_-]+)$/
    );

    if (match) {
        const commands = saveCustomCommands(
            match[1],
            body.commands
        );

        return sendJSON(res, 200, {
            success: true,
            commands,
            message: 'Custom commands saved successfully.'
        });
    }

    // RUN CUSTOM COMMAND
    match = pathname.match(
        /^\/api\/commands\/([a-zA-Z0-9_-]+)\/run$/
    );

    if (match) {
        const result = runCustomCommand(
            match[1],
            String(body.commandId || '')
        );

        return sendJSON(
            res,
            result.success ? 200 : 400,
            result
        );
    }

    // RUN INSTALL COMMAND
    match = pathname.match(
        /^\/api\/install\/([a-zA-Z0-9_-]+)$/
    );

    if (match) {
        const result = runInstall(match[1]);

        return sendJSON(
            res,
            result.success ? 200 : 400,
            result
        );
    }

    // START SERVER
    if (pathname === '/api/start') {
        // START EXISTING SERVER
        if (body.id) {
            if (!safeId(body.id)) {
                throw new Error('Invalid server ID.');
            }

            const instance = getInstance(body.id);

            if (!instance) {
                throw new Error('Server configuration not found.');
            }

            if (isRunning(body.id)) {
                throw new Error('Server is already running.');
            }

            const result = runHosting('start', [
                instance.type,
                instance.port,
                instance.directory,
                instance.entry
            ]);

            return sendJSON(
                res,
                result.success ? 200 : 400,
                result
            );
        }

        // CREATE AND START NEW SERVER
        const type = body.type;
        const port = String(body.port || '');
        const serverName = String(body.name || '').trim();

        if (!['python', 'php', 'node'].includes(type)) {
            throw new Error('Invalid server type.');
        }

        if (!validPort(port)) {
            throw new Error('Invalid port.');
        }

        if (!serverName || serverName.length > 60) {
            throw new Error('Server name is required (maximum 60 characters).');
        }

        const directory = createServerDirectory(
            body.directory || HOME_DIR
        );

        const entry = String(body.entry || 'index.js');
        const startupCommand = String(body.startupCommand || '').trim();

        if (startupCommand.length > 4000) {
            throw new Error('Startup command is too long.');
        }


        if (
            type === 'node' &&
            (
                !entry ||
                entry.includes('/') ||
                entry.includes('\\') ||
                entry === '.' ||
                entry === '..'
            )
        ) {
            throw new Error('Invalid entry point.');
        }

        const id = `${type}-${port}`;

        if (fs.existsSync(instanceFile(id, 'type'))) {
            const existing = getInstance(id);

            if (existing) {
                throw new Error(
                    `Server ${id} is already registered. Use Start to run it again.`
                );
            }

            throw new Error(
                `Configuration ID ${id} already exists but is invalid.`
            );
        }

        const result = runHosting('start', [
            type,
            port,
            directory,
            entry,
            startupCommand
        ]);

        if (result.success) {
            writeFile(instanceFile(id, 'name'), serverName);
        }

        return sendJSON(
            res,
            result.success ? 200 : 400,
            result
        );
    }

    // STOP / RESTART
    match = pathname.match(
        /^\/api\/(stop|restart)$/
    );

    if (match) {
        if (!safeId(body.id)) {
            throw new Error('Invalid server ID.');
        }

        const instance = getInstance(body.id);

        if (!instance) {
            throw new Error('Server not found.');
        }

        const result = runHosting(match[1], [body.id]);

        return sendJSON(
            res,
            result.success ? 200 : 400,
            result
        );
    }

    // REMOVE SERVER FROM PANEL
    if (pathname === '/api/remove') {
        if (!safeId(body.id)) {
            throw new Error('Invalid server ID.');
        }

        const result = removeServerFromPanel(body.id);

        return sendJSON(res, 200, result);
    }

    // CONSOLE INPUT
    match = pathname.match(
        /^\/api\/console\/([a-zA-Z0-9_-]+)$/
    );

    if (match) {
        sendConsoleInput(match[1], body.input);

        return sendJSON(res, 200, {
            success: true,
            message: 'Input sent.'
        });
    }

    // UPDATE STARTUP
    match = pathname.match(
        /^\/api\/startup\/([a-zA-Z0-9_-]+)$/
    );

    if (match) {
        return sendJSON(
            res,
            200,
            updateStartup(match[1], body)
        );
    }

    // FILE MANAGER ACTIONS
    match = pathname.match(
        /^\/api\/files\/([a-zA-Z0-9_-]+)$/
    );

    if (match) {
        const result = handleFileAction(match[1], body);

        return sendJSON(res, 200, result);
    }

    return sendJSON(res, 404, {
        success: false,
        message: 'API endpoint not found.'
    });
}

// ==========================================================
// STATIC FILES
// ==========================================================

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon'
};

// ==========================================================
// HTTP SERVER
// ==========================================================

const server = http.createServer(async (req, res) => {
    let url;

    try {
        url = new URL(req.url, `http://${HOST}:${PORT}`);
    } catch {
        return sendJSON(res, 400, {
            success: false,
            message: 'Invalid URL.'
        });
    }

    if (url.pathname.startsWith('/api/')) {
        try {
            await handleAPI(req, res, url);
        } catch (error) {
            sendJSON(res, 400, {
                success: false,
                message: error.message || 'An error occurred.'
            });
        }

        return;
    }

    let requested;

    try {
        requested = url.pathname === '/'
            ? 'index.html'
            : decodeURIComponent(url.pathname.slice(1));
    } catch {
        res.writeHead(400);
        return res.end('Bad Request');
    }

    const file = path.resolve(PUBLIC_DIR, requested);

    if (
        file !== PUBLIC_DIR &&
        !file.startsWith(PUBLIC_DIR + path.sep)
    ) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(file, (error, content) => {
        if (error) {
            res.writeHead(404);
            return res.end('Not Found');
        }

        res.writeHead(200, {
            'Content-Type':
                MIME[path.extname(file)] ||
                'application/octet-stream',
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'no-cache'
        });

        res.end(content);
    });
});

server.listen(PORT, HOST, () => {
    console.log(
        `[LUNEX PANEL V${VERSION}] Running at http://${HOST}:${PORT}`
    );
});

server.on('error', error => {
    console.error('[LUNEX PANEL ERROR]', error.message);
    process.exit(1);
});
