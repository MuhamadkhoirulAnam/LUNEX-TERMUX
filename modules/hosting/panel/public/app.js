
'use strict';

const $ = id => document.getElementById(id);

let servers = [];
let toastTimer = null;
let refreshTimer = null;
let loading = false;
let activeConsoleId = null;

let fileServerId = '';
let currentPath = '';
let editingFile = '';
let fileNameAction = 'file';

// ==========================================================
// NOTIFICATION & API
// ==========================================================

function notify(message) {
    const el = $('toast');
    if (!el) return;

    el.textContent = String(message);
    el.style.display = 'block';

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        el.style.display = 'none';
    }, 3000);
}

async function api(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...(options.body ? {
                'Content-Type': 'application/json'
            } : {}),
            ...(options.headers || {})
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(`Respons tidak valid (HTTP ${response.status}).`);
    }

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message ||
            data.output ||
            `Request gagal (HTTP ${response.status}).`
        );
    }

    return data;
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function joinPath(base, name) {
    return base ? `${base}/${name}` : name;
}

// ==========================================================
// SERVER MANAGEMENT
// ==========================================================

function serverCard(server) {
    const running = server.status === 'running';
    const id = escapeHTML(server.id);

    return `
        <article class="server-card">
            <div class="server-top">
                <div class="server-name">${id}</div>

                <span class="status ${running ? 'running' : 'stopped'}">
                    ${running ? 'RUNNING' : 'STOPPED'}
                </span>
            </div>

            <div class="server-meta">
                Type: ${escapeHTML(server.type || '-')}<br>
                Port: ${escapeHTML(server.port || '-')}<br>
                PID: ${escapeHTML(server.pid || '-')}<br>
                Directory: ${escapeHTML(server.directory || '-')}
            </div>

            <div class="server-actions">
                ${
                    running
                    ? `
                        <button class="danger"
                            data-action="stop"
                            data-id="${id}">Stop</button>

                        <button
                            data-action="restart"
                            data-id="${id}">Restart</button>
                    `
                    : `
                        <button
                            data-action="start"
                            data-id="${id}">Start</button>

                        <button class="danger"
                            data-action="delete"
                            data-id="${id}">Remove</button>
                    `
                }

                <button
                    data-action="logs"
                    data-id="${id}">Console Logs</button>

                <button
                    data-action="files"
                    data-id="${id}">Files</button>
            </div>
        </article>
    `;
}

function renderServers() {
    const content = servers.length
        ? servers.map(serverCard).join('')
        : `
            <div class="server-card">
                Belum ada server. Klik Create Server untuk memulai.
            </div>
        `;

    if ($('server-list')) {
        $('server-list').innerHTML = content;
    }

    if ($('all-server-list')) {
        $('all-server-list').innerHTML = content;
    }
}

async function loadData(showError = true) {
    if (loading) return;

    loading = true;

    try {
        const data = await api('/api/status');

        servers = Array.isArray(data.servers)
            ? data.servers
            : [];

        if ($('total')) {
            $('total').textContent = data.total ?? servers.length;
        }

        if ($('running')) {
            $('running').textContent =
                data.running ??
                servers.filter(s => s.status === 'running').length;
        }

        renderServers();

        if ($('file-server')) {
            renderFileServerOptions();
        }

    } catch (error) {
        if (showError) notify(error.message);
    } finally {
        loading = false;
    }
}

// ==========================================================
// SERVER ACTION
// ==========================================================

