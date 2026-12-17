
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../../..');
const HOSTING_FILE = path.join(ROOT, 'modules/hosting/hosting.sh');
const PUBLIC_DIR = path.join(__dirname, 'public');

const DATA_DIR = path.join(os.homedir(), '.local/share/lunex/hosting');
const INSTANCES_DIR = path.join(DATA_DIR, 'instances');
const LOGS_DIR = path.join(DATA_DIR, 'logs');

const HOST = '127.0.0.1';
const PORT = 8080;
const VERSION = '2.2.0';

const MAX_BODY = 1024 * 1024;
const MAX_FILE = 512 * 1024;

for (const dir of [INSTANCES_DIR, LOGS_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
}

// ----------------------------------------------------------
// UTILITIES
// ----------------------------------------------------------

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
        throw new Error('ID server tidak valid.');
    }

    return path.join(INSTANCES_DIR, `${id}.${extension}`);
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
        pid: readFile(instanceFile(id, 'pid')),
        signature: readFile(instanceFile(id, 'signature')),
        type,
        port,
        directory: path.resolve(directory),
        entry: readFile(instanceFile(id, 'entry'))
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

// Membaca konfigurasi .type, bukan .pid.
// Server STOPPED tetap terdaftar.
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
                reject(new Error('Request terlalu besar.'));
                return;
            }

            body += chunk;
        });

        req.on('end', () => {
            if (rejected) return;

            try {
                resolve(JSON.parse(body || '{}'));
            } catch {
                reject(new Error('Format JSON tidak valid.'));
            }
        });

        req.on('error', error => {
            if (!rejected) reject(error);
        });
    });
}

function runHosting(action, args = []) {
    const scripts = {
        start: 'source "$1" || exit 1; hosting_start "$2" "$3" "$4" "$5"',
        stop: 'source "$1" || exit 1; hosting_stop "$2"',
        restart: 'source "$1" || exit 1; hosting_restart "$2"'
    };

    if (!scripts[action]) {
        return {
            success: false,
            output: 'Aksi tidak valid.'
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
            env: process.env
        }
    );

    return {
        success: result.status === 0,
        output: (result.stdout || '') + (result.stderr || ''),
        error: result.error ? result.error.message : ''
    };
}

// ----------------------------------------------------------
// FILE MANAGER
// ----------------------------------------------------------

function getSafePath(id, relativePath = '') {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server tidak ditemukan.');
    }

    const base = fs.realpathSync(instance.directory);
    const requested = path.resolve(base, String(relativePath || '.'));

    if (
        requested !== base &&
        !requested.startsWith(base + path.sep)
    ) {
        throw new Error('Akses direktori ditolak.');
    }

    let existing = requested;

    while (!fs.existsSync(existing)) {
        const parent = path.dirname(existing);

        if (parent === existing) {
            throw new Error('Path tidak valid.');
        }

        existing = parent;
    }

    const realExisting = fs.realpathSync(existing);

    if (
        realExisting !== base &&
        !realExisting.startsWith(base + path.sep)
    ) {
        throw new Error('Akses symlink di luar direktori server ditolak.');
    }

    if (fs.existsSync(requested)) {
        const realRequested = fs.realpathSync(requested);

        if (
            realRequested !== base &&
            !realRequested.startsWith(base + path.sep)
        ) {
            throw new Error('Akses symlink di luar direktori server ditolak.');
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
        throw new Error('Nama file atau folder tidak valid.');
    }

    return name.trim();
}

