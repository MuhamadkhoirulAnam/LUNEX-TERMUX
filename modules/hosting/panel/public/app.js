
'use strict';

const $ = id => document.getElementById(id);

let servers = [];
let toastTimer = null;
let refreshTimer = null;
let loading = false;
let activeConsoleId = null;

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
        throw new Error(`Server memberikan respons tidak valid (HTTP ${response.status}).`);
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
                            data-id="${id}">
                            Stop
                        </button>

                        <button
                            data-action="restart"
                            data-id="${id}">
                            Restart
                        </button>
                    `
                    : `
                        <button
                            data-action="restart"
                            data-id="${id}">
                            Start
                        </button>
                    `
                }

                <button
                    data-action="logs"
                    data-id="${id}">
                    Console Logs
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
                Belum ada server. Klik Create Server untuk memulai.
            </div>
        `;

    $('server-list').innerHTML = content;
    $('all-server-list').innerHTML = content;
}

async function loadData(showError = true) {
    if (loading) return;

    loading = true;

    try {
        const data = await api('/api/status');

        servers = Array.isArray(data.servers)
            ? data.servers
            : [];

        $('total').textContent =
            data.total ?? servers.length;

        $('running').textContent =
            data.running ?? servers.filter(s => s.status === 'running').length;

        renderServers();

    } catch (error) {
        if (showError) notify(error.message);
    } finally {
        loading = false;
    }
}

async function serverAction(action, id) {
    if (!['start', 'stop', 'restart'].includes(action)) {
        notify('Aksi server tidak valid.');
        return;
    }

    if (!confirm(`${action.toUpperCase()} ${id}?`)) {
        return;
    }

    try {
        const data = await api(`/api/${action}`, {
            method: 'POST',
            body: JSON.stringify({ id })
        });

        notify(data.output || `Permintaan ${action} berhasil diproses.`);

        await loadData();

    } catch (error) {
        notify(error.message);
    }
}

function showCreate() {
    $('create-panel').hidden = false;
    $('server-type').dispatchEvent(new Event('change'));
}

function hideCreate() {
    $('create-panel').hidden = true;
}

function updateEntryField() {
    const isNode = $('server-type').value === 'node';

    $('entry-field').hidden = !isNode;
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

    if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
        notify('Port harus berupa angka antara 1 sampai 65535.');
        return;
    }

    if (type === 'node' && !entry) {
        notify('Entry Point Node.js harus diisi.');
        return;
    }

    const button = document.querySelector('#create-panel .primary-btn');

    if (button) button.disabled = true;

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

        notify(data.output || 'Server berhasil diproses.');

        await loadData();

    } catch (error) {
        notify(error.message);
    } finally {
        if (button) button.disabled = false;
    }
}

async function viewLogs(id) {
    activeConsoleId = id;

    $('console-title').textContent = `Console Logs - ${id}`;
    $('console-output').textContent = 'Mengambil log server...';
    $('console-panel').hidden = false;

    await refreshConsole();
}

async function refreshConsole() {
    if (!activeConsoleId) return;

    try {
        const data = await api(
            `/api/logs/${encodeURIComponent(activeConsoleId)}`
        );

        if (activeConsoleId !== data.id && data.id) return;

        $('console-output').textContent =
            data.logs || 'Belum ada log.';

        $('console-output').scrollTop =
            $('console-output').scrollHeight;

    } catch (error) {
        $('console-output').textContent = error.message;
    }
}

function hideConsole() {
    $('console-panel').hidden = true;
    activeConsoleId = null;
}

function switchPage(page) {
    if (!['dashboard', 'servers'].includes(page)) return;

    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.toggle(
            'active',
            button.dataset.page === page
        );
    });

    $('dashboard-page').hidden = page !== 'dashboard';
    $('servers-page').hidden = page !== 'servers';

    $('page-title').textContent =
        page === 'dashboard' ? 'Dashboard' : 'Servers';
}

function bindEvents() {
    $('server-type').addEventListener('change', updateEntryField);

    document.querySelectorAll('.nav-item').forEach(button => {
        button.addEventListener('click', () => {
            switchPage(button.dataset.page);
        });
    });

    document.addEventListener('click', event => {
        const button = event.target.closest('[data-action]');

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (!id) return;

        if (action === 'logs') {
            viewLogs(id);
            return;
        }

        serverAction(action, id);
    });

    $('server-list').addEventListener('click', handleServerClick);
    $('all-server-list').addEventListener('click', handleServerClick);
}

function handleServerClick(event) {
    const button = event.target.closest('[data-action]');

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (!id) return;

    if (action === 'logs') {
        viewLogs(id);
    } else {
        serverAction(action, id);
    }
}

function startAutoRefresh() {
    clearInterval(refreshTimer);

    refreshTimer = setInterval(() => {
        loadData(false);

        if (activeConsoleId) {
            refreshConsole();
        }
    }, 5000);
}

function initialize() {
    bindEvents();
    updateEntryField();

    loadData();
    startAutoRefresh();
}

window.loadData = loadData;
window.showCreate = showCreate;
window.hideCreate = hideCreate;
window.createServer = createServer;
window.viewLogs = viewLogs;
window.hideConsole = hideConsole;
window.serverAction = serverAction;

document.addEventListener('DOMContentLoaded', initialize);
