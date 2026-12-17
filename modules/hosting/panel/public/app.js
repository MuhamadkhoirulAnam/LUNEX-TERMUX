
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
let uploadBusy = false;

let directoryPath = '';
let commandList = [];
let editingCommandId = null;
let commandServerId = '';
let startupLoading = false;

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
            ...(options.body && !(options.body instanceof FormData)
                ? { 'Content-Type': 'application/json' }
                : {}),
            ...(options.headers || {})
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(`Invalid response (HTTP ${response.status}).`);
    }

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message ||
            data.output ||
            `Request failed (HTTP ${response.status}).`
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

function isZipFile(name) {
    return String(name).toLowerCase().endsWith('.zip');
}

function setButtonLoading(button, state, label = 'Processing...') {
    if (!button) return;

    if (state) {
        if (!button.dataset.originalText) {
            button.dataset.originalText = button.textContent;
        }

        button.textContent = label;
        button.disabled = true;
    } else {
        button.textContent =
            button.dataset.originalText || button.textContent;

        delete button.dataset.originalText;
        button.disabled = false;
    }
}

function serverExists(id) {
    return servers.some(server => String(server.id) === String(id));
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
                No servers registered. Click Create Server to get started.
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
                servers.filter(server => server.status === 'running').length;
        }

        renderServers();
        renderFileServerOptions();
        renderCommandServerOptions();
        renderStartupServerOptions();

    } catch (error) {
        if (showError) notify(error.message);
    } finally {
        loading = false;
    }
}

// ==========================================================
// SERVER ACTIONS
// ==========================================================