function listFiles(id, relativePath = '') {
    const directory = getSafePath(id, relativePath);

    if (!fs.statSync(directory).isDirectory()) {
        throw new Error('Path bukan direktori.');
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

function handleFileAction(id, body) {
    const relativePath = String(body.path || '');
    const action = body.action;

    const base = getSafePath(id, '');

    // CREATE FILE
    if (action === 'create') {
        const name = validateItemName(body.name);
        const directory = getSafePath(id, relativePath);

        if (!fs.statSync(directory).isDirectory()) {
            throw new Error('Direktori tujuan tidak valid.');
        }

        const target = getSafePath(
            id,
            path.join(relativePath, name)
        );

        if (fs.existsSync(target)) {
            throw new Error('File sudah ada.');
        }

        fs.writeFileSync(target, '', { flag: 'wx' });

        return {
            success: true,
            message: 'File berhasil dibuat.'
        };
    }

    // CREATE DIRECTORY
    if (action === 'mkdir') {
        const name = validateItemName(body.name);
        const directory = getSafePath(id, relativePath);

        if (!fs.statSync(directory).isDirectory()) {
            throw new Error('Direktori tujuan tidak valid.');
        }

        const target = getSafePath(
            id,
            path.join(relativePath, name)
        );

        if (fs.existsSync(target)) {
            throw new Error('Folder sudah ada.');
        }

        fs.mkdirSync(target);

        return {
            success: true,
            message: 'Folder berhasil dibuat.'
        };
    }

    // SAVE FILE
    if (action === 'save') {
        const target = getSafePath(id, relativePath);

        if (!fs.existsSync(target)) {
            throw new Error('File tidak ditemukan.');
        }

        const stats = fs.lstatSync(target);

        if (stats.isSymbolicLink() || !stats.isFile()) {
            throw new Error('Target bukan file biasa.');
        }

        if (
            typeof body.content !== 'string' ||
            Buffer.byteLength(body.content, 'utf8') > MAX_FILE
        ) {
            throw new Error('Konten file tidak valid atau terlalu besar.');
        }

        fs.writeFileSync(target, body.content, 'utf8');

        return {
            success: true,
            message: 'File berhasil disimpan.'
        };
    }

    // RENAME FILE OR DIRECTORY
    if (action === 'rename') {
        const newName = validateItemName(body.name);
        const oldPath = getSafePath(id, relativePath);

        if (oldPath === base) {
            throw new Error('Tidak dapat mengubah nama direktori utama.');
        }

        if (!fs.existsSync(oldPath)) {
            throw new Error('Item yang akan diubah namanya tidak ditemukan.');
        }

        const oldStats = fs.lstatSync(oldPath);

        if (oldStats.isSymbolicLink()) {
            throw new Error('Rename symlink tidak diizinkan.');
        }

        const parentRelative = path.posix.dirname(
            relativePath.replace(/\\/g, '/')
        );

        const parent = getSafePath(
            id,
            parentRelative === '.' ? '' : parentRelative
        );

        if (!fs.statSync(parent).isDirectory()) {
            throw new Error('Direktori tujuan tidak valid.');
        }

        const newPath = getSafePath(
            id,
            path.join(
                parentRelative === '.' ? '' : parentRelative,
                newName
            )
        );

        if (oldPath === newPath) {
            throw new Error('Nama file tidak berubah.');
        }

        if (fs.existsSync(newPath)) {
            throw new Error('Nama tujuan sudah digunakan.');
        }

        fs.renameSync(oldPath, newPath);

        return {
            success: true,
            message: 'Nama item berhasil diubah.'
        };
    }

    // DELETE FILE OR DIRECTORY
    if (action === 'delete') {
        const target = getSafePath(id, relativePath);

        if (target === base) {
            throw new Error('Tidak dapat menghapus direktori utama.');
        }

        if (!fs.existsSync(target)) {
            throw new Error('File atau folder tidak ditemukan.');
        }

        const stats = fs.lstatSync(target);

        if (stats.isSymbolicLink()) {
            throw new Error('Penghapusan symlink tidak diizinkan.');
        }

        fs.rmSync(target, {
            recursive: true,
            force: false
        });

        return {
            success: true,
            message: 'Item berhasil dihapus.'
        };
    }

    throw new Error('Aksi File Manager tidak dikenal.');
}

// ----------------------------------------------------------
// RESOURCE MONITOR
// ----------------------------------------------------------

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
        ['-k', os.homedir()],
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

// ----------------------------------------------------------
// CONSOLE
// ----------------------------------------------------------

function getLogs(id) {
    if (!safeId(id)) {
        throw new Error('ID server tidak valid.');
    }

    const file = path.join(LOGS_DIR, `${id}.log`);

    if (!fs.existsSync(file)) return '';

    return fs.readFileSync(file, 'utf8').slice(-50000);
}

function sendConsoleInput(id, input) {
    const instance = getInstance(id);

    if (!instance || !isRunning(id)) {
        throw new Error('Server tidak sedang berjalan.');
    }

    if (typeof input !== 'string' || input.length > 4096) {
        throw new Error('Input Console tidak valid.');
    }

    const fifo = instanceFile(id, 'stdin');

    if (!fs.existsSync(fifo)) {
        throw new Error(
            'Console interaktif belum tersedia. Server saat ini menggunakan stdin /dev/null.'
        );
    }

    const stats = fs.lstatSync(fifo);

    if (!stats.isFIFO()) {
        throw new Error('Saluran Console tidak valid.');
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
            result.stderr || 'Gagal mengirim input ke Console.'
        );
    }

    return true;
}

// ----------------------------------------------------------
// STARTUP CONFIGURATION
// ----------------------------------------------------------

function getStartup(id) {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server tidak ditemukan.');
    }

    return {
        id,
        type: instance.type,
        port: instance.port,
        directory: instance.directory,
        entry: instance.entry,
        running: isRunning(id)
    };
}