async function serverAction(action, id) {
    if (!['start', 'stop', 'restart', 'delete'].includes(action)) {
        notify('Aksi server tidak valid.');
        return;
    }

    const labels = {
        start: 'menjalankan',
        stop: 'menghentikan',
        restart: 'merestart'
    };

    if (action === 'delete') {
        const server = servers.find(item => item.id === id);

        if (server && server.status === 'running') {
            notify('Hentikan server terlebih dahulu sebelum Remove.');
            return;
        }

        const confirmation =
            `Remove server ${id} dari LUNEX Hosting Panel?\n\n` +
            'Server hanya dihilangkan dari daftar panel.\n' +
            'Folder proyek, source code, node_modules, konfigurasi hosting, ' +
            'dan file Termux tidak akan dihapus.\n\n' +
            'Server tidak akan dihentikan oleh aksi ini.';

        if (!confirm(confirmation)) {
            return;
        }

    } else {
        const confirmation =
            `Yakin ingin ${labels[action]} server ${id}?`;

        if (!confirm(confirmation)) {
            return;
        }
    }

    try {
        const endpoint = action === 'delete'
            ? '/api/remove'
            : `/api/${action}`;

        const data = await api(endpoint, {
            method: 'POST',
            body: JSON.stringify({ id })
        });

        await loadData(false);

        const messages = {
            start: `Server ${id} berhasil dijalankan.`,
            stop: `Server ${id} berhasil dihentikan.`,
            restart: `Server ${id} berhasil direstart.`,
            delete: data.message ||
                `Server ${id} berhasil dihilangkan dari panel.`
        };

        notify(messages[action]);

    } catch (error) {
        notify(error.message);
    }
}

// ==========================================================
// CREATE SERVER
// ==========================================================

function showCreate() {
    $('create-panel').hidden = false;
    $('server-type').dispatchEvent(new Event('change'));
}

function hideCreate() {
    $('create-panel').hidden = true;
}

function updateEntryField() {
    $('entry-field').hidden =
        $('server-type').value !== 'node';
}

async function createServer() {
    const type = $('server-type').value;
    const port = $('server-port').value.trim();
    const directory = $('server-directory').value.trim();
    const entry = $('server-entry').value.trim();

    if (!port || !directory) {
        notify('Port dan direktori harus diisi.');
        return;
    }

    const portNumber = Number(port);

    if (
        !Number.isInteger(portNumber) ||
        portNumber < 1 ||
        portNumber > 65535
    ) {
        notify('Port harus antara 1 sampai 65535.');
        return;
    }

    if (type === 'node' && !entry) {
        notify('Entry Point Node.js harus diisi.');
        return;
    }

    const button = document.querySelector(
        '#create-panel .primary-btn'
    );

    if (button) button.disabled = true;

    try {
        await api('/api/start', {
            method: 'POST',
            body: JSON.stringify({
                type,
                port: portNumber,
                directory,
                entry
            })
        });

        hideCreate();

        notify('Server berhasil dibuat dan dijalankan.');

        await loadData(false);

    } catch (error) {
        notify(error.message);
    } finally {
        if (button) button.disabled = false;
    }
}

// ==========================================================
// CONSOLE LOGS
// ==========================================================

async function viewLogs(id) {
    activeConsoleId = id;

    $('console-title').textContent =
        `Console Logs - ${id}`;

    $('console-output').textContent =
        'Mengambil log server...';

    $('console-panel').hidden = false;

    await refreshConsole();
}

async function refreshConsole() {
    if (!activeConsoleId) return;

    const requestedId = activeConsoleId;

    try {
        const data = await api(
            `/api/logs/${encodeURIComponent(requestedId)}`
        );

        if (activeConsoleId !== requestedId) return;

        $('console-output').textContent =
            data.logs || 'Belum ada log.';

        $('console-output').scrollTop =
            $('console-output').scrollHeight;

    } catch (error) {
        if (activeConsoleId === requestedId) {
            $('console-output').textContent = error.message;
        }
    }
}

function hideConsole() {
    $('console-panel').hidden = true;
    activeConsoleId = null;
}

// ==========================================================
// PAGE NAVIGATION
// ==========================================================

function switchPage(page) {
    const pages = [
        'dashboard',
        'servers',
        'files',
        'editor'
    ];

    if (!pages.includes(page)) return;

    for (const name of pages) {
        const section = $(`${name}-page`);

        if (section) {
            section.hidden = name !== page;
        }
    }

    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.toggle(
            'active',
            button.dataset.page === page
        );
    });

    const titles = {
        dashboard: 'Dashboard',
        servers: 'Servers',
        files: 'File Manager',
        editor: 'Code Editor'
    };

    if ($('page-title')) {
        $('page-title').textContent = titles[page];
    }
}

