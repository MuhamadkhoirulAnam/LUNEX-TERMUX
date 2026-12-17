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

for (const dir of [INSTANCES_DIR, LOGS_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
}

function readFile(file) {
    try {
        return fs.readFileSync(file, 'utf8').trim();
    } catch {
        return '';
    }
}

function isRunning(id) {
    const pid = readFile(path.join(INSTANCES_DIR, `${id}.pid`));
    const signature = readFile(path.join(INSTANCES_DIR, `${id}.signature`));

    if (!/^\d+$/.test(pid) || !signature) return false;

    try {
        process.kill(Number(pid), 0);

        const cmdline = fs.readFileSync(
            `/proc/${pid}/cmdline`,
            'utf8'
        ).replace(/\0/g, ' ');

        return cmdline.includes(signature);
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
        .filter(file => file.endsWith('.pid'))
        .map(file => {
            const id = file.slice(0, -4);

            return {
                id,
                pid: readFile(path.join(INSTANCES_DIR, `${id}.pid`)),
                type: readFile(path.join(INSTANCES_DIR, `${id}.type`)),
                port: readFile(path.join(INSTANCES_DIR, `${id}.port`)),
                directory: readFile(path.join(INSTANCES_DIR, `${id}.directory`)),
                entry: readFile(path.join(INSTANCES_DIR, `${id}.entry`)),
                status: isRunning(id) ? 'running' : 'stopped'
            };
        });
}

function runHosting(action, args = []) {
    const scripts = {
        start: 'source "$1" || exit 1; hosting_start "$2" "$3" "$4" "$5"',
        stop: 'source "$1" || exit 1; hosting_stop "$2"',
        restart: 'source "$1" || exit 1; hosting_restart "$2"'
    };

    if (!scripts[action]) {
        return { success: false, output: 'Aksi tidak valid.' };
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

function sendJSON(res, status, data) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });

    res.end(JSON.stringify(data));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        let size = 0;

        req.on('data', chunk => {
            size += chunk.length;

            if (size > 16384) {
                reject(new Error('Request terlalu besar.'));
                req.destroy();
                return;
            }

            body += chunk;
        });

        req.on('end', () => {
            try {
                resolve(JSON.parse(body || '{}'));
            } catch {
                reject(new Error('Format JSON tidak valid.'));
            }
        });

        req.on('error', reject);
    });
}

function validPort(port) {
    const number = Number(port);
    return Number.isInteger(number) && number >= 1 && number <= 65535;
}

function safeId(id) {
    return typeof id === 'string' &&
        /^[a-zA-Z0-9_-]+$/.test(id);
}

async function handleAPI(req, res, url) {
    if (req.method === 'GET' && url.pathname === '/api/status') {
        const servers = getServers();

        return sendJSON(res, 200, {
            success: true,
            panel: 'LUNEX Hosting',
            version: '1.0.0',
            hostname: os.hostname(),
            platform: os.platform(),
            total: servers.length,
            running: servers.filter(s => s.status === 'running').length,
            servers
        });
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/logs/')) {
        const id = decodeURIComponent(url.pathname.slice('/api/logs/'.length));

        if (!safeId(id)) {
            return sendJSON(res, 400, { success: false, message: 'ID tidak valid.' });
        }

        const file = path.join(LOGS_DIR, `${id}.log`);
        const content = readFile(file);

        return sendJSON(res, 200, {
            success: true,
            id,
            logs: content.slice(-30000)
        });
    }

    if (req.method === 'POST') {
        if (req.headers.origin && req.headers.origin !== `http://${HOST}:${PORT}`) {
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

        if (url.pathname === '/api/start') {
            const type = body.type;
            const port = String(body.port || '');
            const directory = path.resolve(String(body.directory || ''));

            if (!['python', 'php', 'node'].includes(type)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: 'Jenis server tidak valid.'
                });
            }

            if (!validPort(port)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: 'Port tidak valid.'
                });
            }

            if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
                return sendJSON(res, 400, {
                    success: false,
                    message: 'Direktori tidak ditemukan.'
                });
            }

            const entry = String(body.entry || 'index.js');

            if (type === 'node' &&
                (entry.includes('/') || entry.includes('\\') || entry === '.' || entry === '..')) {
                return sendJSON(res, 400, {
                    success: false,
                    message: 'Entry point tidak valid.'
                });
            }

            const result = runHosting('start', [
                type,
                port,
                directory,
                entry
            ]);

            return sendJSON(res, result.success ? 200 : 400, result);
        }

        const match = url.pathname.match(/^\/api\/(stop|restart)$/);

        if (match) {
            if (!safeId(body.id)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: 'ID server tidak valid.'
                });
            }

            const result = runHosting(match[1], [body.id]);

            return sendJSON(res, result.success ? 200 : 400, result);
        }
    }

    return sendJSON(res, 404, {
        success: false,
        message: 'API tidak ditemukan.'
    });
}

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);

    if (url.pathname.startsWith('/api/')) {
        try {
            await handleAPI(req, res, url);
        } catch (error) {
            sendJSON(res, 500, {
                success: false,
                message: 'Terjadi kesalahan internal.',
                detail: error.message
            });
        }
        return;
    }

    let requested = url.pathname === '/'
        ? 'index.html'
        : decodeURIComponent(url.pathname.slice(1));

    const file = path.resolve(PUBLIC_DIR, requested);

    if (!file.startsWith(PUBLIC_DIR + path.sep)) {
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
            'X-Content-Type-Options': 'nosniff'
        });

        res.end(content);
    });
});

server.listen(PORT, HOST, () => {
    console.log(`[LUNEX PANEL] Running at http://${HOST}:${PORT}`);
});

server.on('error', error => {
    console.error('[LUNEX PANEL ERROR]', error.message);
    process.exit(1);
});
