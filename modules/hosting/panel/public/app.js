
'use strict';

const $ = id => document.getElementById(id);

let servers = [];
let toastTimer = null;
let refreshTimer = null;
let loading = false;
let activeConsoleId = null;

let fileServerId = '';
let currentPath = '';
let fileSelectionMode = false;
let selectedFileItems = new Set();
let editingFile = '';
let fileNameAction = 'file';
let uploadBusy = false;

let directoryPath = '';
let directoryParent = '';

let commandList = [];
let editingCommandId = null;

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


// ==========================================================
// LUNEX CUSTOM DIALOG
// ==========================================================

function lunexDialog(options = {}) {
    return new Promise(resolve => {
        const overlay = $('lunex-dialog');
        const title = $('lunex-dialog-title');
        const message = $('lunex-dialog-message');
        const input = $('lunex-dialog-input');
        const cancel = $('lunex-dialog-cancel');
        const confirm = $('lunex-dialog-confirm');

        if (!overlay || !title || !message || !input || !cancel || !confirm) {
            resolve(options.type === 'prompt' ? null : false);
            return;
        }

        const type = options.type || 'confirm';
        let completed = false;

        title.textContent = options.title || (
            type === 'prompt' ? 'Rename' :
            type === 'alert' ? 'Notice' : 'Confirm Action'
        );

        message.textContent = String(options.message || '');
        input.value = options.defaultValue || '';
        input.hidden = type !== 'prompt';
        cancel.hidden = type === 'alert';
        confirm.textContent = options.confirmText || (
            type === 'alert' ? 'OK' :
            type === 'prompt' ? 'Save' : 'Confirm'
        );
        cancel.textContent = options.cancelText || 'Cancel';

        function finish(value) {
            if (completed) return;
            completed = true;
            overlay.hidden = true;
            resolve(value);
        }

        confirm.onclick = () => {
            finish(type === 'prompt' ? input.value : true);
        };

        cancel.onclick = () => {
            finish(type === 'prompt' ? null : false);
        };

        overlay.onclick = event => {
            if (event.target === overlay) {
                finish(type === 'prompt' ? null : false);
            }
        };

        input.onkeydown = event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                finish(input.value);
            }
            if (event.key === 'Escape') finish(null);
        };

        overlay.hidden = false;

        if (type === 'prompt') input.focus();
        else confirm.focus();
    });
}

async function lunexConfirm(message) {
    return await lunexDialog({
        type: 'confirm',
        message
    });
}

async function lunexPrompt(message, defaultValue = '') {
    return await lunexDialog({
        type: 'prompt',
        message,
        defaultValue
    });
}

async function lunexAlert(message) {
    await lunexDialog({
        type: 'alert',
        message
    });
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

        button.disabled = false;
        delete button.dataset.originalText;
    }
}

// ==========================================================
// SERVER MANAGEMENT
// ==========================================================