async function serverAction(action, id) {
    if (!['start', 'stop', 'restart', 'delete'].includes(action)) {
        notify('Invalid server action.');
        return;
    }

    const labels = {
        start: 'start',
        stop: 'stop',
        restart: 'restart'
    };

    if (action === 'delete') {
        const server = servers.find(
            item => String(item.id) === String(id)
        );

        if (server && server.status === 'running') {
            notify('Stop the server before removing it.');
            return;
        }

        const confirmation =
            `Remove server ${id} from LUNEX Hosting Panel?\n\n` +
            'Only the panel registration will be removed.\n' +
            'Project files and source code will not be deleted.';

        if (!confirm(confirmation)) return;

    } else {
        if (!confirm(`Are you sure you want to ${labels[action]} ${id}?`)) {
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

        notify(
            data.message ||
            `Server ${id} ${action === 'delete' ? 'removed' : action + 'ed'}.`
        );

    } catch (error) {
        notify(error.message);
    }
}

// ==========================================================
// CREATE SERVER
// ==========================================================

function showCreate() {
    if (!$('create-panel')) return;

    $('create-panel').hidden = false;
    updateEntryField();
}

function hideCreate() {
    if ($('create-panel')) {
        $('create-panel').hidden = true;
    }
}

function updateEntryField() {
    if (!$('entry-field') || !$('server-type')) return;

    $('entry-field').hidden =
        $('server-type').value !== 'node';
}

async function createServer() {
    const type = $('server-type')?.value;
    const port = $('server-port')?.value.trim();
    const directory = $('server-directory')?.value.trim();
    const entry = $('server-entry')?.value.trim();

    if (!port || !directory) {
        notify('Port and directory are required.');
        return;
    }

    const portNumber = Number(port);

    if (
        !Number.isInteger(portNumber) ||
        portNumber < 1 ||
        portNumber > 65535
    ) {
        notify('Port must be between 1 and 65535.');
        return;
    }

    if (type === 'node' && !entry) {
        notify('Node.js entry point is required.');
        return;
    }

    const button = document.querySelector(
        '#create-panel .primary-btn'
    );

    setButtonLoading(button, true, 'Creating...');

    try {
        const data = await api('/api/start', {
            method: 'POST',
            body: JSON.stringify({
                type,
                port: portNumber,
                directory,
                entry
            })
        });

        hideCreate();

        notify(data.message || 'Server created successfully.');

        await loadData(false);

    } catch (error) {
        notify(error.message);
    } finally {
        setButtonLoading(button, false);
    }
}

// ==========================================================
// DIRECTORY BROWSER
// Backend response:
// { success, current, parent, directories: [{name, path}] }
// ==========================================================

function directoryBrowse() {
    directoryPath = '';

    if ($('directory-browser-panel')) {
        $('directory-browser-panel').hidden = false;
    }

    directoryLoad('');
}

function directoryClose() {
    if ($('directory-browser-panel')) {
        $('directory-browser-panel').hidden = true;
    }
}

async function directoryLoad(path = directoryPath) {
    const container = $('directory-list');

    if (!container) return;

    container.innerHTML = `
        <div class="file-empty">Loading directories...</div>
    `;

    try {
        const query = new URLSearchParams({ path });

        const data = await api(
            `/api/directories?${query.toString()}`
        );

        directoryPath = data.current ?? path;

        if ($('directory-current-path')) {
            $('directory-current-path').textContent =
                directoryPath || '/';
        }

        const directories = Array.isArray(data.directories)
            ? data.directories
            : [];

        if (!directories.length) {
            container.innerHTML = `
                <div class="file-empty">
                    No subdirectories found.
                </div>
            `;
            return;
        }

        container.innerHTML = directories.map(item => `
            <button type="button" class="directory-item"
                data-directory-path="${escapeHTML(item.path)}">
                <span>📁</span>
                <span>${escapeHTML(item.name)}</span>
                <span class="directory-arrow">›</span>
            </button>
        `).join('');

    } catch (error) {
        container.innerHTML = `
            <div class="file-empty">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

function directoryGoHome() {
    directoryLoad('');
}

async function directoryGoUp() {
    try {
        const query = new URLSearchParams({
            path: directoryPath
        });

        const data = await api(
            `/api/directories?${query.toString()}`
        );

        directoryLoad(data.parent ?? '');

    } catch (error) {
        notify(error.message);
    }
}

function directorySelect() {
    if (!$('server-directory')) return;

    if (!directoryPath) {
        notify('Select a directory first.');
        return;
    }

    $('server-directory').value = directoryPath;

    directoryClose();
}

function bindDirectoryEvents() {
    const container = $('directory-list');

    if (!container) return;

    container.addEventListener('click', event => {
        const button = event.target.closest('[data-directory-path]');

        if (!button) return;

        directoryLoad(button.dataset.directoryPath);
    });
}

// ==========================================================
// CONSOLE LOGS
// ==========================================================

async function viewLogs(id) {
    activeConsoleId = id;

    if ($('console-title')) {
        $('console-title').textContent = `Console Logs - ${id}`;
    }

    if ($('console-output')) {
        $('console-output').textContent = 'Loading server logs...';
    }

    if ($('console-panel')) {
        $('console-panel').hidden = false;
    }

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

        if ($('console-output')) {
            $('console-output').textContent =
                data.logs || 'No logs available.';

            $('console-output').scrollTop =
                $('console-output').scrollHeight;
        }

    } catch (error) {
        if (
            activeConsoleId === requestedId &&
            $('console-output')
        ) {
            $('console-output').textContent = error.message;
        }
    }
}

function hideConsole() {
    if ($('console-panel')) {
        $('console-panel').hidden = true;
    }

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
        'editor',
        'commands',
        'startup'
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
        editor: 'Code Editor',
        commands: 'Custom Commands',
        startup: 'Startup Configuration'
    };

    if ($('page-title')) {
        $('page-title').textContent = titles[page];
    }

    if (page === 'commands') {
        renderCommandServerOptions();
        commandLoad();
    }

    if (page === 'startup') {
        renderStartupServerOptions();
        startupLoad();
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

    if (serverExists(previous)) {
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
            <div class="file-empty">This directory is empty.</div>
        `;
        return;
    }

    container.innerHTML = files.map(file => {
        const name = escapeHTML(file.name);
        const isDirectory = file.type === 'directory';
        const isSymlink = file.type === 'symlink';
        const isZip = !isDirectory && !isSymlink &&
            isZipFile(file.name);

        const icon = isDirectory
            ? '📁'
            : isSymlink
                ? '🔗'
                : isZip
                    ? '🗜️'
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
                                : isZip
                                    ? 'ZIP Archive'
                                    : formatSize(file.size)
                    }
                </span>

                <div class="file-row-actions">
                    ${
                        isSymlink
                            ? '<span>Protected</span>'
                            : `
                                ${
                                    isZip
                                        ? `
                                            <button
                                                data-file-extract="${name}">
                                                Extract
                                            </button>
                                        `
                                        : ''
                                }

                                <button data-file-rename="${name}">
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

    if (size < 1024) return `${size} B`;

    if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`;
    }

    if (size < 1024 * 1024 * 1024) {
        return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    }

    return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function fileLoad() {
    if (!fileServerId) {
        if ($('file-list')) {
            $('file-list').innerHTML = `
                <div class="file-empty">Select a server first.</div>
            `;
        }
        return;
    }

    if ($('file-list')) {
        $('file-list').innerHTML = `
            <div class="file-empty">Loading files...</div>
        `;
    }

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
        if ($('file-list')) {
            $('file-list').innerHTML = `
                <div class="file-empty">
                    ${escapeHTML(error.message)}
                </div>
            `;
        }
    }
}

// ==========================================================
// UPLOAD FILES
// ==========================================================

function fileChooseUpload() {
    if (!fileServerId) {
        notify('Select a server first.');
        return;
    }

    if (uploadBusy) {
        notify('An upload is already running.');
        return;
    }

    const picker = $('file-upload-input');

    if (!picker) {
        notify('Upload input not found.');
        return;
    }

    picker.value = '';
    picker.click();
}

function setUploadProgress(percent, label) {
    const status = $('upload-status');
    const progress = $('upload-progress');

    if (status) status.hidden = false;

    if (progress) {
        progress.value = Math.max(0, Math.min(100, percent));
    }

    if ($('upload-status-percent')) {
        $('upload-status-percent').textContent =
            `${Math.round(percent)}%`;
    }

    if ($('upload-status-label')) {
        $('upload-status-label').textContent = label;
    }
}

function hideUploadProgress() {
    if ($('upload-status')) {
        $('upload-status').hidden = true;
    }
}

async function uploadFiles(fileList) {
    if (!fileServerId || uploadBusy) return;

    const files = Array.from(fileList || []);

    if (!files.length) return;

    uploadBusy = true;

    const uploadButton = document.querySelector(
        '[onclick="fileChooseUpload()"]'
    );

    if (uploadButton) uploadButton.disabled = true;

    try {
        const formData = new FormData();

        for (const file of files) {
            formData.append('files', file, file.name);
        }

        const query = new URLSearchParams({
            path: currentPath
        });

        setUploadProgress(0, `Uploading ${files.length} file(s)...`);

        const result = await uploadRequest(
            `/api/upload/${encodeURIComponent(fileServerId)}?${query}`,
            formData
        );

        setUploadProgress(
            100,
            result.message || 'Upload complete.'
        );

        notify(result.message || 'Upload completed successfully.');

        await fileLoad();

    } catch (error) {
        setUploadProgress(0, `Upload failed: ${error.message}`);
        notify(error.message);

    } finally {
        uploadBusy = false;

        if (uploadButton) uploadButton.disabled = false;

        setTimeout(hideUploadProgress, 3500);
    }
}

function uploadRequest(url, formData) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open('POST', url, true);

        xhr.upload.addEventListener('progress', event => {
            if (!event.lengthComputable) return;

            const percent = event.loaded / event.total * 100;

            setUploadProgress(
                percent,
                `Uploading ${formatSize(event.loaded)} / ${formatSize(event.total)}`
            );
        });

        xhr.addEventListener('load', () => {
            let data;

            try {
                data = JSON.parse(xhr.responseText);
            } catch {
                reject(new Error(
                    `Invalid upload response (HTTP ${xhr.status}).`
                ));
                return;
            }

            if (
                xhr.status < 200 ||
                xhr.status >= 300 ||
                data.success === false
            ) {
                reject(new Error(
                    data.message ||
                    data.output ||
                    `Upload failed (HTTP ${xhr.status}).`
                ));
                return;
            }

            resolve(data);
        });

        xhr.addEventListener('error', () => {
            reject(new Error('Connection lost during upload.'));
        });

        xhr.addEventListener('abort', () => {
            reject(new Error('Upload cancelled.'));
        });

        xhr.send(formData);
    });
}