// ==========================================================
// FILE MANAGER
// ==========================================================

function renderFileServerOptions() {
    const select = $('file-server');
    if (!select) return;

    const previous = fileServerId;

    select.innerHTML = servers.length
        ? servers.map(server => `
            <option value="${escapeHTML(server.id)}">
                ${escapeHTML(server.id)}
                (${escapeHTML(server.status)})
            </option>
        `).join('')
        : '<option value="">No servers available</option>';

    if (servers.some(server => server.id === previous)) {
        select.value = previous;
    } else {
        fileServerId = select.value || '';
    }
}

function showFileManager(id) {
    fileServerId = id || fileServerId;
    currentPath = '';

    renderFileServerOptions();

    if (fileServerId && $('file-server')) {
        $('file-server').value = fileServerId;
    }

    switchPage('files');

    fileLoad();
}

function renderBreadcrumb() {
    const container = $('file-breadcrumb');
    if (!container) return;

    const parts = currentPath
        ? currentPath.split('/').filter(Boolean)
        : [];

    let html = `
        <button class="breadcrumb-item"
            data-breadcrumb="-1">Root</button>
    `;

    parts.forEach((part, index) => {
        html += `
            <span class="breadcrumb-separator">/</span>

            <button class="breadcrumb-item"
                data-breadcrumb="${index}">
                ${escapeHTML(part)}
            </button>
        `;
    });

    container.innerHTML = html;
}

function renderFiles(files) {
    const container = $('file-list');

    if (!container) return;

    if (!files.length) {
        container.innerHTML = `
            <div class="file-empty">
                Folder ini kosong.
            </div>
        `;
        return;
    }

    container.innerHTML = files.map(file => {
        const name = escapeHTML(file.name);
        const isDirectory = file.type === 'directory';
        const isSymlink = file.type === 'symlink';

        const icon = isDirectory
            ? '📁'
            : isSymlink
                ? '🔗'
                : '📄';

        return `
            <div class="file-row">
                <button class="file-name"
                    data-file-open="${name}"
                    data-file-type="${escapeHTML(file.type)}">

                    <span>${icon}</span>
                    <span>${name}</span>
                </button>

                <span class="file-type">
                    ${
                        isDirectory
                            ? 'Folder'
                            : isSymlink
                                ? 'Symlink'
                                : formatSize(file.size)
                    }
                </span>

                <div class="file-row-actions">
                    ${
                        isSymlink
                            ? '<span>Protected</span>'
                            : `
                                <button
                                    data-file-rename="${name}">
                                    Rename
                                </button>

                                <button class="danger"
                                    data-file-delete="${name}">
                                    Delete
                                </button>
                            `
                    }
                </div>
            </div>
        `;
    }).join('');
}

