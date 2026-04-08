/**
 * simulate_fraud.js
 * Skenario simulasi deteksi kecurangan menggunakan Z-Score.
 *
 * Alur:
 * 1. Kirim 10 vote "normal" (vote_count kecil: 1-3) → baseline data
 * 2. Tunggu sebentar agar FraudDetectionService sempat memprosesnya
 * 3. Kirim 3 vote "anomali" (vote_count sangat tinggi: 50-100)
 * 4. FraudDetectionService akan menghitung Z-Score dan mendeteksi anomali
 * 5. Hasil anomali di-broadcast ke frontend via SSE
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';

const log = (msg, color = '\x1b[0m') => console.log(color + msg + '\x1b[0m');
const green = '\x1b[32m';
const red    = '\x1b[31m';
const yellow = '\x1b[33m';
const cyan   = '\x1b[36m';

// ─── POST helper ──────────────────────────────────────────────────────────────
function postVote(userId, voteCount) {
    return new Promise((resolve) => {
        const body = JSON.stringify({ user_id: userId, vote_count: voteCount });
        const opts = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/v1/votes',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
            }
        };

        const req = http.request(opts, (res) => {
            let data = '';
            res.on('data', d => data += d);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
                catch { resolve({ status: res.statusCode, body: data }); }
            });
        });

        req.on('error', err => resolve({ status: 0, body: err.message }));
        req.write(body);
        req.end();
    });
}

// ─── Sleep helper ──────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ─── Main Simulation ──────────────────────────────────────────────────────────
async function runSimulation() {
    log('\n========================================================', cyan);
    log('  🗳️  Simulasi Deteksi Kecurangan E-Voting (Z-Score)', cyan);
    log('========================================================\n', cyan);

    // ── TAHAP 1: Vote Normal (membangun baseline) ──────────────────────────────
    log('📊 TAHAP 1: Mengirim 10 vote NORMAL untuk membangun baseline...\n', yellow);

    const normalVotes = [
        { user: 'alice',   count: 1 },
        { user: 'bob',     count: 2 },
        { user: 'charlie', count: 1 },
        { user: 'diana',   count: 3 },
        { user: 'evan',    count: 1 },
        { user: 'fiona',   count: 2 },
        { user: 'george',  count: 1 },
        { user: 'hana',    count: 2 },
        { user: 'ivan',    count: 3 },
        { user: 'julia',   count: 1 },
    ];

    for (const v of normalVotes) {
        const result = await postVote(v.user, v.count);
        if (result.status === 201) {
            log(`  ✅ [Normal] ${v.user} → vote_count: ${v.count} (ID: ${result.body.data?.id})`, green);
        } else {
            log(`  ⚠️  [Error] ${v.user} → ${result.status}: ${JSON.stringify(result.body)}`, red);
        }
        await sleep(200); // jeda kecil antar request
    }

    // Statistik baseline
    const counts = normalVotes.map(v => v.count);
    const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
    const std  = Math.sqrt(counts.map(v => Math.pow(v - mean, 2)).reduce((a, b) => a + b, 0) / counts.length);
    log(`\n  📈 Baseline — Mean: ${mean.toFixed(2)}, Std Dev: ${std.toFixed(2)}`, cyan);
    log(`  📐 Z-Score threshold: 3.0  →  Anomali jika vote_count > ${(mean + 3 * std).toFixed(1)}\n`, cyan);

    // ── Tunggu FraudDetectionService selesai proses data normal ───────────────
    log('⏳ Menunggu 6 detik agar FraudDetectionService memproses data normal...', yellow);
    await sleep(6000);

    // ── TAHAP 2: Vote Anomali (Z-Score tinggi, akan terdeteksi) ──────────────
    log('\n🚨 TAHAP 2: Mengirim 3 vote ANOMALI (vote_count jauh di atas rata-rata)...\n', red);

    const anomalyVotes = [
        { user: 'attacker_01', count: 50 },
        { user: 'attacker_02', count: 75 },
        { user: 'attacker_03', count: 100 },
    ];

    for (const v of anomalyVotes) {
        const result = await postVote(v.user, v.count);
        if (result.status === 201) {
            log(`  🚨 [ANOMALI] ${v.user} → vote_count: ${v.count} (ID: ${result.body.data?.id}) ← INI CURANG!`, red);
        } else {
            log(`  ⚠️  [Error] ${v.user} → ${result.status}: ${JSON.stringify(result.body)}`, red);
        }
        await sleep(200);
    }

    log('\n⏳ Menunggu 6 detik agar FraudDetectionService mendeteksi anomali...', yellow);
    await sleep(6000);

    log('\n========================================================', cyan);
    log('  ✅ Simulasi selesai! Periksa dashboard di:', cyan);
    log('  👉  http://localhost:3000', cyan);
    log('  Anomali seharusnya terlihat di grafik & log suara.', cyan);
    log('========================================================\n', cyan);
}

runSimulation().catch(console.error);