// ==========================================================
// EXTRACT ZIP
// ==========================================================

async function extractZip(name) {
    if (!fileServerId) {
        notify('Select a server first.');
        return;
    }

    if (!confirm(
        `Extract "${name}" into the current directory?\n\n` +
        `Location: /${currentPath}`
    )) {
        return;
    }

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'extract',
                    path: currentPath,
                    name
                })
            }
        );

        notify(data.message || `Extracted ${name}.`);

        await fileLoad();

    } catch (error) {
        notify(`Extraction failed: ${error.message}`);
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
        !['.env', '.gitignore', 'Dockerfile', 'Makefile'].includes(name)
    ) {
        notify('This file type is not supported by the text editor.');
        return;
    }

    try {
        if ($('editor-filename')) {
            $('editor-filename').textContent = name;
        }

        if ($('editor-path')) {
            $('editor-path').textContent = file;
        }

        if ($('editor-language')) {
            $('editor-language').textContent =
                extension.toUpperCase() || 'TEXT';
        }

        if ($('editor-status')) {
            $('editor-status').textContent = 'Loading...';
        }

        if ($('code-editor')) {
            $('code-editor').value = '';
        }

        switchPage('editor');

        const query = new URLSearchParams({ path: file });

        const data = await api(
            `/api/file/${encodeURIComponent(fileServerId)}?${query}`
        );

        editingFile = file;

        if ($('code-editor')) {
            $('code-editor').value = data.content ?? '';
        }

        if ($('editor-status')) {
            $('editor-status').textContent = 'Loaded';
        }

    } catch (error) {
        switchPage('files');
        notify(error.message);
    }
}