function formatSize(bytes) {
    const size = Number(bytes) || 0;

    if (size < 1024) {
        return `${size} B`;
    }

    if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

async function fileLoad() {
    if (!fileServerId) {
        $('file-list').innerHTML = `
            <div class="file-empty">
                Pilih server terlebih dahulu.
            </div>
        `;
        return;
    }

    $('file-list').innerHTML = `
        <div class="file-empty">
            Loading files...
        </div>
    `;

    try {
        const query = new URLSearchParams({
            path: currentPath
        });

        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}?${query}`
        );

        renderBreadcrumb();

        renderFiles(
            Array.isArray(data.files) ? data.files : []
        );

    } catch (error) {
        $('file-list').innerHTML = `
            <div class="file-empty">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

// ==========================================================
// CODE EDITOR
// ==========================================================

async function openFile(name) {
    const file = joinPath(currentPath, name);

    const extension = name.includes('.')
        ? name.split('.').pop().toLowerCase()
        : '';

    const allowed = [
        'txt', 'js', 'mjs', 'cjs', 'json',
        'html', 'htm', 'css', 'scss',
        'php', 'py', 'sh', 'bash',
        'xml', 'yml', 'yaml', 'md',
        'env', 'conf', 'ini', 'sql',
        'pwn', 'inc', 'cfg', 'toml',
        'gitignore', 'log'
    ];

    if (
        !allowed.includes(extension) &&
        ![
            '.env',
            '.gitignore',
            'Dockerfile',
            'Makefile'
        ].includes(name)
    ) {
        notify('Format file belum didukung editor teks.');
        return;
    }

    try {
        $('editor-filename').textContent = name;
        $('editor-path').textContent = file;
        $('editor-language').textContent =
            extension.toUpperCase() || 'TEXT';

        $('editor-status').textContent = 'Loading...';
        $('code-editor').value = '';

        switchPage('editor');

        const query = new URLSearchParams({
            path: file
        });

        const data = await api(
            `/api/file/${encodeURIComponent(fileServerId)}?${query}`
        );

        editingFile = file;

        $('code-editor').value = data.content ?? '';
        $('editor-status').textContent = 'Loaded';

    } catch (error) {
        switchPage('files');
        notify(error.message);
    }
}

async function saveFile() {
    if (!editingFile || !fileServerId) {
        notify('Tidak ada file yang sedang diedit.');
        return;
    }

    const button = document.querySelector(
        '.editor-actions .primary-btn'
    );

    if (button) button.disabled = true;

    $('editor-status').textContent = 'Saving...';

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'save',
                    path: editingFile,
                    content: $('code-editor').value
                })
            }
        );

        $('editor-status').textContent = 'Saved';

        notify(data.message || 'File berhasil disimpan.');

    } catch (error) {
        $('editor-status').textContent = 'Save failed';
        notify(error.message);

    } finally {
        if (button) button.disabled = false;
    }
}

function closeEditor() {
    switchPage('files');
    fileLoad();
}

// ==========================================================
// CREATE FILE / FOLDER
// ==========================================================

function fileCreate(type) {
    fileNameAction = type;

    $('file-name-title').textContent =
        type === 'folder'
            ? 'Create Folder'
            : 'Create File';

    $('file-name-label').textContent =
        type === 'folder'
            ? 'Folder Name'
            : 'File Name';

    $('file-name-input').value = '';
    $('file-name-panel').hidden = false;
    $('file-name-input').focus();
}

function fileNameClose() {
    $('file-name-panel').hidden = true;
}

async function fileNameSubmit() {
    const name = $('file-name-input').value.trim();

    if (
        !name ||
        name === '.' ||
        name === '..' ||
        name.includes('/') ||
        name.includes('\\') ||
        name.includes('\0')
    ) {
        notify('Nama file atau folder tidak valid.');
        return;
    }

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: fileNameAction === 'folder'
                        ? 'mkdir'
                        : 'create',
                    path: currentPath,
                    name
                })
            }
        );

        fileNameClose();

        notify(data.message || 'Berhasil dibuat.');

        await fileLoad();

    } catch (error) {
        notify(error.message);
    }
}

// ==========================================================
// RENAME FILE
// ==========================================================

async function renameFile(oldName) {
    const newName = prompt(
        'Masukkan nama baru:',
        oldName
    );

    if (newName === null || newName.trim() === '') {
        return;
    }

    const name = newName.trim();

    if (
        name === '.' ||
        name === '..' ||
        name.includes('/') ||
        name.includes('\\') ||
        name.includes('\0')
    ) {
        notify('Nama baru tidak valid.');
        return;
    }

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'rename',
                    path: joinPath(currentPath, oldName),
                    name
                })
            }
        );

        notify(data.message || 'Nama berhasil diubah.');

        await fileLoad();

    } catch (error) {
        notify(error.message);
    }
}

// ==========================================================
// DELETE FILE
// ==========================================================