function serverCard(server) {
    const running = server.status === 'running';
    const id = escapeHTML(server.id);
    const name = escapeHTML(server.name || server.id);

    return `
        <article class="server-card ${running ? "is-running" : "is-stopped"}">
            <div class="server-top">
                <div class="server-name">${name}</div>

                <span class="status ${running ? 'running' : 'stopped'}">
                    ${running ? 'RUNNING' : 'STOPPED'}
                </span>
            </div>

            <div class="server-meta">
                <div class="server-meta-item">
                    <span class="meta-icon">⚙</span>
                    <div><small>SERVER TYPE</small><strong>${escapeHTML(server.type || '-')}</strong></div>
                </div>
                <div class="server-meta-item">
                    <span class="meta-icon">⇄</span>
                    <div><small>PORT</small><strong>${escapeHTML(server.port || '-')}</strong></div>
                </div>
                <div class="server-meta-item">
                    <span class="meta-icon">⌘</span>
                    <div><small>PROCESS ID</small><strong>${escapeHTML(server.pid || '-')}</strong></div>
                </div>
                <div class="server-meta-item directory-meta">
                    <span class="meta-icon">▣</span>
                    <div><small>DIRECTORY</small><strong>${escapeHTML(server.directory || '-')}</strong></div>
                </div>
            </div>

            <div class="server-actions">
                <button data-action="edit-name" data-id="${id}">
                    Edit Name
                </button>
                ${
                    running
                    ? `
                        <button class="danger"
                            data-action="stop"
                            data-id="${id}">Stop</button>

                        <button data-action="restart"
                            data-id="${id}">Restart</button>
                    `
                    : `
                        <button data-action="start"
                            data-id="${id}">Start</button>

                        <button class="danger"
                            data-action="delete"
                            data-id="${id}">Remove</button>
                    `
                }

                <button data-action="logs" data-id="${id}">
                    Console Logs
                </button>

                <button data-action="files" data-id="${id}">
                    Files
                </button>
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
                servers.filter(s => s.status === 'running').length;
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
    if (action === 'edit-name') {
        const server = servers.find(item => item.id === id);

        if (!server) {
            notify('Server not found.');
            return;
        }

        const enteredName = await lunexPrompt(
            'Enter new server name:',
            server.name || server.id
        );

        if (enteredName === null) return;

        const name = enteredName.trim();

        if (!name || name.length > 60) {
            notify('Server name must be 1-60 characters.');
            return;
        }

        try {
            const data = await api(
                `/api/server-name/${encodeURIComponent(id)}`,
                {
                    method: 'POST',
                    body: JSON.stringify({ name })
                }
            );

            await loadData(false);
            notify(data.message || 'Server name updated.');
        } catch (error) {
            notify(error.message);
        }

        return;
    }

    if (!['start', 'stop', 'restart', 'delete'].includes(action)) {
        notify('Invalid server action.');
        return;
    }

    if (action === 'delete') {
        const server = servers.find(item => item.id === id);

        if (server?.status === 'running') {
            notify('Stop the server before removing it.');
            return;
        }

        if (!await lunexConfirm(
            `Remove server ${id} from LUNEX Hosting Panel?\n\n` +
            'Only the panel registration will be removed.\n' +
            'Project files and source code will not be deleted.'
        )) return;

    } else if (!await lunexConfirm(`Are you sure you want to ${action} ${id}?`)) {
        return;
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
    $('create-panel').hidden = false;
    updateEntryField();
}

function hideCreate() {
    $('create-panel').hidden = true;
}

function updateEntryField() {
    if (!$('entry-field')) return;

    $('entry-field').hidden =
        $('server-type').value !== 'node';
}

async function createServer() {
    const type = $('server-type').value;
    const name = $('server-name').value.trim();
    const port = $('server-port').value.trim();
    const directory = $('server-directory').value.trim();
    const entry = $('server-entry').value.trim();
    const startupCommand = $('server-startup-command').value.trim();

    if (!name) {
        notify('Server name is required.');
        return;
    }

    if (name.length > 60) {
        notify('Server name must be 60 characters or less.');
        return;
    }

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
                name,
                port: portNumber,
                directory,
                entry,
                startupCommand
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
// Backend response: { current, parent, directories }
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
        directoryParent = data.parent ?? '';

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
            <button class="directory-item"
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

function directoryGoUp() {
    if (!directoryParent) {
        notify('You are already at the top directory.');
        return;
    }

    directoryLoad(directoryParent);
}

function directorySelect() {
    if (!$('server-directory')) return;

    $('server-directory').value = directoryPath;
    directoryClose();
}

function bindDirectoryEvents() {
    $('directory-list')?.addEventListener('click', event => {
        const button = event.target.closest('[data-directory-path]');

        if (button) {
            directoryLoad(button.dataset.directoryPath);
        }
    });
}

// ==========================================================
// CONSOLE LOGS
// ==========================================================

async function viewLogs(id) {
    activeConsoleId = id;

    $('console-title').textContent = `Console Logs - ${id}`;
    $('console-output').textContent = 'Loading server logs...';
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
            data.logs || 'No logs available.';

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
        'editor',
        'tools',
        'ai',
        'ai-runtime'
    ];

    if (!pages.includes(page)) return;

    const mobileMenu = $('mobile-nav-menu');
    const mobileToggle = $('mobile-nav-toggle');
    if (mobileMenu) mobileMenu.hidden = true;
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');


    const activeToolTab =
        document.querySelector('[data-tool-tab].active')?.dataset.toolTab
        || 'commands';

    for (const name of pages) {
        if (name === 'tools') {
            const toolsVisible = page === 'tools';

            $('commands-page').hidden =
                !toolsVisible || activeToolTab !== 'commands';

            $('startup-page').hidden =
                !toolsVisible || activeToolTab !== 'startup';

            if ($('tools-tabs')) {
                $('tools-tabs').hidden = !toolsVisible;
            }

            continue;
        }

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
        tools: 'Server Tools',
        ai: 'AI Assistant',
        'ai-runtime': 'AI Runtime'
    };

    if ($('page-title')) {
        $('page-title').textContent = titles[page];
    }

    if (page === 'tools') {
        if (activeToolTab === 'commands') {
            commandLoad();
        } else {
            startupLoad();
        }
    }
    if (page === 'ai' || page === 'ai-runtime') aiLoad();
}

function switchToolTab(tab) {
    if (!['commands', 'startup'].includes(tab)) return;

    document.querySelectorAll('[data-tool-tab]').forEach(button => {
        button.classList.toggle(
            'active',
            button.dataset.toolTab === tab
        );
    });

    $('commands-page').hidden = tab !== 'commands';
    $('startup-page').hidden = tab !== 'startup';

    if (tab === 'commands') {
        commandLoad();
    } else {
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
                ${escapeHTML(server.name || server.id)} · ${escapeHTML(server.id)} (${escapeHTML(server.status)})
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

    const backButton = $('file-back-btn');
    if (backButton) {
        backButton.disabled = parts.length === 0;
    }
}


function fileIcon(name, type) {
    if (type === 'directory') return ['folder', 'Folder'];
    if (type === 'symlink') return ['link', 'Symlink'];

    const ext = name.includes('.')
        ? name.split('.').pop().toLowerCase()
        : '';

    const types = {
        js: ['file-code', 'JavaScript'],
        mjs: ['file-code', 'JavaScript'],
        cjs: ['file-code', 'JavaScript'],
        json: ['file-json', 'JSON'],
        html: ['file-code', 'HTML'],
        htm: ['file-code', 'HTML'],
        css: ['file-code', 'CSS'],
        scss: ['file-code', 'SCSS'],
        php: ['file-code', 'PHP'],
        py: ['file-code', 'Python'],
        sh: ['terminal', 'Shell'],
        bash: ['terminal', 'Shell'],
        pwn: ['file-code', 'Pawn'],
        inc: ['file-code', 'Include'],
        sql: ['database', 'SQL'],
        md: ['file-text', 'Markdown'],
        txt: ['file-text', 'Text'],
        log: ['file-text', 'Log'],
        zip: ['archive', 'ZIP Archive'],
        rar: ['archive', 'Archive'],
        '7z': ['archive', 'Archive'],
        tar: ['archive', 'Archive'],
        gz: ['archive', 'Archive'],
        png: ['file-image', 'Image'],
        jpg: ['file-image', 'Image'],
        jpeg: ['file-image', 'Image'],
        webp: ['file-image', 'Image'],
        svg: ['file-image', 'SVG Image'],
        mp3: ['file-audio', 'Audio'],
        wav: ['file-audio', 'Audio'],
        mp4: ['file-video', 'Video'],
        pdf: ['file-text', 'PDF'],
        env: ['shield', 'Environment'],
        yml: ['file-text', 'YAML'],
        yaml: ['file-text', 'YAML']
    };

    return types[ext] || ['file', ext ? ext.toUpperCase() : 'File'];
}

function filterFiles(query) {
    const term = String(query || '').trim().toLowerCase();

    document.querySelectorAll('#file-list .file-row').forEach(row => {
        const name = row.dataset.searchName || '';
        row.hidden = !name.includes(term);
    });

    const empty = $('file-search-empty');
    const visible = Array.from(
        document.querySelectorAll('#file-list .file-row')
    ).some(row => !row.hidden);

    if (empty) {
        empty.hidden = visible || !term;
    }
}


function fileIconGlyph(icon) {
    const icons = {
        folder: '📁',
        link: '🔗',
        'file-code': '〈〉',
        'file-json': '{ }',
        'file-text': '≡',
        terminal: '>_',
        database: '▤',
        archive: '▣',
        'file-image': '▧',
        'file-audio': '♫',
        'file-video': '▶',
        shield: '◆',
        file: '▤'
    };

    return icons[icon] || '▤';
}

function renderFiles(files) {
    const container = $('file-list');
    if (!container) return;

    if (!files.length) {
        container.innerHTML = `
            <div class="file-empty premium-empty">
                <span class="empty-icon">📂</span>
                <strong>This directory is empty</strong>
                <small>Upload files or create a new folder to get started.</small>
            </div>
        `;
        return;
    }

    container.innerHTML = files.map(file => {
        const name = escapeHTML(file.name);
        const type = escapeHTML(file.type);
        const isDirectory = file.type === 'directory';
        const isSymlink = file.type === 'symlink';
        const isZip = !isDirectory && !isSymlink && isZipFile(file.name);
        const [icon, label] = fileIcon(file.name, file.type);
        const size = isDirectory ? 'Folder' : formatSize(file.size);
        const modified = file.modified
            ? new Date(file.modified).toLocaleString('id-ID', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            })
            : 'Unknown date';

        return `
            <article class="file-row premium-file-row ${fileSelectionMode ? 'is-selectable' : ''}"
                data-search-name="${name.toLowerCase()}">

                ${fileSelectionMode && !isSymlink ? `
                    <input class="file-select-check"
                        type="checkbox"
                        data-file-select="${name}"
                        aria-label="Select ${name}"
                        ${selectedFileItems.has(file.name) ? 'checked' : ''}>
                ` : ''}

                <button class="file-name premium-file-name"
                    data-file-open="${name}"
                    data-file-type="${type}">

                    <span class="file-icon-box ${isDirectory ? 'folder-icon' : ''} ${isZip ? 'archive-icon' : ''}">
                        <span class="file-glyph">${fileIconGlyph(icon)}</span>
                    </span>

                    <span class="file-name-info">
                        <strong>${name}</strong>
                        <small>${label}</small>
                        <small class="file-modified">Modified: ${modified}</small>
                    </span>
                </button>

                <span class="file-type premium-file-size">
                    ${size}
                </span>

                <div class="file-row-actions premium-file-actions">
                    ${
                        isSymlink
                            ? '<span class="protected-label">Protected</span>'
                            : `
                                <button class="file-menu-trigger"
                                    type="button"
                                    data-file-menu="${name}"
                                    aria-label="File actions">
                                    <span class="file-menu-glyph">⋮</span>
                                </button>

                                <div class="file-action-menu" hidden>
                                    ${
                                        isZip
                                            ? `<button data-file-extract="${name}">
                                                <span class="action-glyph">⇩</span>
                                                Extract
                                               </button>`
                                            : ''
                                    }

                                    ${!isDirectory ? `
                                    <button data-file-download="${name}">
                                        <span class="action-glyph">↓</span>
                                        Download
                                    </button>
                                    ` : ''}

                                    <button data-file-rename="${name}">
                                        <span class="action-glyph">✎</span>
                                        Rename
                                    </button>

                                    <button class="danger"
                                        data-file-delete="${name}">
                                        <span class="action-glyph">⌫</span>
                                        Delete
                                    </button>
                                </div>
                            `
                    }
                </div>
            </article>
        `;
    }).join('') + `
        <div id="file-search-empty" class="file-empty" hidden>
            No matching files found.
        </div>
    `;

    if (window.lucide) {
        window.lucide.createIcons();
    }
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

function updateFileSelectionControls() {
    const toggle = $('file-select-toggle');
    const selectAll = $('file-select-all');
    const compress = $('file-compress-btn');
    const cancel = $('file-select-cancel');

    if (toggle) toggle.hidden = fileSelectionMode;
    if (selectAll) selectAll.hidden = !fileSelectionMode;
    if (compress) compress.hidden = !fileSelectionMode;
    if (cancel) cancel.hidden = !fileSelectionMode;

    if (compress) {
        compress.textContent = `Compress ZIP (${selectedFileItems.size})`;
        compress.disabled = selectedFileItems.size === 0;
    }
}

function fileToggleSelection() {
    if (!fileServerId) {
        notify('Select a server first.');
        return;
    }

    fileSelectionMode = true;
    selectedFileItems.clear();
    updateFileSelectionControls();
    fileLoad();
}

function fileCancelSelection() {
    fileSelectionMode = false;
    selectedFileItems.clear();
    updateFileSelectionControls();
    fileLoad();
}

function fileSelectAll() {
    document.querySelectorAll('#file-list [data-file-select]').forEach(input => {
        input.checked = true;
        selectedFileItems.add(input.dataset.fileSelect);
    });
    updateFileSelectionControls();
}

async function compressSelectedFiles() {
    if (!fileServerId || !selectedFileItems.size) {
        notify('Select at least one file or folder.');
        return;
    }

    if (selectedFileItems.size > 500) {
        notify('You can select up to 500 items.');
        return;
    }

    let name = await lunexPrompt('Enter ZIP archive name:', 'archive.zip');
    if (name === null) return;

    name = name.trim();
    if (!name) {
        notify('ZIP filename cannot be empty.');
        return;
    }

    if (!/\.zip$/i.test(name)) name += '.zip';

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'compress',
                    path: currentPath,
                    name,
                    files: Array.from(selectedFileItems)
                })
            }
        );

        notify(data.message || `ZIP "${name}" created successfully.`);
        fileSelectionMode = false;
        selectedFileItems.clear();
        updateFileSelectionControls();
        await fileLoad();
    } catch (error) {
        notify(`Compression failed: ${error.message}`);
    }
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

    $('file-list').innerHTML = `
        <div class="file-empty">Loading files...</div>
    `;

    try {
        const query = new URLSearchParams({
            path: currentPath
        });

        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}?${query}`
        );

        renderBreadcrumb();
        renderFiles(Array.isArray(data.files) ? data.files : []);

    } catch (error) {
        $('file-list').innerHTML = `
            <div class="file-empty">
                ${escapeHTML(error.message)}
            </div>
        `;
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
    if ($('upload-status')) {
        $('upload-status').hidden = false;
    }

    if ($('upload-progress')) {
        $('upload-progress').value =
            Math.max(0, Math.min(100, percent));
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

        setUploadProgress(100, result.message || 'Upload complete.');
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

    if (!await lunexConfirm(
        `Extract "${name}" into the current directory?\n\n` +
        `Location: /${currentPath}`
    )) return;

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


let codeEditorInstance = null;

function ensureCodeEditor() {
    if (codeEditorInstance) return;

    const textarea = $('code-editor');

    if (!textarea || !window.CodeMirror) {
        throw new Error('CodeMirror failed to load.');
    }

    codeEditorInstance = CodeMirror.fromTextArea(textarea, {
        lineNumbers: true,
        theme: 'dracula',
        lineWrapping: false,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        autofocus: false,
        viewportMargin: 30
    });

    codeEditorInstance.on('change', () => {
        if ($('editor-status')) {
            $('editor-status').textContent = 'Unsaved changes';
        }
    });
}


let editorSearchMatches = [];
let editorSearchIndex = -1;
let editorSearchQuery = '';
let editorSearchMarks = [];

function clearEditorSearchMarks() {
    editorSearchMarks.forEach(mark => mark.clear());
    editorSearchMarks = [];
}

function renderEditorSearchMarks() {
    if (!codeEditorInstance) return;

    clearEditorSearchMarks();

    const doc = codeEditorInstance.getDoc();

    editorSearchMatches.forEach((position, index) => {
        const from = doc.posFromIndex(position);
        const to = doc.posFromIndex(position + editorSearchQuery.length);

        const mark = codeEditorInstance.markText(from, to, {
            className: index === editorSearchIndex
                ? 'lunex-search-active'
                : 'lunex-search-match'
        });

        editorSearchMarks.push(mark);
    });
}

async function deleteEditorCode() {
    if (!codeEditorInstance) {
        notify('No code is open.');
        return;
    }

    if (!await lunexConfirm('Delete all code from this editor?')) return;

    codeEditorInstance.setValue('');
    codeEditorInstance.focus();

    clearEditorSearchMarks();
    editorSearchMatches = [];
    editorSearchIndex = -1;
    editorSearchQuery = '';

    const input = $('editor-search-input');
    const count = $('editor-search-count');

    if (input) input.value = '';
    if (count) count.textContent = '0 results';

    $('editor-status').textContent = 'Unsaved changes';
    notify('Editor cleared. Paste your new code and save.');
}

function searchEditor(direction = 1) {
    if (!codeEditorInstance) return;

    const input = $('editor-search-input');
    const count = $('editor-search-count');
    if (!input || !count) return;

    const query = input.value;

    if (!query) {
        clearEditorSearchMarks();
        editorSearchMatches = [];
        editorSearchIndex = -1;
        editorSearchQuery = '';
        count.textContent = '0 results';
        return;
    }

    if (query !== editorSearchQuery) {
        clearEditorSearchMarks();

        editorSearchQuery = query;
        editorSearchMatches = [];
        editorSearchIndex = -1;

        const source = codeEditorInstance.getValue().toLowerCase();
        const term = query.toLowerCase();
        let position = 0;

        while ((position = source.indexOf(term, position)) !== -1) {
            editorSearchMatches.push(position);
            position += term.length;
        }
    }

    if (!editorSearchMatches.length) {
        clearEditorSearchMarks();
        count.textContent = '0 results';
        return;
    }

    if (direction === 0) {
        editorSearchIndex = 0;
    } else if (direction > 0) {
        editorSearchIndex =
            (editorSearchIndex + 1) % editorSearchMatches.length;
    } else {
        editorSearchIndex = editorSearchIndex <= 0
            ? editorSearchMatches.length - 1
            : editorSearchIndex - 1;
    }

    renderEditorSearchMarks();

    const start = editorSearchMatches[editorSearchIndex];
    const doc = codeEditorInstance.getDoc();
    const from = doc.posFromIndex(start);
    const to = doc.posFromIndex(start + query.length);

    codeEditorInstance.scrollIntoView({ from, to }, 120);

    count.textContent =
        `${editorSearchIndex + 1} / ${editorSearchMatches.length} results`;
}

async function copyEditorCode() {
    if (!codeEditorInstance) {
        notify('No code is open.');
        return;
    }

    const code = codeEditorInstance.getValue();

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(code);
        } else {
            const temp = document.createElement('textarea');
            temp.value = code;
            temp.style.position = 'fixed';
            temp.style.opacity = '0';
            document.body.appendChild(temp);
            temp.select();

            const copied = document.execCommand('copy');
            temp.remove();

            if (!copied) {
                throw new Error('Clipboard copy failed.');
            }
        }

        notify('Code copied!');
    } catch (error) {
        notify('Failed to copy code: ' + error.message);
    }
}