async function saveFile() {
    if (!editingFile || !fileServerId) {
        notify('No file is currently open.');
        return;
    }

    const button = document.querySelector(
        '.editor-actions .primary-btn'
    );

    setButtonLoading(button, true, 'Saving...');

    if ($('editor-status')) {
        $('editor-status').textContent = 'Saving...';
    }

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'save',
                    path: editingFile,
                    content: $('code-editor')?.value ?? ''
                })
            }
        );

        if ($('editor-status')) {
            $('editor-status').textContent = 'Saved';
        }

        notify(data.message || 'File saved successfully.');

    } catch (error) {
        if ($('editor-status')) {
            $('editor-status').textContent = 'Save failed';
        }

        notify(error.message);

    } finally {
        setButtonLoading(button, false);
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
    if (!fileServerId) {
        notify('Select a server first.');
        return;
    }

    fileNameAction = type;

    if ($('file-name-title')) {
        $('file-name-title').textContent =
            type === 'folder' ? 'Create Folder' : 'Create File';
    }

    if ($('file-name-label')) {
        $('file-name-label').textContent =
            type === 'folder' ? 'Folder Name' : 'File Name';
    }

    if ($('file-name-input')) {
        $('file-name-input').value = '';
    }

    if ($('file-name-panel')) {
        $('file-name-panel').hidden = false;
    }

    $('file-name-input')?.focus();
}

function fileNameClose() {
    if ($('file-name-panel')) {
        $('file-name-panel').hidden = true;
    }
}

async function fileNameSubmit() {
    const name = $('file-name-input')?.value.trim();

    if (
        !name ||
        name === '.' ||
        name === '..' ||
        name.includes('/') ||
        name.includes('\\') ||
        name.includes('\0')
    ) {
        notify('Invalid file or folder name.');
        return;
    }

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: fileNameAction === 'folder' ? 'mkdir' : 'create',
                    path: currentPath,
                    name
                })
            }
        );

        fileNameClose();

        notify(data.message || 'Created successfully.');

        await fileLoad();

    } catch (error) {
        notify(error.message);
    }
}

// ==========================================================
// RENAME FILE
// ==========================================================