async function deleteFile(name) {
    if (!confirm(
        `Hapus "${name}"? Tindakan ini tidak dapat dibatalkan.`
    )) {
        return;
    }

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'delete',
                    path: joinPath(currentPath, name)
                })
            }
        );

        notify(data.message || 'Item berhasil dihapus.');

        await fileLoad();

    } catch (error) {
        notify(error.message);
    }
}

// ==========================================================
// BREADCRUMB NAVIGATION
// ==========================================================

function navigateBreadcrumb(index) {
    if (index === -1) {
        currentPath = '';
    } else {
        currentPath = currentPath
            .split('/')
            .filter(Boolean)
            .slice(0, index + 1)
            .join('/');
    }

    fileLoad();
}

// ==========================================================
// EVENT LISTENERS
// ==========================================================

function bindEvents() {
    $('server-type').addEventListener(
        'change',
        updateEntryField
    );

    document.querySelectorAll('.nav-item').forEach(button => {
        button.addEventListener('click', () => {
            switchPage(button.dataset.page);

            if (button.dataset.page === 'files') {
                renderFileServerOptions();
                fileLoad();
            }
        });
    });

    // Server actions: one delegated listener only
    document.addEventListener('click', event => {
        const button = event.target.closest('[data-action]');

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (!id) return;

        if (action === 'logs') {
            viewLogs(id);
        } else if (action === 'files') {
            showFileManager(id);
        } else {
            serverAction(action, id);
        }
    });

    $('file-server').addEventListener('change', event => {
        fileServerId = event.target.value;
        currentPath = '';
        fileLoad();
    });

    $('file-list').addEventListener('click', event => {
        const open = event.target.closest('[data-file-open]');
        const rename = event.target.closest('[data-file-rename]');
        const remove = event.target.closest('[data-file-delete]');

        if (open) {
            const name = open.dataset.fileOpen;
            const type = open.dataset.fileType;

            if (type === 'directory') {
                currentPath = joinPath(currentPath, name);
                fileLoad();

            } else if (type === 'file') {
                openFile(name);

            } else {
                notify(
                    'Symlink tidak dapat dibuka melalui File Manager.'
                );
            }

            return;
        }

        if (rename) {
            renameFile(rename.dataset.fileRename);
            return;
        }

        if (remove) {
            deleteFile(remove.dataset.fileDelete);
        }
    });

    $('file-breadcrumb').addEventListener('click', event => {
        const button = event.target.closest('[data-breadcrumb]');

        if (!button) return;

        navigateBreadcrumb(
            Number(button.dataset.breadcrumb)
        );
    });

    $('file-name-input').addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            fileNameSubmit();
        }
    });

    $('code-editor').addEventListener('input', () => {
        $('editor-status').textContent = 'Unsaved changes';
    });
}

// ==========================================================
// AUTO REFRESH
// ==========================================================

function startAutoRefresh() {
    clearInterval(refreshTimer);

    refreshTimer = setInterval(() => {
        loadData(false);

        if (activeConsoleId) {
            refreshConsole();
        }
    }, 5000);
}

// ==========================================================
// INITIALIZATION
// ==========================================================

function initialize() {
    bindEvents();
    updateEntryField();
    loadData();
    startAutoRefresh();
}

// ==========================================================
// GLOBAL FUNCTIONS FOR HTML onclick
// ==========================================================

window.loadData = loadData;
window.showCreate = showCreate;
window.hideCreate = hideCreate;
window.createServer = createServer;

window.viewLogs = viewLogs;
window.refreshConsole = refreshConsole;
window.hideConsole = hideConsole;

window.serverAction = serverAction;

window.fileLoad = fileLoad;
window.fileCreate = fileCreate;
window.fileNameClose = fileNameClose;
window.fileNameSubmit = fileNameSubmit;
window.saveFile = saveFile;
window.closeEditor = closeEditor;

document.addEventListener(
    'DOMContentLoaded',
    initialize
);
