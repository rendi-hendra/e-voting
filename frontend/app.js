/**
 * E-Voting Real-time Monitor — Frontend Logic
 * Connects to the backend SSE stream and updates the UI in real-time.
 */

const BACKEND_URL = 'http://localhost:3000';
const SSE_ENDPOINT = `${BACKEND_URL}/api/v1/votes/stream`;
const MAX_CHART_POINTS = 20;
const TOAST_DURATION_MS = 8000;

// ─── State ───────────────────────────────────────────────────────────────────
let totalVotes = 0;
let totalAnomalies = 0;
let toastTimer = null;
let eventSource = null;
let reconnectDelay = 1000;

// ─── Chart Setup ─────────────────────────────────────────────────────────────
const ctx = document.getElementById('voteChart').getContext('2d');
const chartData = {
    labels: [],
    datasets: [
        {
            label: 'Jumlah Suara',
            data: [],
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.12)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#6366f1',
            pointBorderColor: '#0a0f1e',
            pointBorderWidth: 2,
            pointHoverRadius: 6,
        },
        {
            label: 'Anomali',
            data: [],
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderWidth: 2,
            fill: false,
            tension: 0.4,
            pointRadius: 6,
            pointBackgroundColor: '#ef4444',
            pointBorderColor: '#0a0f1e',
            pointBorderWidth: 2,
            pointHoverRadius: 8,
        }
    ]
};

const chart = new Chart(ctx, {
    type: 'line',
    data: chartData,
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        scales: {
            x: {
                grid: { color: 'rgba(255,255,255,0.05)' },
                ticks: { color: '#475569', font: { size: 11 }, maxTicksLimit: 8 },
            },
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(255,255,255,0.05)' },
                ticks: { color: '#475569', font: { size: 11 }, stepSize: 1 }
            }
        },
        plugins: {
            legend: {
                labels: { color: '#94a3b8', font: { size: 12 }, usePointStyle: true, boxWidth: 8 }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 22, 41, 0.95)',
                borderColor: 'rgba(99, 102, 241, 0.4)',
                borderWidth: 1,
                titleColor: '#f1f5f9',
                bodyColor: '#94a3b8',
                padding: 12,
                callbacks: {
                    label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y}`
                }
            }
        }
    }
});

// ─── Connection Status ────────────────────────────────────────────────────────
function setConnectionStatus(state) {
    const banner = document.getElementById('connectionBanner');
    const text = document.getElementById('connectionText');
    const icon = document.getElementById('connectionIcon');
    const dot = document.getElementById('statusDot');
    const label = document.getElementById('statusLabel');

    banner.className = `connection-banner ${state}`;

    if (state === 'connected') {
        icon.textContent = '✅';
        text.textContent = 'Terhubung — Menerima data real-time';
        dot.className = 'status-dot online';
        label.textContent = 'Online';
    } else if (state === 'disconnected') {
        icon.textContent = '🔄';
        text.textContent = 'Terputus — Mencoba menghubungkan kembali...';
        dot.className = 'status-dot offline';
        label.textContent = 'Reconnecting';
    } else {
        icon.textContent = '❌';
        text.textContent = 'Error — Tidak dapat terhubung ke server';
        dot.className = 'status-dot error';
        label.textContent = 'Error';
    }
}

// ─── Anomaly Toast ────────────────────────────────────────────────────────────
function showAnomalyToast(message) {
    document.getElementById('toastMessage').textContent = message;
    const toast = document.getElementById('anomalyToast');
    toast.classList.remove('hidden');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, TOAST_DURATION_MS);
}

function hideToast() {
    document.getElementById('anomalyToast').classList.add('hidden');
}

// ─── Chart Update ─────────────────────────────────────────────────────────────
function updateChart(vote, isAnomaly) {
    const label = `#${vote.id}`;

    if (chartData.labels.length >= MAX_CHART_POINTS) {
        chartData.labels.shift();
        chartData.datasets[0].data.shift();
        chartData.datasets[1].data.shift();
    }

    chartData.labels.push(label);
    chartData.datasets[0].data.push(isAnomaly ? null : vote.vote_count);
    chartData.datasets[1].data.push(isAnomaly ? vote.vote_count : null);
    chart.update();
}

// ─── Vote Log Update ──────────────────────────────────────────────────────────
function addVoteLog(vote, isAnomaly) {
    const empty = document.getElementById('emptyState');
    if (empty) empty.style.display = 'none';

    const list = document.getElementById('voteLogs');
    const initial = vote.user_id ? vote.user_id.charAt(0).toUpperCase() : '?';
    const timeStr = vote.timestamp || new Date().toLocaleTimeString('id-ID');
    const label = isAnomaly ? '🚨 Anomali' : '✅ Normal';
    const badgeClass = isAnomaly ? 'anomaly-badge' : 'normal';
    const itemClass = isAnomaly ? 'vote-item anomaly' : 'vote-item';

    const li = document.createElement('li');
    li.className = itemClass;
    li.innerHTML = `
        <div class="vote-avatar">${initial}</div>
        <div class="vote-info">
            <div class="vote-user">${vote.user_id || 'Unknown'}</div>
            <div class="vote-time">ID: ${vote.id || '—'} · ${timeStr}</div>
        </div>
        <span class="vote-badge ${badgeClass}">${label}</span>
    `;

    // Prepend so latest is at top
    list.insertBefore(li, list.firstChild);

    // Trim old logs to avoid memory bloat
    while (list.children.length > 50) {
        list.removeChild(list.lastChild);
    }
}

// ─── Counter Updates ──────────────────────────────────────────────────────────
function incrementTotalVotes() {
    totalVotes++;
    document.getElementById('totalVotes').textContent = totalVotes;
}

function incrementAnomalies() {
    totalAnomalies++;
    document.getElementById('totalAnomalies').textContent = totalAnomalies;
}

// ─── Clear Log ────────────────────────────────────────────────────────────────
function clearLog() {
    document.getElementById('voteLogs').innerHTML = '';
    document.getElementById('emptyState').style.display = '';
}

// ─── EventSource Connection ───────────────────────────────────────────────────
function connect() {
    if (eventSource) eventSource.close();

    setConnectionStatus('disconnected');
    eventSource = new EventSource(SSE_ENDPOINT);

    eventSource.addEventListener('open', () => {
        setConnectionStatus('connected');
        reconnectDelay = 1000; // reset backoff
    });

    // Handle 'vote_update' events (normal votes)
    eventSource.addEventListener('vote_update', (e) => {
        const vote = JSON.parse(e.data);
        incrementTotalVotes();
        updateChart(vote, false);
        addVoteLog(vote, false);
    });

    // Handle 'anomaly' events (from FraudDetectionService)
    eventSource.addEventListener('anomaly', (e) => {
        const vote = JSON.parse(e.data);
        incrementTotalVotes();
        incrementAnomalies();
        updateChart(vote, true);
        addVoteLog(vote, true);
        showAnomalyToast(
            `User "${vote.user_id}" terdeteksi anomali! Z-Score: ${vote.zScore?.toFixed(2) || 'N/A'} (ID: ${vote.id})`
        );
    });

    eventSource.addEventListener('error', () => {
        setConnectionStatus('error');
        eventSource.close();

        // Exponential back-off reconnect (max 30s)
        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
        console.log(`Reconnecting in ${reconnectDelay / 1000}s...`);
        setTimeout(connect, reconnectDelay);
    });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
connect();
