from pathlib import Path
import shutil

p = Path("modules/hosting/panel/server.js")
s = p.read_text()

if "function getLocalAIStatus()" in s:
    print("[SKIP] Local AI backend sudah terpasang.")
    raise SystemExit(0)

backup = Path("modules/hosting/panel/server.js.before-local-ai")
shutil.copy2(p, backup)

start = s.index("async function callAIProvider(")
end = s.index("\nfunction getInstance(", start)

code = r'''
const LOCAL_AI_DIR = path.join(DATA_DIR, 'ai');
const LOCAL_AI_BIN = path.join(LOCAL_AI_DIR, 'src', 'llama.cpp', 'build', 'bin', 'llama-server');
const LOCAL_AI_MODEL = path.join(LOCAL_AI_DIR, 'models', 'Qwen2.5-0.5B-Instruct-Q4_K_M.gguf');
const LOCAL_AI_PID = path.join(LOCAL_AI_DIR, 'ai.pid');
const LOCAL_AI_LOG = path.join(LOCAL_AI_DIR, 'ai.log');
const LOCAL_AI_URL = 'http://127.0.0.1:8090';

function getLocalAIStatus() {
    let pid = 0;
    try {
        pid = Number(fs.readFileSync(LOCAL_AI_PID, 'utf8').trim());
    } catch {}

    let running = false;
    if (Number.isInteger(pid) && pid > 1) {
        try {
            process.kill(pid, 0);
            const cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ');
            running = cmd.includes(LOCAL_AI_BIN);
        } catch {}
    }

    return {
        installed: fs.existsSync(LOCAL_AI_BIN),
        modelInstalled: fs.existsSync(LOCAL_AI_MODEL),
        running,
        pid: running ? pid : null,
        endpoint: LOCAL_AI_URL,
        model: 'Qwen2.5 0.5B Instruct Q4_K_M'
    };
}

function startLocalAI() {
    const status = getLocalAIStatus();
    if (status.running) return status;
    if (!status.installed) throw new Error('Runtime belum terpasang. Jalankan lx hosting ai install.');
    if (!status.modelInstalled) throw new Error('Model belum tersedia.');

    fs.mkdirSync(LOCAL_AI_DIR, { recursive: true });
    const fd = fs.openSync(LOCAL_AI_LOG, 'a');
    let child;

    try {
        child = spawn(LOCAL_AI_BIN, [
            '-m', LOCAL_AI_MODEL,
            '--host', '127.0.0.1',
            '--port', '8090',
            '--ctx-size', '1024',
            '--threads', '2',
            '--parallel', '1'
        ], { detached: true, stdio: ['ignore', fd, fd] });
    } finally {
        fs.closeSync(fd);
    }

    if (!child.pid) throw new Error('Gagal menjalankan Local AI.');
    fs.writeFileSync(LOCAL_AI_PID, String(child.pid));
    child.unref();

    return { ...getLocalAIStatus(), running: true, pid: child.pid };
}

function stopLocalAI() {
    const status = getLocalAIStatus();
    if (!status.running) {
        try { fs.unlinkSync(LOCAL_AI_PID); } catch {}
        return getLocalAIStatus();
    }

    process.kill(status.pid, 'SIGTERM');
    return { ...status, running: false };
}

async function callAIProvider(messages, tokenLimit) {
    if (!getLocalAIStatus().running) {
        throw new Error('Local AI offline. Jalankan Start AI terlebih dahulu.');
    }

    let response;
    try {
        response = await fetch(LOCAL_AI_URL + '/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(120000),
            body: JSON.stringify({
                model: 'local-model',
                messages,
                temperature: 0.7,
                max_tokens: Math.min(Number(tokenLimit) || 512, 1024),
                stream: false
            })
        });
    } catch (error) {
        throw new Error(error.name === 'TimeoutError'
            ? 'Local AI response timed out.'
            : 'Tidak dapat terhubung ke Local AI.');
    }

    const result = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(String(result?.error?.message || `Local AI HTTP ${response.status}`).slice(0, 500));
    }

    const reply = result?.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
        throw new Error('Local AI mengirim jawaban kosong.');
    }
    return reply.trim();
}
'''

s = s[:start] + code + s[end:]

marker = "    if (req.method === 'GET' && pathname === '/api/ai/history') {"
s = s.replace(marker, """    if (req.method === 'GET' && pathname === '/api/ai/status') {
        return sendJSON(res, 200, { success: true, status: getLocalAIStatus() });
    }

""" + marker)

marker = "    // LUNEX AI API ROUTES\n"
s = s.replace(marker, marker + """
    if (pathname === '/api/ai/start') {
        try {
            return sendJSON(res, 200, {
                success: true, status: startLocalAI()
            });
        } catch (error) {
            return sendJSON(res, 400, { success: false, message: error.message });
        }
    }

    if (pathname === '/api/ai/stop') {
        try {
            return sendJSON(res, 200, {
                success: true, status: stopLocalAI()
            });
        } catch (error) {
            return sendJSON(res, 400, { success: false, message: error.message });
        }
    }

""")

p.write_text(s)
print("[OK] Local AI backend patch applied.")
print("[BACKUP]", backup)
