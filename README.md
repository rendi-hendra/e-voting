# 🗳️ E-Voting Real-time Monitoring System

> Sistem monitoring e-voting berbasis Node.js dengan deteksi kecurangan menggunakan **Statistik Z-Score** dan pembaruan grafik secara real-time melalui **Server-Sent Events (SSE)**.

[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?style=flat-square&logo=nodedotjs)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-v5-000000?style=flat-square&logo=express)](https://expressjs.com)
[![Redis](https://img.shields.io/badge/Redis-Optional-DC382D?style=flat-square&logo=redis)](https://redis.io)
[![License](https://img.shields.io/badge/License-ISC-blue?style=flat-square)](LICENSE)

---

## 📋 Daftar Isi

- [Gambaran Umum](#-gambaran-umum)
- [Fitur Utama](#-fitur-utama)
- [Arsitektur Sistem](#-arsitektur-sistem)
- [Struktur Proyek](#-struktur-proyek)
- [Algoritma Z-Score](#-algoritma-z-score)
- [Cara Kerja Deteksi Fraud](#-cara-kerja-deteksi-fraud)
- [API Reference](#-api-reference)
- [Instalasi & Menjalankan](#-instalasi--menjalankan)
- [Simulasi Kecurangan](#-simulasi-kecurangan)
- [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
- [📊 Dokumentasi Diagram](#-dokumentasi-diagram)

---

## 🌟 Gambaran Umum

Sistem ini adalah backend RESTful berbasis **Node.js + Express** yang dirancang untuk:

1. **Menerima suara (vote)** dari klien via HTTP POST.
2. **Menyimpan suara** ke Redis (atau in-memory mock jika Redis tidak tersedia).
3. **Mendeteksi anomali** secara periodik menggunakan algoritma statistik Z-Score.
4. **Menyiarkan hasil real-time** ke semua klien yang terhubung melalui Server-Sent Events (SSE).
5. **Menampilkan dashboard** berbasis web dengan grafik live Chart.js.

---

## ✨ Fitur Utama

| Fitur | Penjelasan |
|---|---|
| 📡 **Real-time SSE** | Update grafik dan alert langsung tanpa polling |
| 📊 **Z-Score Detection** | Deteksi anomali secara statistik berbasis data historis |
| 🛡️ **Rate Limiter** | Blokir request spam (maks 5 req/detik per user/IP) |
| 🗄️ **Redis Fallback** | Otomatis beralih ke in-memory jika Redis offline |
| 🖥️ **Frontend Dashboard** | UI real-time dengan Chart.js dan log suara |
| 🧪 **Fraud Simulator** | Script CLI untuk mensimulasikan skenario kecurangan |

---

## 🏗️ Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────┐
│                       FRONTEND (Browser)                    │
│  ┌─────────────────┐       ┌───────────────────────────┐   │
│  │  Dashboard UI   │◄──────│  EventSource (SSE Client) │   │
│  │  (Chart.js)     │       │  /api/v1/votes/stream     │   │
│  └─────────────────┘       └───────────────────────────┘   │
└──────────────────────────────┬──────────────────────────────┘
                               │ GET /api/v1/votes/stream
                               │ POST /api/v1/votes
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js / Express)              │
│                                                             │
│  ┌────────────────────────────────────────────────────┐    │
│  │            FraudDetectionController                │    │
│  │  handleVote()           streamVotes()              │    │
│  └────────┬────────────────────────┬────────────────--┘    │
│           │                        │                        │
│           ▼                        ▼                        │
│  ┌────────────────┐     ┌──────────────────────┐           │
│  │ VoteRepository │     │    StreamService       │           │
│  │ (Redis / Mock) │     │ (SSE Broadcast)        │           │
│  └────────────────┘     └──────────────────────┘           │
│           │                        ▲                        │
│           │                        │ emit('anomaly')        │
│           ▼                        │                        │
│  ┌──────────────────────────────────────────────────┐      │
│  │          FraudDetectionService                   │      │
│  │  (Polling setiap 5 detik → hitung Z-Score)       │      │
│  └──────────────────────────────────────────────────┘      │
│                                                             │
│  ┌──────────────────┐   ┌──────────────────────────┐       │
│  │   rateLimiter    │   │      utils/math.js        │       │
│  │   (Middleware)   │   │  mean / stdDev / zScore   │       │
│  └──────────────────┘   └──────────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
                               │
                               ▼
              ┌────────────────────────────┐
              │    Redis (port 6379)        │
              │  atau In-Memory Mock        │
              └────────────────────────────┘
```

---

## 📁 Struktur Proyek

```
e-voting/
├── doc/                                  # 📊 Dokumentasi diagram sistem
│   ├── architecture.md                   # Diagram arsitektur keseluruhan
│   ├── sequence_vote.md                  # Sequence diagram vote normal
│   ├── sequence_fraud.md                 # Sequence diagram deteksi fraud
│   ├── flowchart_zscore.md               # Flowchart algoritma Z-Score
│   ├── class_diagram.md                  # Class diagram komponen
│   ├── state_diagram.md                  # State diagram FraudDetectionService
│   └── data_flow.md                      # Data Flow Diagram (DFD)
│
├── frontend/
│   ├── index.html          # Halaman dashboard real-time
│   ├── app.js              # Logika SSE & Chart.js frontend
│   └── style.css           # Styling dark-mode premium
│
├── src/
│   ├── index.js            # Entry point server Express
│   │
│   ├── controllers/
│   │   └── FraudDetectionController.js   # Handler HTTP (SSE & vote)
│   │
│   ├── services/
│   │   ├── FraudDetectionService.js      # Logika polling & Z-Score
│   │   └── StreamService.js              # Manajemen koneksi SSE
│   │
│   ├── repositories/
│   │   └── VoteRepository.js             # Akses data Redis / Mock
│   │
│   ├── middlewares/
│   │   └── rateLimiter.js                # Anti-spam (5 req/detik)
│   │
│   └── utils/
│       └── math.js                       # Fungsi statistik Z-Score
│
├── simulate_fraud.js       # Script simulasi skenario kecurangan
├── test_client.js          # Script test SSE client
├── package.json
└── README.md
```

---

## 📐 Algoritma Z-Score

### Apa itu Z-Score?

**Z-Score** (atau *standard score*) adalah ukuran statistik yang menunjukkan **seberapa jauh sebuah nilai menyimpang dari rata-rata**, dalam satuan standar deviasi.

Z-Score digunakan untuk menjawab pertanyaan:
> *"Apakah nilai ini normal, atau sangat tidak biasa dibandingkan data lainnya?"*

---

### Rumus Z-Score

```
         x - μ
Z  =  ─────────
          σ
```

| Simbol | Nama | Keterangan |
|---|---|---|
| `x` | Nilai yang diuji | `vote_count` dari vote yang baru masuk |
| `μ` (mu) | Mean (rata-rata) | Rata-rata `vote_count` dari data historis |
| `σ` (sigma) | Standar Deviasi | Tingkat sebaran data historis |
| `Z` | Z-Score | Hasil akhir (negatif/positif) |

---

### Interpretasi Nilai Z-Score

| Nilai Z-Score | Interpretasi |
|---|---|
| `-1 < Z < 1` | ✅ **Normal** — masih dalam 1 standar deviasi |
| `-2 < Z < 2` | ✅ **Normal** — masih dalam 2 standar deviasi (95.4% data) |
| `-3 < Z < 3` | ⚠️ **Waspada** — mendekati batas ambang |
| `\|Z\| > 3` | 🚨 **ANOMALI** — sangat tidak biasa, terindikasi kecurangan |

> **Threshold sistem ini: `|Z| > 3.0`** (bisa dikonfigurasi di `FraudDetectionService.js`)

---

### Implementasi di Kode

Fungsi-fungsi statistik ada di `src/utils/math.js`:

```javascript
// 1. Menghitung Mean (Rata-rata)
const calculateMean = (data) => {
    const sum = data.reduce((acc, val) => acc + val, 0);
    return sum / data.length;
};

// 2. Menghitung Standar Deviasi (Populasi)
const calculateStandardDeviation = (data, mean) => {
    const squareDiffs = data.map((val) => Math.pow(val - mean, 2));
    const avgSquareDiff = calculateMean(squareDiffs);
    return Math.sqrt(avgSquareDiff);
};

// 3. Menghitung Z-Score
const calculateZScore = (x, mean, stdDev) => {
    if (stdDev === 0) return 0; // hindari pembagian dengan nol
    return (x - mean) / stdDev;
};
```

---

### Contoh Perhitungan Nyata

Misalkan data historis (10 vote normal):

| Vote | alice | bob | charlie | diana | evan | fiona | george | hana | ivan | julia |
|---|---|---|---|---|---|---|---|---|---|---|
| `vote_count` | 1 | 2 | 1 | 3 | 1 | 2 | 1 | 2 | 3 | 1 |

**Langkah 1 — Hitung Mean:**
```
μ = (1+2+1+3+1+2+1+2+3+1) / 10
μ = 17 / 10
μ = 1.70
```

**Langkah 2 — Hitung Standar Deviasi:**
```
Deviasi kuadrat tiap nilai dari mean:
(1-1.7)² = 0.49
(2-1.7)² = 0.09
(1-1.7)² = 0.49
(3-1.7)² = 1.69
(1-1.7)² = 0.49
(2-1.7)² = 0.09
(1-1.7)² = 0.49
(2-1.7)² = 0.09
(3-1.7)² = 1.69
(1-1.7)² = 0.49

Rata-rata kuadrat deviasi = (0.49+0.09+0.49+1.69+0.49+0.09+0.49+0.09+1.69+0.49) / 10
                          = 6.10 / 10 = 0.61

σ = √0.61 ≈ 0.781
```

**Langkah 3 — Hitung Z-Score vote anomali (`vote_count = 50`):**
```
Z = (50 - 1.70) / 0.781
Z = 48.30 / 0.781
Z ≈ 61.84  ← JAUH MELAMPAUI threshold 3.0 → 🚨 ANOMALI!
```

**Batas normal (95% data):** vote_count harus < `μ + 3σ = 1.70 + (3 × 0.781) ≈ 4.04`

---

## 🔍 Cara Kerja Deteksi Fraud

### Alur Lengkap

```
 Klien POST /api/v1/votes
         │
         ▼
 ┌─────────────────┐
 │  Rate Limiter   │──► Tolak jika > 5 req/detik (HTTP 429)
 └────────┬────────┘
          │ Lolos
          ▼
 ┌─────────────────────────────────────┐
 │     FraudDetectionController        │
 │  Simpan vote ke Redis / Mock        │
 │  Broadcast 'vote_update' via SSE    │
 └─────────────────────────────────────┘

 ...setiap 5 detik...

 ┌─────────────────────────────────────────────────┐
 │          FraudDetectionService (polling)        │
 │                                                 │
 │  1. Ambil semua vote dari repository            │
 │  2. Filter vote baru (id > lastCheckedId)       │
 │  3. Cek: ada ≥ 5 data historis?                │
 │     TIDAK → skip, update lastCheckedId saja     │
 │     YA    →                                     │
 │       a. Hitung Mean dari data historis         │
 │       b. Hitung Standar Deviasi                 │
 │       c. Untuk tiap vote baru:                  │
 │          - Hitung Z-Score                       │
 │          - Jika |Z| > 3.0:                      │
 │            → emit('anomaly')                    │
 │            → broadcast ke SSE clients           │
 │       d. Update lastCheckedId                   │
 └─────────────────────────────────────────────────┘

 SSE Clients (Browser):
 ├── Event 'vote_update' → update grafik Chart.js
 └── Event 'anomaly'     → tampilkan toast alert 🚨
```

### Kenapa Butuh ≥ 5 Data Historis?

Standar deviasi tidak bermakna jika dihitung dari terlalu sedikit data:
- **< 2 data** → standar deviasi = 0 (tidak ada variasi)
- **< 5 data** → hasil tidak stabil dan sering menghasilkan false-positive

Sistem ini menetapkan **minimum 5 data historis** sebelum mulai mengevaluasi Z-Score.

---

## 🌐 API Reference

### `POST /api/v1/votes`
Merekam satu vote baru.

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "user_id": "alice",
  "vote_count": 1
}
```

**Response `201 Created`:**
```json
{
  "status": "success",
  "message": "Vote recorded and streamed",
  "data": {
    "id": 1,
    "timestamp": "12:34:56",
    "user_id": "alice",
    "vote_count": 1,
    "actual_label": "normal"
  }
}
```

**Response `429 Too Many Requests` (Rate Limited):**
```json
{
  "status": "error",
  "message": "Fraud Detected: Terlalu banyak request (Spamming)",
  "data": {
    "identifier": "::1",
    "requestCount": 6,
    "threshold": 5
  }
}
```

---

### `GET /api/v1/votes/stream`
Membuka koneksi **Server-Sent Events (SSE)** untuk menerima update real-time.

**Contoh penggunaan (JavaScript):**
```javascript
const source = new EventSource('http://localhost:3000/api/v1/votes/stream');

source.addEventListener('vote_update', (e) => {
    const vote = JSON.parse(e.data);
    console.log('Vote baru:', vote);
});

source.addEventListener('anomaly', (e) => {
    const anomaly = JSON.parse(e.data);
    console.warn('ANOMALI!', anomaly.user_id, '→ Z-Score:', anomaly.zScore.toFixed(2));
});
```

**Payload event `vote_update`:**
```json
{
  "id": 11,
  "timestamp": "12:35:00",
  "user_id": "attacker_01",
  "vote_count": 50,
  "actual_label": "normal"
}
```

**Payload event `anomaly`:**
```json
{
  "id": 11,
  "timestamp": "12:35:00",
  "user_id": "attacker_01",
  "vote_count": 50,
  "actual_label": "normal",
  "zScore": 61.84,
  "detectedAt": "2026-04-08T12:35:05.000Z"
}
```

---

### `GET /`
Menampilkan status sistem dan daftar endpoint.

**Response `200 OK`:**
```json
{
  "status": "online",
  "system": "E-Voting Real-time Monitoring",
  "endpoints": {
    "vote_stream": "/api/v1/votes/stream (SSE)",
    "submit_vote": "/api/v1/votes (POST) [Rate Limited]"
  }
}
```

---

## 🚀 Instalasi & Menjalankan

### Prasyarat

- **Node.js** v18 atau lebih baru
- **Redis** (opsional — sistem akan fallback ke in-memory jika tidak ada)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/rendi-hendra/e-voting.git
cd e-voting
npm install
```

### 2. Jalankan Server

```bash
npm start
```

Output yang diharapkan:
```
========================================
Server running on http://localhost:3000
========================================
⚠️  Redis server not found. Using In-Memory Mock Redis.
FraudDetectionService initialized. Last Checked ID: 0
```

> Jika Redis berjalan di `localhost:6379`, output akan menampilkan:
> `✅ Connected to Redis server`

### 3. Buka Dashboard

Buka browser dan akses: **[http://localhost:3000](http://localhost:3000)**

---

## 🧪 Simulasi Kecurangan

Gunakan script `simulate_fraud.js` untuk mensimulasikan skenario kecurangan:

```bash
node simulate_fraud.js
```

### Skenario Simulasi

**TAHAP 1 — Bangun Baseline (10 vote normal):**
```
alice     → vote_count: 1
bob       → vote_count: 2
charlie   → vote_count: 1
diana     → vote_count: 3
evan      → vote_count: 1
fiona     → vote_count: 2
george    → vote_count: 1
hana      → vote_count: 2
ivan      → vote_count: 3
julia     → vote_count: 1

📈 Baseline — Mean: 1.70, Std Dev: 0.78
📐 Anomali jika vote_count > 4.0
```

*(Tunggu 6 detik agar FraudDetectionService memproses data normal)*

**TAHAP 2 — Kirim Vote Anomali:**
```
attacker_01 → vote_count: 50  → Z-Score ≈ 61.9 🚨 ANOMALI!
attacker_02 → vote_count: 75  → Z-Score ≈ 94.0 🚨 ANOMALI!
attacker_03 → vote_count: 100 → Z-Score ≈ 125.5 🚨 ANOMALI!
```

*(Tunggu 6 detik lagi → anomali akan muncul di dashboard)*

### Output Server yang Diharapkan

```
Found 3 new votes at 12:35:06
  Baseline: mean=1.70, stdDev=0.78 (from 10 votes)
  Vote #11 (attacker_01) count=50 → Z-Score: 61.84
[ANOMALY] Detected anomaly in vote ID: 11, Z-Score: 61.84
  Vote #12 (attacker_02) count=75 → Z-Score: 94.00
[ANOMALY] Detected anomaly in vote ID: 12, Z-Score: 94.00
  Vote #13 (attacker_03) count=100 → Z-Score: 125.41
[ANOMALY] Detected anomaly in vote ID: 13, Z-Score: 125.41
```

---

## 🛠️ Teknologi yang Digunakan

| Teknologi | Versi | Kegunaan |
|---|---|---|
| **Node.js** | v18+ | Runtime JavaScript server-side |
| **Express** | v5 | Framework HTTP server |
| **Redis** | v5 (client) | Penyimpanan data vote (opsional) |
| **CORS** | v2 | Cross-Origin Resource Sharing |
| **Chart.js** | v4.4 | Visualisasi grafik di frontend |
| **SSE** (native) | — | Real-time event streaming ke browser |
| **EventEmitter** (native) | — | Propagasi event antar-service |

---

## ⚙️ Konfigurasi

| Parameter | Lokasi | Default | Keterangan |
|---|---|---|---|
| `PORT` | `src/index.js` | `3000` | Port server |
| `threshold` (Z-Score) | `FraudDetectionService.js` | `3.0` | Batas anomali |
| `THRESHOLD` (Rate Limit) | `rateLimiter.js` | `5` | Maks request/detik |
| Polling interval | `FraudDetectionService.js` | `5000 ms` | Frekuensi cek vote baru |
| Min historical data | `FraudDetectionService.js` | `5` | Minimum data sebelum Z-Score aktif |
| Redis URL | `VoteRepository.js` | `redis://localhost:6379` | Alamat Redis server |

---

## 📊 Dokumentasi Diagram

Semua diagram sistem tersimpan di folder [`doc/`](./doc/) dalam format Mermaid yang dapat dirender di GitHub.

| # | File | Jenis Diagram | Deskripsi |
|---|---|---|---|
| 1 | [architecture.md](./doc/architecture.md) | **Graph** | Arsitektur sistem lengkap — semua komponen & koneksinya |
| 2 | [sequence_vote.md](./doc/sequence_vote.md) | **Sequence** | Alur pengiriman satu vote normal dari klien hingga SSE |
| 3 | [sequence_fraud.md](./doc/sequence_fraud.md) | **Sequence** | Alur polling Z-Score & broadcast anomali setiap 5 detik |
| 4 | [flowchart_zscore.md](./doc/flowchart_zscore.md) | **Flowchart** | Algoritma Z-Score langkah demi langkah + tabel numerik |
| 5 | [class_diagram.md](./doc/class_diagram.md) | **Class** | Struktur kelas, properti, metode, dan relasi antar komponen |
| 6 | [state_diagram.md](./doc/state_diagram.md) | **State** | Siklus hidup `FraudDetectionService` dari init hingga shutdown |
| 7 | [data_flow.md](./doc/data_flow.md) | **DFD** | Aliran data dari semua sumber eksternal ke penyimpanan & output |

### Preview Diagram Utama

#### 1. Arsitektur Sistem

```mermaid
graph TB
    subgraph CLIENT["🌐 CLIENT"]
        Browser["🖥️ Browser (Dashboard)"]
        CLI["🧪 simulate_fraud.js"]
    end

    subgraph SERVER["⚙️ SERVER — Express :3000"]
        RL["🛡️ rateLimiter"]
        FDC["FraudDetectionController"]
        FDS["FraudDetectionService\n(polling 5 detik, Z-Score)"]
        SS["StreamService (SSE)"]        
        VR["VoteRepository\n(Redis / Mock)"]
        MATH["utils/math.js\n(mean, stdDev, zScore)"]
    end

    subgraph STORAGE["🗄️ STORAGE"]
        Redis[("Redis / In-Memory Mock")]
    end

    Browser -->|POST /api/v1/votes| RL
    CLI -->|POST /api/v1/votes| RL
    Browser -->|GET /api/v1/votes/stream| FDC
    RL --> FDC
    FDC --> VR
    FDC --> SS
    FDS --> VR
    FDS --> MATH
    FDS --> SS
    SS -->|SSE events| Browser
    VR --> Redis
```

#### 2. Flowchart Algoritma Z-Score

```mermaid
flowchart TD
    A([Vote Baru Diterima]) --> B[Ambil data historis]
    B --> C{historis ≥ 5?}
    C -- Tidak --> D[Skip — update lastCheckedId]
    C -- Ya --> E[Hitung Mean μ]
    E --> F[Hitung Std Dev σ]
    F --> G{σ == 0?}
    G -- Ya --> H[Z = 0]
    G -- Tidak --> I["Z = (x - μ) / σ"]
    I --> J{"|Z| > 3.0?"}
    J -- Tidak --> K[✅ Normal]
    J -- Ya --> L[🚨 ANOMALI\nBroadcast SSE]
```

#### 3. State FraudDetectionService

```mermaid
stateDiagram-v2
    [*] --> Initializing
    Initializing --> Idle : init() selesai
    Idle --> Polling : setInterval (5 detik)
    Polling --> Idle : isProcessing == true
    Polling --> FetchingVotes : mulai proses
    FetchingVotes --> CheckingNewVotes
    CheckingNewVotes --> Idle : tidak ada vote baru
    CheckingNewVotes --> ComputingBaseline : ada vote baru & historis ≥ 5
    ComputingBaseline --> EvaluatingVotes
    EvaluatingVotes --> AnomalyDetected : |Z| > 3.0
    EvaluatingVotes --> Idle : semua vote normal
    AnomalyDetected --> Broadcasting : emit + SSE
    Broadcasting --> Idle
```

---

## 📚 Referensi

- [Z-Score — Wikipedia](https://en.wikipedia.org/wiki/Standard_score)
- [Server-Sent Events — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [Chart.js Documentation](https://www.chartjs.org/docs/)
- [Redis Node.js Client](https://redis.js.org/)

---

<div align="center">

**Dibuat dengan ❤️ oleh [rendi-hendra](https://github.com/rendi-hendra)**

</div>
