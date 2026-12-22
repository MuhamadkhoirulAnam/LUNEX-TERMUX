from pathlib import Path
import re
import shutil

html = Path("modules/hosting/panel/public/index.html")
js = Path("modules/hosting/panel/public/app.js")

h = html.read_text()
j = js.read_text()

shutil.copy2(html, str(html) + ".before-local-ai")
shutil.copy2(js, str(js) + ".before-local-ai")

new_html = '''
        <section id="ai-page" hidden>
            <div class="page-heading">
                <div>
                    <h2>AI Assistant</h2>
                    <p>Run your own local AI directly on this device.</p>
                </div>
                <button class="btn-secondary" onclick="aiClearHistory()">Clear History</button>
            </div>

            <div class="panel ai-runtime-panel">
                <div class="panel-header">
                    <h3>Local AI Runtime</h3>
                    <span id="ai-status" class="status-badge">Checking...</span>
                </div>
                <div class="ai-runtime-info">
                    <div>
                        <strong>Qwen2.5 0.5B Instruct</strong>
                        <p id="ai-runtime-detail">Checking runtime and model...</p>
                    </div>
                    <div class="ai-settings-actions">
                        <button id="ai-start-btn" class="btn-primary" onclick="aiStart()">Start AI</button>
                        <button id="ai-stop-btn" class="btn-secondary" onclick="aiStop()">Stop AI</button>
                    </div>
                </div>
                <p class="ai-note">Local inference • 127.0.0.1:8090 • No cloud API key required.</p>
            </div>

            <div class="ai-layout">
                <div class="panel ai-chat-panel">
                    <div class="panel-header">
                        <h3>Conversation</h3>
                        <span class="status-badge">Local Model</span>
                    </div>
                    <div id="ai-messages" class="ai-messages">
                        <div class="ai-welcome">
                            <h3>Welcome to LUNEX AI</h3>
                            <p>Start the local runtime to begin chatting.</p>
                        </div>
                    </div>
                    <div class="ai-composer">
                        <textarea id="ai-prompt" rows="3" placeholder="Ask LUNEX AI anything..."></textarea>
                        <button class="btn-primary" onclick="aiSend()">Send</button>
                    </div>
                </div>
            </div>
        </section>
'''

pattern = r'        <section id="ai-page" hidden>.*?        </section>'
h2, count = re.subn(pattern, lambda _: new_html.rstrip(), h, count=1, flags=re.S)
if count != 1:
    raise SystemExit("[ERROR] AI HTML section not found. No HTML changes saved.")

new_js = r'''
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
        alert(error.message);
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
        alert(error.message);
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
    aiRenderMessages();
    aiSetStatus('AI is responding...', 'loading');

    try {
        const result = await api('/api/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ messages: aiMessages.slice(-20) })
        });

        if (!result.reply) throw new Error('Local AI returned an empty response.');

        aiMessages.push({ role: 'assistant', content: result.reply });
        aiRenderMessages();
        aiSetStatus('Running', 'ready');
    } catch (error) {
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
    if (!confirm('Clear all AI conversation history?')) return;

    try {
        await api('/api/ai/history/clear', {
            method: 'POST',
            body: JSON.stringify({})
        });

        aiMessages = [];
        aiRenderMessages();
        aiSetStatus('History cleared', 'ready');
    } catch (error) {
        alert(error.message);
    }
}
'''

pattern = r'async function aiLoad\(\) \{.*?(?=// AUTO REFRESH)'
j2, count = re.subn(pattern, lambda _: new_js + "\n", j, count=1, flags=re.S)
if count != 1:
    raise SystemExit("[ERROR] AI JavaScript functions not found. No JS changes saved.")

j2 = j2.replace(
    "window.aiSaveConfig = aiSaveConfig;\nwindow.aiTestConnection = aiTestConnection;",
    "window.aiStart = aiStart;\nwindow.aiStop = aiStop;"
)

if "window.aiStart = aiStart;" not in j2:
    j2 = j2.replace(
        "window.aiLoad = aiLoad;",
        "window.aiLoad = aiLoad;\nwindow.aiStart = aiStart;\nwindow.aiStop = aiStop;"
    )

html.write_text(h2)
js.write_text(j2)

print("[OK] Local AI HTML updated.")
print("[OK] Local AI JavaScript updated.")
print("[BACKUP]", str(html) + ".before-local-ai")
print("[BACKUP]", str(js) + ".before-local-ai")