function editorModeForFile(name, extension) {
    const modes = {
        js: 'javascript',
        mjs: 'javascript',
        cjs: 'javascript',
        json: 'application/json',
        html: 'htmlmixed',
        htm: 'htmlmixed',
        css: 'css',
        scss: 'text/x-scss',
        php: 'application/x-httpd-php',
        py: 'python',
        sh: 'text/x-sh',
        bash: 'text/x-sh',
        xml: 'xml',
        yml: 'yaml',
        yaml: 'yaml',
        md: 'markdown',
        sql: 'text/x-sql',
        pwn: 'text/x-csrc',
        inc: 'text/x-csrc',
        conf: 'text/properties',
        ini: 'text/properties',
        env: 'text/properties',
        cfg: 'text/properties',
        toml: 'text/properties',
        txt: 'text/plain',
        log: 'text/plain'
    };

    if (name === 'Dockerfile' || name === 'Makefile') {
        return 'text/x-sh';
    }

    return modes[extension] || 'text/plain';
}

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
        $('editor-filename').textContent = name;
        $('editor-path').textContent = currentPath || '/';
        $('editor-language').textContent =
            extension.toUpperCase() || 'TEXT';

        $('editor-status').textContent = 'Loading...';

        switchPage('editor');
        ensureCodeEditor();
        codeEditorInstance.setValue('');
        codeEditorInstance.setOption(
            'mode',
            editorModeForFile(name, extension)
        );
        codeEditorInstance.refresh();

        const query = new URLSearchParams({ path: file });

        const data = await api(
            `/api/file/${encodeURIComponent(fileServerId)}?${query}`
        );

        editingFile = file;
        codeEditorInstance.setValue(data.content ?? '');
        codeEditorInstance.clearHistory();
        codeEditorInstance.refresh();
        $('editor-status').textContent = 'Loaded';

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
    $('editor-status').textContent = 'Saving...';

    try {
        const data = await api(
            `/api/files/${encodeURIComponent(fileServerId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    action: 'save',
                    path: editingFile,
                    content: codeEditorInstance
                        ? codeEditorInstance.getValue()
                        : $('code-editor').value
                })
            }
        );

        $('editor-status').textContent = 'Saved';
        notify(data.message || 'File saved successfully.');

    } catch (error) {
        $('editor-status').textContent = 'Save failed';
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

    $('file-name-title').textContent =
        type === 'folder' ? 'Create Folder' : 'Create File';

    $('file-name-label').textContent =
        type === 'folder' ? 'Folder Name' : 'File Name';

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
    const newName = await lunexPrompt('Enter the new name:', oldName);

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
    if (!await lunexConfirm(
        `Delete "${name}"?\n\nThis action cannot be undone.`
    )) return;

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

function navigateFileBack() {
    if (!currentPath) return;

    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    currentPath = parts.join('/');

    fileLoad();
}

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
// Backend:
// GET  /api/commands/:serverId
// POST /api/commands/:serverId { commands: [] }
// POST /api/commands/:serverId/run { commandId }
// ==========================================================

function renderCommandServerOptions() {
    const select = $('command-server');
    if (!select) return;

    const previous = select.value;

    select.innerHTML = servers.length
        ? servers.map(server => `
            <option value="${escapeHTML(server.id)}">
                ${escapeHTML(server.name || server.id)} · ${escapeHTML(server.id)}
            </option>
        `).join('')
        : '<option value="">No servers available</option>';

    if (servers.some(server => server.id === previous)) {
        select.value = previous;
    }

    updateCommandServerInfo();
}

function updateCommandServerInfo() {
    const id = $('command-server')?.value;
    const info = $('command-server-info');
    const server = servers.find(item => item.id === id);

    if (info) {
        info.textContent = server
            ? `Managing commands for: ${server.name || server.id} (${server.id})`
            : 'No server selected';
    }
}

async function commandLoad() {
    const container = $('custom-command-list');
    const serverId = $('command-server')?.value;

    if (!container) return;

    if (!serverId) {
        commandList = [];
        container.innerHTML = `
            <div class="file-empty">
                Select a server to load custom commands.
            </div>
        `;
        updateCommandServerInfo();
        return;
    }

    container.innerHTML = `
        <div class="file-empty">Loading commands...</div>
    `;

    try {
        const data = await api(
            `/api/commands/${encodeURIComponent(serverId)}`
        );

        commandList = Array.isArray(data.commands)
            ? data.commands
            : [];

        commandRender();
        updateCommandServerInfo();

    } catch (error) {
        container.innerHTML = `
            <div class="file-empty">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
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

                <button data-command-edit="${escapeHTML(command.id)}">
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
    if (!$('command-server')?.value) {
        notify('Select a server first.');
        return;
    }

    editingCommandId = null;

    $('command-modal-title').textContent = 'Add Custom Command';
    $('command-id').value = '';
    $('command-name').value = '';
    $('command-description').value = '';
    $('command-script').value = '';

    $('command-modal').hidden = false;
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

    $('command-modal-title').textContent = 'Edit Custom Command';
    $('command-id').value = id;
    $('command-name').value = command.name || '';
    $('command-description').value = command.description || '';
    $('command-script').value = command.command || '';

    $('command-modal').hidden = false;
}

function commandModalClose() {
    $('command-modal').hidden = true;
}

async function commandSave() {
    const serverId = $('command-server')?.value;

    if (!serverId) {
        notify('Select a server first.');
        return;
    }

    const name = $('command-name').value.trim();
    const description = $('command-description').value.trim();
    const command = $('command-script').value.trim();

    if (!name || !command) {
        notify('Command name and command are required.');
        return;
    }

    const button = document.querySelector(
        '#command-modal .primary-btn'
    );

    setButtonLoading(button, true, 'Saving...');

    try {
        let updatedCommands = [...commandList];

        if (editingCommandId) {
            updatedCommands = updatedCommands.map(item =>
                String(item.id) === String(editingCommandId)
                    ? {
                        ...item,
                        name,
                        description,
                        command
                    }
                    : item
            );
        } else {
            updatedCommands.push({
                id: `cmd_${Date.now()}`,
                name,
                description,
                command
            });
        }

        const data = await api(
            `/api/commands/${encodeURIComponent(serverId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    commands: updatedCommands
                })
            }
        );

        commandList = Array.isArray(data.commands)
            ? data.commands
            : updatedCommands;

        commandModalClose();
        commandRender();

        notify(data.message || 'Command saved successfully.');

    } catch (error) {
        notify(error.message);
    } finally {
        setButtonLoading(button, false);
    }
}

async function commandDelete(id) {
    const serverId = $('command-server')?.value;

    if (!serverId) {
        notify('Select a server first.');
        return;
    }

    const command = commandList.find(
        item => String(item.id) === String(id)
    );

    if (!await lunexConfirm(`Delete command "${command?.name || id}"?`)) {
        return;
    }

    try {
        const updatedCommands = commandList.filter(
            item => String(item.id) !== String(id)
        );

        const data = await api(
            `/api/commands/${encodeURIComponent(serverId)}`,
            {
                method: 'POST',
                body: JSON.stringify({
                    commands: updatedCommands
                })
            }
        );

        commandList = Array.isArray(data.commands)
            ? data.commands
            : updatedCommands;

        commandRender();
        notify(data.message || 'Command deleted.');

    } catch (error) {
        notify(error.message);
    }
}

async function commandRun(id) {
    const serverId = $('command-server')?.value;

    if (!serverId) {
        notify('Select a server first.');
        return;
    }

    const command = commandList.find(
        item => String(item.id) === String(id)
    );

    if (!command) {
        notify('Command not found.');
        return;
    }

    if (!await lunexConfirm(
        `Execute "${command.name}"?\n\n` +
        'This command will run locally with Termux user permissions.'
    )) return;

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
            output.textContent =
                `Execution failed:\n${error.message}`;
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
// Backend uses entry, not mainFile.
// ==========================================================

function renderStartupServerOptions() {
    const select = $('startup-server');
    if (!select) return;

    const previous = select.value;

    select.innerHTML = servers.length
        ? servers.map(server => `
            <option value="${escapeHTML(server.id)}">
                ${escapeHTML(server.name || server.id)} · ${escapeHTML(server.id)}
            </option>
        `).join('')
        : '<option value="">No servers available</option>';

    if (servers.some(server => server.id === previous)) {
        select.value = previous;
    }
}

function environmentAdd(key = '', value = '') {
    const container = $('environment-list');
    if (!container) return;

    const row = document.createElement('div');
    row.className = 'environment-row';

    row.innerHTML = `
        <input class="environment-key"
            placeholder="VARIABLE_NAME"
            value="${escapeHTML(key)}">

        <input class="environment-value"
            placeholder="Variable value"
            value="${escapeHTML(value)}">

        <button type="button" class="danger"
            data-environment-remove>
            Remove
        </button>
    `;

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
    const id = $('startup-server')?.value;

    if (!id) {
        if ($('startup-status')) {
            $('startup-status').hidden = false;
            $('startup-status').textContent = 'Select a server first.';
        }
        return;
    }

    const status = $('startup-status');

    if (status) {
        status.hidden = false;
        status.textContent = 'Loading configuration...';
    }

    try {
        const data = await api(
            `/api/startup/${encodeURIComponent(id)}`
        );

        const config = data.config || data;

        $('startup-command').value =
            config.startupCommand ??
            config.startupCommandText ??
            '';

        $('install-command').value =
            config.installCommand ?? '';

        $('startup-main-file').value =
            config.entry ??
            config.mainFile ??
            '';

        const environment = config.environment || {};

        $('environment-list').innerHTML = '';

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
        startupCommand: $('startup-command').value.trim(),
        installCommand: $('install-command').value.trim(),
        entry: $('startup-main-file').value.trim(),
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

    if (!await lunexConfirm(
        `Run the install command for server "${id}"?`
    )) return;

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
    const mobileToggle = $('mobile-nav-toggle');
    const mobileMenu = $('mobile-nav-menu');

    mobileToggle?.addEventListener('click', event => {
        event.stopPropagation();
        if (!mobileMenu) return;
        mobileMenu.hidden = !mobileMenu.hidden;
        mobileToggle.setAttribute('aria-expanded', String(!mobileMenu.hidden));
    });

    document.addEventListener('click', event => {
        if (!mobileMenu || !mobileToggle) return;
        if (!mobileMenu.contains(event.target) && !mobileToggle.contains(event.target)) {
            mobileMenu.hidden = true;
            mobileToggle.setAttribute('aria-expanded', 'false');
        }
    });

    $('server-type')?.addEventListener('change', updateEntryField);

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

    $('command-server')?.addEventListener('change', () => {
        commandList = [];
        updateCommandServerInfo();
        commandLoad();
    });

    $('startup-server')?.addEventListener('change', startupLoad);

    $('file-upload-input')?.addEventListener('change', event => {
        uploadFiles(event.target.files);
    });

    $('file-list')?.addEventListener('change', event => {
        const checkbox = event.target.closest('[data-file-select]');
        if (!checkbox) return;

        const name = checkbox.dataset.fileSelect;
        if (checkbox.checked) selectedFileItems.add(name);
        else selectedFileItems.delete(name);

        updateFileSelectionControls();
    });

    $('file-list')?.addEventListener('click', event => {
        const menuButton = event.target.closest('[data-file-menu]');

        if (menuButton) {
            const row = menuButton.closest('.file-row');
            const menu = row?.querySelector('.file-action-menu');

            document.querySelectorAll('.file-action-menu').forEach(item => {
                if (item !== menu) item.hidden = true;
            });

            if (menu) menu.hidden = !menu.hidden;
            return;
        }

        const open = event.target.closest('[data-file-open]');
        const rename = event.target.closest('[data-file-rename]');
        const remove = event.target.closest('[data-file-delete]');
        const extract = event.target.closest('[data-file-extract]');
        const download = event.target.closest('[data-file-download]');

        if (download) {
            const serverId = $('file-server')?.value;

            if (!serverId) {
                notify('Please select a server first.');
                return;
            }

            const relativePath = joinPath(
                currentPath,
                download.dataset.fileDownload
            );

            const params = new URLSearchParams({
                path: relativePath
            });

            const link = document.createElement('a');
            link.href = `/api/download/${encodeURIComponent(serverId)}?${params.toString()}`;
            link.download = '';

            document.body.appendChild(link);
            link.click();
            link.remove();

            const menu = download.closest('.file-action-menu');
            if (menu) menu.hidden = true;

            return;
        }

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
        if (event.key === 'Enter') fileNameSubmit();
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
// LIVE RESOURCE MONITOR
// ==========================================================

let resourceTimer = null;
let previousNetwork = null;
let resourceHistory = [];
let resourceBusy = false;

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '--';
    if (bytes < 1024) return `${bytes.toFixed(0)} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(1)} ${units[unit]}`;
}

function formatDuration(seconds) {
    if (!Number.isFinite(seconds)) return '--';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
}

function setResourceBar(id, value) {
    const bar = $(id);
    if (!bar) return;
    const safe = Math.max(0, Math.min(100, Number(value) || 0));
    bar.style.width = `${safe}%`;
}

function drawResourceChart() {
    const canvas = $('resource-chart');
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;

    const ratio = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = 150;

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);

    const left = 30;
    const right = width - 8;
    const top = 10;
    const bottom = height - 22;
    const graphHeight = bottom - top;

    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#8993a5';
    ctx.strokeStyle = 'rgba(140,150,170,.16)';
    ctx.lineWidth = 1;

    [0, 25, 50, 75, 100].forEach(value => {
        const y = bottom - graphHeight * value / 100;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        ctx.fillText(String(value), 4, y + 3);
    });

    const drawLine = (key, color) => {
        if (resourceHistory.length < 2) return;
        ctx.beginPath();

        resourceHistory.forEach((point, index) => {
            const x = left + (right - left) * index / 59;
            const y = bottom - graphHeight * Math.max(0, Math.min(100, point[key])) / 100;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
    };

    drawLine('cpu', '#42d6a4');
    drawLine('memory', '#8b83ff');
}

async function loadResources() {
    if (resourceBusy) return;
    if ($('dashboard-page')?.hidden) return;

    resourceBusy = true;

    try {
        const response = await api('/api/resources');
        const r = response.resources || {};
        const cpu = Number(r.cpu?.usage);
        const memory = r.memory || {};
        const disk = r.disk;
        const memoryUsage = Number(memory.usage);

        if (Number.isFinite(cpu)) {
            $('resource-cpu').textContent = `${cpu.toFixed(1)}%`;
            $('resource-cpu-detail').textContent =
                `LUNEX process · ${r.cpu.cores || 0} device cores · ${r.cpu.model || 'Unknown CPU'}`;
            setResourceBar('resource-cpu-bar', cpu);
        }

        if (Number.isFinite(memoryUsage)) {
            $('resource-memory').textContent = `${memoryUsage.toFixed(1)}%`;
            $('resource-memory-detail').textContent =
                `${formatBytes(memory.used)} used / ${formatBytes(memory.total)}`;
            setResourceBar('resource-memory-bar', memoryUsage);
        }

        if (disk && Number.isFinite(Number(disk.usage))) {
            $('resource-disk').textContent = `${Number(disk.usage).toFixed(1)}%`;
            $('resource-disk-detail').textContent =
                `${formatBytes(disk.used)} used / ${formatBytes(disk.total)}`;
            setResourceBar('resource-disk-bar', disk.usage);
        } else {
            $('resource-disk').textContent = 'N/A';
            $('resource-disk-detail').textContent = 'Storage data unavailable';
        }

        const network = r.network;
        if (network?.available &&
            Number.isFinite(Number(network.rxBytes)) &&
            Number.isFinite(Number(network.txBytes))) {

            const current = {
                rx: Number(network.rxBytes),
                tx: Number(network.txBytes),
                time: Date.now()
            };

            if (previousNetwork) {
                const seconds = Math.max(0.1, (current.time - previousNetwork.time) / 1000);
                const down = Math.max(0, current.rx - previousNetwork.rx) / seconds;
                const up = Math.max(0, current.tx - previousNetwork.tx) / seconds;

                $('resource-download').textContent = `${formatBytes(down)}/s`;
                $('resource-upload').textContent = `${formatBytes(up)}/s`;
                $('resource-network').textContent = 'Connected';
                $('resource-network-detail').textContent = 'Live interface traffic';
            } else {
                $('resource-download').textContent = 'Measuring...';
                $('resource-upload').textContent = 'Measuring...';
                $('resource-network').textContent = 'Online';
                $('resource-network-detail').textContent = 'Collecting first sample';
            }

            previousNetwork = current;
        } else {
            previousNetwork = null;
            $('resource-network').textContent = 'N/A';
            $('resource-download').textContent = '--';
            $('resource-upload').textContent = '--';
            $('resource-network-detail').textContent =
                'Network counters blocked by Android';
        }

        if (Number.isFinite(cpu) && Number.isFinite(memoryUsage)) {
            resourceHistory.push({ cpu, memory: memoryUsage });
            if (resourceHistory.length > 60) resourceHistory.shift();
            drawResourceChart();
        }

        $('resource-uptime').textContent = `Uptime: ${formatDuration(Number(r.uptime))}`;
        $('resource-updated').textContent =
            `Updated ${new Date().toLocaleTimeString()}`;

    } catch (error) {
        $('resource-updated').textContent = 'Monitoring temporarily unavailable';
    } finally {
        resourceBusy = false;
    }
}

function startResourceMonitor() {
    clearInterval(resourceTimer);
    loadResources();
    resourceTimer = setInterval(loadResources, 2000);
}

window.addEventListener('resize', drawResourceChart);

// ==========================================================

// ==========================================================
// LUNEX AI ASSISTANT
// ==========================================================

let aiMessages = [];
let aiBusy = false;

function aiSetStatus(message, state = '') {
    const el = $('ai-status');
    if (!el) return;
    el.textContent = message;
    el.dataset.state = state;
}

let aiThinking = false;

function aiRenderMessages() {
    const container = $('ai-messages');
    if (!container) return;

    container.replaceChildren();

    if (!aiMessages.length) {
        const welcome = document.createElement('div');
        welcome.className = 'ai-welcome';

        const heading = document.createElement('h3');
        heading.textContent = 'Welcome to LUNEX AI';

        const paragraph = document.createElement('p');
        paragraph.textContent = 'Configure your AI provider to start a conversation.';

        welcome.append(heading, paragraph);
        container.appendChild(welcome);
        return;
    }

    for (const message of aiMessages) {
        const item = document.createElement('div');
        item.className = `ai-message ${message.role === 'user' ? 'user' : 'assistant'}`;

        const role = document.createElement('span');
        role.className = 'ai-message-role';
        role.textContent = message.role === 'user' ? 'You' : 'LUNEX AI';

        const content = document.createElement('div');
        content.textContent = String(message.content || '');

        item.append(role, content);
        container.appendChild(item);
    }

    if (aiThinking) {
        const loading = document.createElement('div');
        loading.className = 'ai-message assistant ai-thinking';

        const role = document.createElement('span');
        role.className = 'ai-message-role';
        role.textContent = 'LUNEX AI';

        const body = document.createElement('div');
        body.className = 'ai-thinking-content';

        const label = document.createElement('span');
        label.textContent = 'Thinking';

        const dots = document.createElement('span');
        dots.className = 'ai-thinking-dots';
        dots.innerHTML = '<i></i><i></i><i></i>';

        body.append(label, dots);
        loading.append(role, body);
        container.appendChild(loading);
    }

    container.scrollTop = container.scrollHeight;
}


async function aiLoad() {
    try {
        const [statusResult, historyResult] = await Promise.all([
            api('/api/ai/status'),
            api('/api/ai/history')
        ]);

        const status = statusResult.status || {};
        aiMessages = Array.isArray(historyResult.history)
            ? historyResult.history
            : [];

        aiRenderMessages();

        const detail = $('ai-runtime-detail');
        const startButton = $('ai-start-btn');
        const stopButton = $('ai-stop-btn');

        if (detail) {
            detail.textContent = status.running
                ? `Runtime running • PID ${status.pid || '-'} • Model ${status.model}`
                : status.installed && status.modelInstalled
                    ? 'Runtime and model installed • Ready to start'
                    : !status.installed
                        ? 'Runtime not installed. Run: lx hosting ai install'
                        : 'Model not installed. Run: lx hosting ai install';
        }

        if (startButton) startButton.disabled = !!status.running;
        if (stopButton) stopButton.disabled = !status.running;

        aiSetStatus(
            status.running ? 'Running' :
            status.installed && status.modelInstalled ? 'Stopped' : 'Not installed',
            status.running ? 'ready' : ''
        );
    } catch (error) {
        aiSetStatus('Backend unavailable', 'error');
        console.error('Local AI load error:', error);
    }
}

async function aiStart() {
    try {
        aiSetStatus('Starting...', 'loading');
        await api('/api/ai/start', {
            method: 'POST',
            body: JSON.stringify({})
        });
        await new Promise(resolve => setTimeout(resolve, 1500));
        await aiLoad();
    } catch (error) {
        aiSetStatus('Start failed', 'error');
        await lunexAlert(error.message);
        await aiLoad();
    }
}

async function aiStop() {
    try {
        aiSetStatus('Stopping...', 'loading');
        await api('/api/ai/stop', {
            method: 'POST',
            body: JSON.stringify({})
        });
        await aiLoad();
    } catch (error) {
        aiSetStatus('Stop failed', 'error');
        await lunexAlert(error.message);
    }
}

async function aiSend() {
    if (aiBusy) return;

    const input = $('ai-prompt');
    const prompt = input.value.trim();
    if (!prompt) return;

    aiBusy = true;
    input.value = '';

    aiMessages.push({ role: 'user', content: prompt });
    aiThinking = true;
    aiRenderMessages();
    aiSetStatus('AI is responding...', 'loading');

    try {
        const result = await api('/api/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ messages: aiMessages.slice(-20) })
        });

        if (!result.reply) throw new Error('Local AI returned an empty response.');

        aiThinking = false;
        aiMessages.push({ role: 'assistant', content: result.reply });
        aiRenderMessages();
        aiSetStatus('Running', 'ready');
    } catch (error) {
        aiThinking = false;
        aiMessages.push({
            role: 'assistant',
            content: `Error: ${error.message}`
        });
        aiRenderMessages();
        aiSetStatus('Request failed', 'error');
    } finally {
        aiBusy = false;
    }
}

async function aiClearHistory() {
    if (!await lunexConfirm('Clear all AI conversation history?')) return;

    try {
        await api('/api/ai/history/clear', {
            method: 'POST',
            body: JSON.stringify({})
        });

        aiMessages = [];
        aiRenderMessages();
        aiSetStatus('History cleared', 'ready');
    } catch (error) {
        await lunexAlert(error.message);
    }
}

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

    startResourceMonitor();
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

window.aiLoad = aiLoad;
window.aiStart = aiStart;
window.aiStop = aiStop;
window.aiSend = aiSend;
window.aiClearHistory = aiClearHistory;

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
window.commandLoad = commandLoad;
window.commandClearOutput = commandClearOutput;

window.startupLoad = startupLoad;
window.startupSave = startupSave;
window.startupInstall = startupInstall;

window.environmentAdd = environmentAdd;

document.addEventListener('DOMContentLoaded', initialize);