async function renameFile(oldName) {
    const newName = prompt('Enter the new name:', oldName);

    if (newName === null || newName.trim() === '') return;

    const name = newName.trim();

    if (
        name === '.' ||
        name === '..' ||
        name.includes('/') ||
        name.includes('\\') ||
        name.includes('\0')
    ) {
        notify('Invalid name.');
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

        notify(data.message || 'Renamed successfully.');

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
        `Delete "${name}"?\n\nThis action cannot be undone.`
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

        notify(data.message || 'Deleted successfully.');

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
// CUSTOM COMMANDS
// Backend API:
// GET  /api/commands/:serverId
// POST /api/commands/:serverId       { commands: [...] }
// POST /api/commands/:serverId/run   { commandId }
// ==========================================================

function renderCommandServerOptions() {
    const select = $('command-server');
    if (!select) return;

    const previous = commandServerId || select.value;

    select.innerHTML = servers.length
        ? servers.map(server => `
            <option value="${escapeHTML(server.id)}">
                ${escapeHTML(server.id)}
                (${escapeHTML(server.status)})
            </option>
        `).join('')
        : '<option value="">No servers available</option>';

    if (serverExists(previous)) {
        select.value = previous;
    } else {
        commandServerId = select.value || '';
    }

    commandServerId = select.value || '';
}

function getCommandServerId() {
    const select = $('command-server');

    if (select?.value) {
        commandServerId = select.value;
    }

    return commandServerId;
}

async function commandLoad() {
    const container = $('custom-command-list');
    const serverId = getCommandServerId();

    if (!container) return;

    if (!serverId) {
        commandList = [];

        container.innerHTML = `
            <div class="file-empty">
                Create a server first to manage custom commands.
            </div>
        `;

        return;
    }

    container.innerHTML = `
        <div class="file-empty">Loading commands...</div>
    `;

    try {
        const data = await api(
            `/api/commands/${encodeURIComponent(serverId)}`
        );

        if (getCommandServerId() !== serverId) return;

        commandList = Array.isArray(data.commands)
            ? data.commands
            : [];

        commandRender();

    } catch (error) {
        commandList = [];

        container.innerHTML = `
            <div class="file-empty">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

async function commandPersist(nextCommands, successMessage) {
    const serverId = getCommandServerId();

    if (!serverId) {
        throw new Error('Select a server first.');
    }

    const data = await api(
        `/api/commands/${encodeURIComponent(serverId)}`,
        {
            method: 'POST',
            body: JSON.stringify({
                commands: nextCommands
            })
        }
    );

    commandList = nextCommands;

    commandRender();

    if (successMessage) {
        notify(data.message || successMessage);
    }

    return data;
}

function commandRender() {
    const container = $('custom-command-list');

    if (!container) return;

    if (!commandList.length) {
        container.innerHTML = `
            <div class="file-empty">
                No custom commands found. Add your first command.
            </div>
        `;
        return;
    }

    container.innerHTML = commandList.map(command => `
        <article class="custom-command-card">
            <div class="custom-command-heading">
                <div>
                    <strong>${escapeHTML(command.name)}</strong>
                    <p>${escapeHTML(command.description || 'No description')}</p>
                </div>
            </div>

            <pre class="custom-command-script">${escapeHTML(command.command)}</pre>

            <div class="custom-command-actions">
                <button class="primary-btn"
                    data-command-run="${escapeHTML(command.id)}">
                    Run
                </button>

                <button
                    data-command-edit="${escapeHTML(command.id)}">
                    Edit
                </button>

                <button class="danger"
                    data-command-delete="${escapeHTML(command.id)}">
                    Delete
                </button>
            </div>
        </article>
    `).join('');
}

function commandCreate() {
    if (!getCommandServerId()) {
        notify('Select a server first.');
        return;
    }

    editingCommandId = null;

    if ($('command-modal-title')) {
        $('command-modal-title').textContent = 'Add Custom Command';
    }

    if ($('command-id')) $('command-id').value = '';
    if ($('command-name')) $('command-name').value = '';
    if ($('command-description')) $('command-description').value = '';
    if ($('command-script')) $('command-script').value = '';

    if ($('command-modal')) {
        $('command-modal').hidden = false;
    }
}

function commandEdit(id) {
    const command = commandList.find(
        item => String(item.id) === String(id)
    );

    if (!command) {
        notify('Command not found.');
        return;
    }

    editingCommandId = id;

    if ($('command-modal-title')) {
        $('command-modal-title').textContent = 'Edit Custom Command';
    }

    if ($('command-id')) $('command-id').value = id;
    if ($('command-name')) $('command-name').value = command.name || '';
    if ($('command-description')) {
        $('command-description').value = command.description || '';
    }
    if ($('command-script')) {
        $('command-script').value = command.command || '';
    }

    if ($('command-modal')) {
        $('command-modal').hidden = false;
    }
}

function commandModalClose() {
    if ($('command-modal')) {
        $('command-modal').hidden = true;
    }
}

async function commandSave() {
    const serverId = getCommandServerId();

    if (!serverId) {
        notify('Select a server first.');
        return;
    }

    const name = $('command-name')?.value.trim();
    const description = $('command-description')?.value.trim() || '';
    const commandText = $('command-script')?.value.trim();

    if (!name || !commandText) {
        notify('Command name and command are required.');
        return;
    }

    const button = document.querySelector(
        '#command-modal .primary-btn'
    );

    setButtonLoading(button, true, 'Saving...');

    try {
        let nextCommands = [...commandList];

        if (editingCommandId !== null) {
            const index = nextCommands.findIndex(
                item => String(item.id) === String(editingCommandId)
            );

            if (index === -1) {
                throw new Error('Command not found.');
            }

            nextCommands[index] = {
                ...nextCommands[index],
                name,
                description,
                command: commandText
            };
        } else {
            const id = (
                globalThis.crypto?.randomUUID?.() ||
                `cmd_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
            );

            nextCommands.push({
                id,
                name,
                description,
                command: commandText
            });
        }

        await commandPersist(
            nextCommands,
            'Command saved successfully.'
        );

        commandModalClose();

    } catch (error) {
        notify(error.message);
    } finally {
        setButtonLoading(button, false);
    }
}