function updateStartup(id, body) {
    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server tidak ditemukan.');
    }

    if (isRunning(id)) {
        throw new Error('Hentikan server sebelum mengubah konfigurasi.');
    }

    const type = body.type || instance.type;
    const port = String(body.port || instance.port);
    const directory = path.resolve(
        String(body.directory || instance.directory)
    );
    const entry = String(body.entry || instance.entry || 'index.js');

    if (!['python', 'php', 'node'].includes(type)) {
        throw new Error('Tipe server tidak valid.');
    }

    if (!validPort(port)) {
        throw new Error('Port tidak valid.');
    }

    if (
        !fs.existsSync(directory) ||
        !fs.statSync(directory).isDirectory()
    ) {
        throw new Error('Direktori tidak ditemukan.');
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
        throw new Error('Entry file tidak valid.');
    }

    const newId = `${type}-${port}`;

    if (
        newId !== id &&
        fs.existsSync(instanceFile(newId, 'type'))
    ) {
        throw new Error('ID server baru sudah digunakan.');
    }

    const fields = {
        type,
        port,
        directory,
        entry
    };

    if (newId !== id) {
        for (const [key, value] of Object.entries(fields)) {
            writeFile(instanceFile(newId, key), value);
        }

        for (const extension of ['type', 'port', 'directory', 'entry']) {
            try {
                fs.unlinkSync(instanceFile(id, extension));
            } catch {}
        }
    } else {
        for (const [key, value] of Object.entries(fields)) {
            writeFile(instanceFile(id, key), value);
        }
    }

    return {
        success: true,
        id: newId,
        configuration: fields,
        message: 'Konfigurasi tersimpan.'
    };
}

// ----------------------------------------------------------
// REMOVE SERVER FROM PANEL
// ----------------------------------------------------------

// Hanya menghapus konfigurasi pendaftaran panel.
// Tidak menghentikan proses dan tidak menghapus folder server.
function removeServerFromPanel(id) {
    if (!safeId(id)) {
        throw new Error('ID server tidak valid.');
    }

    const instance = getInstance(id);

    if (!instance) {
        throw new Error('Server tidak ditemukan.');
    }

    if (isRunning(id)) {
        throw new Error(
            'Hentikan server terlebih dahulu sebelum menghapusnya dari panel.'
        );
    }

    const extensions = [
        'type',
        'port',
        'directory',
        'entry',
        'pid',
        'signature',
        'stdin'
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
                `Gagal menghapus data panel ${extension}: ${error.message}`
            );
        }
    }

    return {
        success: true,
        id,
        message: `Server ${id} berhasil dihapus dari panel. File server di Termux tetap aman.`
    };
}

