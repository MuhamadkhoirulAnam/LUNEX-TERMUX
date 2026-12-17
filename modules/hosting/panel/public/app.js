
'use strict';

const $ = id => document.getElementById(id);

let servers = [];
let toastTimer;

function notify(message) {
    const el = $('toast');
    el.textContent = message;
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
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || data.output || 'Request gagal.');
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

    return `
        <article class="server-card">
            <div class="server-top">
                <div class="server-name">${escapeHTML(server.id)}</div>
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
                ${running
                    ? `<button class="danger" onclick="serverAction('stop','${escapeHTML(server.id)}')">Stop</button>
                       <button onclick="serverAction('restart','${escapeHTML(server.id)}')">Restart</button>`
                    : `<button onclick="serverAction('restart','${escapeHTML(server.id)}')">Restart</button>`}

                <button onclick="viewLogs('${escapeHTML(server.id)}')">Console Logs</button>
            </div>
        </article>
    `;
}

async function loadData() {
    try {
        const data = await api('/api/status');

        servers = data.servers || [];

        $('total').textContent = data.total;
        $('running').textContent = data.running;

        const content = servers.length
            ? servers.map(serverCard).join('')
            : '<div class="server-card">Belum ada server. Klik Create Server untuk memulai.</div>';

        $('server-list').innerHTML = content;
        $('all-server-list').innerHTML = content;
    } catch (error) {
        notify(error.message);
    }
}

async function serverAction(action, id) {
    if (!confirm(`${action.toUpperCase()} ${id}?`)) return;

    try {
        const data = await api(`/api/${action}`, {
            method: 'POST',
            body: JSON.stringify({ id })
        });

        notify(data.output || `Server ${id} berhasil diproses.`);
        await loadData();
    } catch (error) {
        notify(error.message);
    }
}

function showCreate() {
    $('create-panel').hidden = false;
}

function hideCreate() {
    $('create-panel').hidden = true;
}

$('server-type').addEventListener('change', () => {
    $('entry-field').hidden = $('server-type').value !== 'node';
});

async function createServer() {
    const type = $('server-type').value;
    const port = $('server-port').value;
    const directory = $('server-directory').value.trim();
    const entry = $('server-entry').value.trim();

    if (!directory || !port) {
        notify('Port dan direktori harus diisi.');
        return;
    }

    try {
        const data = await api('/api/start', {
            method: 'POST',
            body: JSON.stringify({ type, port, directory, entry })
        });

        hideCreate();
        notify(data.output || 'Server berhasil dibuat.');
        await loadData();
    } catch (error) {
        notify(error.message);
    }
}

async function viewLogs(id) {
    $('console-title').textContent = `Console Logs - ${id}`;
    $('console-output').textContent = 'Loading...';
    $('console-panel').hidden = false;

    try {
        const data = await api(`/api/logs/${encodeURIComponent(id)}`);
        $('console-output').textContent = data.logs || 'Belum ada log.';
        $('console-output').scrollTop = $('console-output').scrollHeight;
    } catch (error) {
        $('console-output').textContent = error.message;
    }
}

function hideConsole() {
    $('console-panel').hidden = true;
}

document.querySelectorAll('.nav-item').forEach(button => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });

        button.classList.add('active');

        const page = button.dataset.page;

        $('dashboard-page').hidden = page !== 'dashboard';
        $('servers-page').hidden = page !== 'servers';
        $('page-title').textContent = page === 'dashboard'
            ? 'Dashboard'
            : 'Servers';
    });
});

loadData();
setInterval(loadData, 5000);