async function commandDelete(id) {
    const command = commandList.find(
        item => String(item.id) === String(id)
    );

    if (!confirm(
        `Delete command "${command?.name || id}"?`
    )) {
        return;
    }

    try {
        const nextCommands = commandList.filter(
            item => String(item.id) !== String(id)
        );

        await commandPersist(
            nextCommands,
            'Command deleted successfully.'
        );

    } catch (error) {
        notify(error.message);
    }
}

async function commandRun(id) {
    const command = commandList.find(
        item => String(item.id) === String(id)
    );

    if (!command) {
        notify('Command not found.');
        return;
    }

    const serverId = getCommandServerId();

    if (!serverId) {
        notify('Select a server first.');
        return;
    }

    if (!confirm(
        `Execute "${command.name}"?\n\n` +
        'This command will run locally with Termux user permissions.'
    )) {
        return;
    }

    const output = $('command-output');

    if (output) {
        output.textContent =
            `Executing: ${command.name}\nPlease wait...`;
    }

    try {
        const data = await api(
            `/api/commands/${encodeURIComponent(serverId)}/run`,
            {
                method: 'POST',
                body: JSON.stringify({
                    commandId: id
                })
            }
        );

        const result =
            data.output ||
            data.result ||
            'Command completed.';

        if (output) {
            output.textContent =
                `Server: ${serverId}\n` +
                `Command: ${command.name}\n` +
                `Exit Code: ${data.exitCode ?? 0}\n\n` +
                result;
        }

        notify(data.message || 'Command execution completed.');

    } catch (error) {
        if (output) {
            output.textContent = `Execution failed:\n${error.message}`;
        }

        notify(error.message);
    }
}

function commandClearOutput() {
    if ($('command-output')) {
        $('command-output').textContent = 'No command executed yet.';
    }
}

// ==========================================================
// STARTUP CONFIGURATION
// Backend API:
// GET  /api/startup/:id
// POST /api/startup/:id
//      { startupCommand, installCommand, entry, environment }
// POST /api/install/:id
// ==========================================================

function renderStartupServerOptions() {
    const select = $('startup-server');

    if (!select) return;

    const previous = select.value;

    select.innerHTML = servers.length
        ? servers.map(server => `
            <option value="${escapeHTML(server.id)}">
                ${escapeHTML(server.id)}
            </option>
        `).join('')
        : '<option value="">No servers available</option>';

    if (serverExists(previous)) {
        select.value = previous;
    }

    if (!select.value && servers.length) {
        select.value = servers[0].id;
    }
}