// ----------------------------------------------------------
// API HANDLER
// ----------------------------------------------------------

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

    // LOGS
    let match = pathname.match(/^\/api\/logs\/([a-zA-Z0-9_-]+)$/);

    if (req.method === 'GET' && match) {
        const id = match[1];

        return sendJSON(res, 200, {
            success: true,
            id,
            logs: getLogs(id)
        });
    }

    // FILE LIST
    match = pathname.match(/^\/api\/files\/([a-zA-Z0-9_-]+)$/);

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
    match = pathname.match(/^\/api\/file\/([a-zA-Z0-9_-]+)$/);

    if (req.method === 'GET' && match) {
        const id = match[1];
        const relativePath = url.searchParams.get('path') || '';
        const file = getSafePath(id, relativePath);

        if (!fs.existsSync(file)) {
            throw new Error('File tidak ditemukan.');
        }

        const stats = fs.lstatSync(file);

        if (stats.isSymbolicLink() || !stats.isFile()) {
            throw new Error('Target bukan file biasa.');
        }

        if (stats.size > MAX_FILE) {
            throw new Error('File terlalu besar untuk editor.');
        }

        return sendJSON(res, 200, {
            success: true,
            path: relativePath,
            content: fs.readFileSync(file, 'utf8')
        });
    }

    // GET STARTUP
    match = pathname.match(/^\/api\/startup\/([a-zA-Z0-9_-]+)$/);

    if (req.method === 'GET' && match) {
        return sendJSON(res, 200, {
            success: true,
            startup: getStartup(match[1])
        });
    }

    if (req.method !== 'POST') {
        return sendJSON(res, 404, {
            success: false,
            message: 'API tidak ditemukan.'
        });
    }

    // LOCAL ORIGIN CHECK
    if (
        req.headers.origin &&
        req.headers.origin !== `http://${HOST}:${PORT}`
    ) {
        return sendJSON(res, 403, {
            success: false,
            message: 'Origin tidak diizinkan.'
        });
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

    // START SERVER
    if (pathname === '/api/start') {
        // START SERVER YANG SUDAH TERSIMPAN
        if (body.id) {
            if (!safeId(body.id)) {
                throw new Error('ID server tidak valid.');
            }

            const instance = getInstance(body.id);

            if (!instance) {
                throw new Error('Konfigurasi server tidak ditemukan.');
            }

            if (isRunning(body.id)) {
                throw new Error('Server sudah berjalan.');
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

        // CREATE AND START SERVER BARU
        const type = body.type;
        const port = String(body.port || '');
        const directory = path.resolve(String(body.directory || ''));

        if (!['python', 'php', 'node'].includes(type)) {
            throw new Error('Jenis server tidak valid.');
        }

        if (!validPort(port)) {
            throw new Error('Port tidak valid.');
        }

        if (
            !fs.existsSync(directory) ||
            !fs.statSync(directory).isDirectory()
        ) {
            throw new Error('Direktori tidak ditemukan.');
        }

        const entry = String(body.entry || 'index.js');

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
            throw new Error('Entry point tidak valid.');
        }

        const id = `${type}-${port}`;

        if (fs.existsSync(instanceFile(id, 'type'))) {
            const existing = getInstance(id);

            if (existing) {
                throw new Error(
                    `Server ${id} sudah terdaftar. Gunakan Start untuk menjalankannya kembali.`
                );
            }

            throw new Error(
                `Konfigurasi ID ${id} sudah ada tetapi tidak valid.`
            );
        }

        const result = runHosting('start', [
            type,
            port,
            directory,
            entry
        ]);

        return sendJSON(
            res,
            result.success ? 200 : 400,
            result
        );
    }

    // STOP / RESTART
    match = pathname.match(/^\/api\/(stop|restart)$/);

    if (match) {
        if (!safeId(body.id)) {
            throw new Error('ID server tidak valid.');
        }

        const instance = getInstance(body.id);

        if (!instance) {
            throw new Error('Server tidak ditemukan.');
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
            throw new Error('ID server tidak valid.');
        }

        const result = removeServerFromPanel(body.id);

        return sendJSON(res, 200, result);
    }

    // CONSOLE INPUT
    match = pathname.match(/^\/api\/console\/([a-zA-Z0-9_-]+)$/);

    if (match) {
        sendConsoleInput(match[1], body.input);

        return sendJSON(res, 200, {
            success: true,
            message: 'Input dikirim.'
        });
    }

    // UPDATE STARTUP
    match = pathname.match(/^\/api\/startup\/([a-zA-Z0-9_-]+)$/);

    if (match) {
        return sendJSON(
            res,
            200,
            updateStartup(match[1], body)
        );
    }

    // FILE MANAGER ACTIONS
    match = pathname.match(/^\/api\/files\/([a-zA-Z0-9_-]+)$/);

    if (match) {
        const result = handleFileAction(match[1], body);

        return sendJSON(res, 200, result);
    }

    return sendJSON(res, 404, {
        success: false,
        message: 'API tidak ditemukan.'
    });
}

// ----------------------------------------------------------
// STATIC FILES
// ----------------------------------------------------------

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

// ----------------------------------------------------------
// HTTP SERVER
// ----------------------------------------------------------

const server = http.createServer(async (req, res) => {
    let url;

    try {
        url = new URL(req.url, `http://${HOST}:${PORT}`);
    } catch {
        return sendJSON(res, 400, {
            success: false,
            message: 'URL tidak valid.'
        });
    }

    if (url.pathname.startsWith('/api/')) {
        try {
            await handleAPI(req, res, url);
        } catch (error) {
            sendJSON(res, 400, {
                success: false,
                message: error.message || 'Terjadi kesalahan.'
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
            'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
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