function environmentAdd(key = '', value = '') {
    const container = $('environment-list');

    if (!container) return;

    const row = document.createElement('div');

    row.className = 'environment-row';

    row.innerHTML = `
        <input class="environment-key"
            placeholder="VARIABLE_NAME">

        <input class="environment-value"
            placeholder="Variable value">

        <button type="button" class="danger"
            data-environment-remove>
            Remove
        </button>
    `;

    row.querySelector('.environment-key').value = key;
    row.querySelector('.environment-value').value = value;

    container.appendChild(row);
}

function environmentRead() {
    const environment = {};

    document.querySelectorAll('.environment-row').forEach(row => {
        const key = row.querySelector('.environment-key').value.trim();
        const value = row.querySelector('.environment-value').value;

        if (!key) return;

        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
            throw new Error(`Invalid environment variable name: ${key}`);
        }

        environment[key] = value;
    });

    return environment;
}

async function startupLoad() {
    if (startupLoading) return;

    const id = $('startup-server')?.value;

    if (!id) return;

    startupLoading = true;

    const status = $('startup-status');

    if (status) {
        status.hidden = false;
        status.textContent = 'Loading configuration...';
    }

    try {
        const data = await api(
            `/api/startup/${encodeURIComponent(id)}`
        );

        if ($('startup-server')?.value !== id) return;

        const config = data.config || data;

        if ($('startup-command')) {
            $('startup-command').value =
                config.startupCommand ??
                config.startupCommandText ??
                '';
        }

        if ($('install-command')) {
            $('install-command').value =
                config.installCommand ?? '';
        }

        if ($('startup-main-file')) {
            $('startup-main-file').value =
                config.entry ??
                config.mainFile ??
                '';
        }

        const environment = config.environment || {};

        if ($('environment-list')) {
            $('environment-list').innerHTML = '';
        }

        Object.entries(environment).forEach(([key, value]) => {
            environmentAdd(key, value);
        });

        if (!Object.keys(environment).length) {
            environmentAdd();
        }

        if (status) {
            status.textContent = 'Configuration loaded.';
        }

    } catch (error) {
        if (status) {
            status.textContent =
                `Unable to load configuration: ${error.message}`;
        }

        notify(error.message);

    } finally {
        startupLoading = false;
    }
}

async function startupSave() {
    const id = $('startup-server')?.value;

    if (!id) {
        notify('Select a server first.');
        return;
    }

    let environment;

    try {
        environment = environmentRead();
    } catch (error) {
        notify(error.message);
        return;
    }

    const config = {
        startupCommand: $('startup-command')?.value.trim() || '',
        installCommand: $('install-command')?.value.trim() || '',
        entry: $('startup-main-file')?.value.trim() || '',
        environment
    };

    const button = document.querySelector(
        '#startup-page .config-actions .primary-btn'
    );

    setButtonLoading(button, true, 'Saving...');

    try {
        const data = await api(
            `/api/startup/${encodeURIComponent(id)}`,
            {
                method: 'POST',
                body: JSON.stringify(config)
            }
        );

        if ($('startup-status')) {
            $('startup-status').hidden = false;
            $('startup-status').textContent =
                data.message || 'Configuration saved successfully.';
        }

        notify(data.message || 'Startup configuration saved.');

    } catch (error) {
        notify(error.message);

        if ($('startup-status')) {
            $('startup-status').hidden = false;
            $('startup-status').textContent = error.message;
        }

    } finally {
        setButtonLoading(button, false);
    }
}

async function startupInstall() {
    const id = $('startup-server')?.value;

    if (!id) {
        notify('Select a server first.');
        return;
    }

    if (!confirm(
        `Run the install command for server "${id}"?`
    )) {
        return;
    }

    const button = document.querySelector(
        '#startup-page .config-actions button:last-child'
    );

    setButtonLoading(button, true, 'Installing...');

    try {
        const data = await api(
            `/api/install/${encodeURIComponent(id)}`,
            {
                method: 'POST',
                body: JSON.stringify({})
            }
        );

        const output =
            data.output ||
            data.message ||
            'Installation completed.';

        if ($('startup-status')) {
            $('startup-status').hidden = false;
            $('startup-status').textContent = output;
        }

        notify(data.message || 'Install command completed.');

    } catch (error) {
        notify(error.message);

        if ($('startup-status')) {
            $('startup-status').hidden = false;
            $('startup-status').textContent = error.message;
        }

    } finally {
        setButtonLoading(button, false);
    }
}

// ==========================================================
// EVENT LISTENERS
// ==========================================================

function bindEvents() {
    $('server-type')?.addEventListener(
        'change',
        updateEntryField
    );

    document.querySelectorAll('.nav-item').forEach(button => {
        button.addEventListener('click', () => {
            switchPage(button.dataset.page);
        });
    });

    document.addEventListener('click', event => {
        const button = event.target.closest('[data-action]');

        if (button) {
            const action = button.dataset.action;
            const id = button.dataset.id;

            if (id) {
                if (action === 'logs') {
                    viewLogs(id);
                } else if (action === 'files') {
                    showFileManager(id);
                } else {
                    serverAction(action, id);
                }
            }
        }

        const commandRunButton =
            event.target.closest('[data-command-run]');

        const commandEditButton =
            event.target.closest('[data-command-edit]');

        const commandDeleteButton =
            event.target.closest('[data-command-delete]');

        if (commandRunButton) {
            commandRun(commandRunButton.dataset.commandRun);
        }

        if (commandEditButton) {
            commandEdit(commandEditButton.dataset.commandEdit);
        }

        if (commandDeleteButton) {
            commandDelete(commandDeleteButton.dataset.commandDelete);
        }

        const envRemove =
            event.target.closest('[data-environment-remove]');

        if (envRemove) {
            envRemove.closest('.environment-row')?.remove();
        }
    });

    $('file-server')?.addEventListener('change', event => {
        fileServerId = event.target.value;
        currentPath = '';
        fileLoad();
    });

    $('command-server')?.addEventListener('change', event => {
        commandServerId = event.target.value;
        commandList = [];
        commandLoad();
    });

    $('startup-server')?.addEventListener('change', () => {
        startupLoad();
    });

    $('file-upload-input')?.addEventListener('change', event => {
        uploadFiles(event.target.files);
    });

    $('file-list')?.addEventListener('click', event => {
        const open = event.target.closest('[data-file-open]');
        const rename = event.target.closest('[data-file-rename]');
        const remove = event.target.closest('[data-file-delete]');
        const extract = event.target.closest('[data-file-extract]');

        if (extract) {
            extractZip(extract.dataset.fileExtract);
            return;
        }

        if (open) {
            const name = open.dataset.fileOpen;
            const type = open.dataset.fileType;

            if (type === 'directory') {
                currentPath = joinPath(currentPath, name);
                fileLoad();
            } else if (type === 'file') {
                openFile(name);
            } else {
                notify('Symbolic links cannot be opened.');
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

    $('file-breadcrumb')?.addEventListener('click', event => {
        const button = event.target.closest('[data-breadcrumb]');

        if (!button) return;

        navigateBreadcrumb(Number(button.dataset.breadcrumb));
    });

    $('file-name-input')?.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            fileNameSubmit();
        }
    });

    $('code-editor')?.addEventListener('input', () => {
        if ($('editor-status')) {
            $('editor-status').textContent = 'Unsaved changes';
        }
    });

    $('command-script')?.addEventListener('keydown', event => {
        if (
            (event.ctrlKey || event.metaKey) &&
            event.key === 'Enter'
        ) {
            commandSave();
        }
    });

    bindDirectoryEvents();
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
window.fileChooseUpload = fileChooseUpload;
window.fileNameClose = fileNameClose;
window.fileNameSubmit = fileNameSubmit;
window.saveFile = saveFile;
window.closeEditor = closeEditor;

window.directoryBrowse = directoryBrowse;
window.directoryClose = directoryClose;
window.directoryLoad = directoryLoad;
window.directoryGoHome = directoryGoHome;
window.directoryGoUp = directoryGoUp;
window.directorySelect = directorySelect;

window.commandCreate = commandCreate;
window.commandModalClose = commandModalClose;
window.commandSave = commandSave;
window.commandClearOutput = commandClearOutput;
window.commandLoad = commandLoad;

window.startupLoad = startupLoad;
window.startupSave = startupSave;
window.startupInstall = startupInstall;

window.environmentAdd = environmentAdd;

document.addEventListener('DOMContentLoaded', initialize);
