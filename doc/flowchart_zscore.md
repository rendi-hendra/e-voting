# Diagram 4 — Flowchart: Algoritma Perhitungan Z-Score

Menggambarkan langkah-langkah komputasi Z-Score dari awal hingga keputusan anomali atau normal.

```mermaid
flowchart TD
    START([▶ Mulai: Vote Baru Diterima]) --> HIST

    HIST["📦 Ambil semua data historis\nvote_count[]"] --> CHECK_MIN

    CHECK_MIN{Jumlah data\nhistoris ≥ 5?}
    CHECK_MIN -- Tidak --> SKIP["⏭ Skip Z-Score\nUpdate lastCheckedId"]
    CHECK_MIN -- Ya --> CALC_MEAN

    SKIP --> END_SKIP([⏹ Selesai — Tunggu data lebih banyak])

    CALC_MEAN["🔢 Hitung Mean (μ)\nμ = Σ(vote_count) / n"] --> CALC_DIFF

    CALC_DIFF["📐 Hitung deviasi kuadrat\ntiap nilai: (xᵢ - μ)²"] --> CALC_VAR

    CALC_VAR["➕ Rata-rata deviasi kuadrat\nVariance = Σ(xᵢ - μ)² / n"] --> CALC_STD

    CALC_STD["√ Hitung Standar Deviasi (σ)\nσ = √Variance"] --> CHECK_STD

    CHECK_STD{"σ == 0?"}
    CHECK_STD -- Ya --> ZERO["Z-Score = 0\n(semua nilai identik)"]
    CHECK_STD -- Tidak --> CALC_Z

    CALC_Z["📊 Hitung Z-Score\nZ = (x - μ) / σ"] --> ABS_Z

    ABS_Z["🔁 Ambil nilai absolut\n|Z|"] --> THRESHOLD

    THRESHOLD{"|Z| > 3.0\n(threshold)?"}

    THRESHOLD -- Tidak --> NORMAL["✅ NORMAL\nVote dianggap wajar\nUpdate lastCheckedId"]
    THRESHOLD -- Ya --> ANOMALY["🚨 ANOMALI TERDETEKSI!\nEmit event 'anomaly'\nBroadcast via SSE ke browser"]

    NORMAL --> END_N([⏹ Selesai])
    ANOMALY --> LOG["📝 Log ke console:\n[ANOMALY] Vote ID: X, Z-Score: Y"]
    ZERO --> END_Z([⏹ Selesai])
    LOG --> END_A([⏹ Selesai])

    style START fill:#1a3a5c,stroke:#4a9eff,color:#fff
    style ANOMALY fill:#5c1a1a,stroke:#ff4444,color:#fff
    style NORMAL fill:#1a3a1a,stroke:#44ff44,color:#fff
    style THRESHOLD fill:#3a3a1a,stroke:#ffdd44,color:#fff
    style CHECK_MIN fill:#3a3a1a,stroke:#ffdd44,color:#fff
    style CHECK_STD fill:#3a3a1a,stroke:#ffdd44,color:#fff
    style ZERO fill:#2a2a2a,stroke:#888,color:#ccc
    style SKIP fill:#2a2a2a,stroke:#888,color:#ccc
```

---

## Penjelasan Setiap Langkah

| Langkah | Rumus | Contoh Numerik |
|---|---|---|
| **Data Historis** | `[1, 2, 1, 3, 1, 2, 1, 2, 3, 1]` | 10 vote normal |
| **Mean (μ)** | `Σx / n = 17 / 10` | **μ = 1.70** |
| **Variance** | `Σ(xᵢ - μ)² / n = 6.10 / 10` | **Var = 0.61** |
| **Std Dev (σ)** | `√0.61` | **σ = 0.781** |
| **Z-Score vote anomali (x=50)** | `(50 - 1.70) / 0.781` | **Z = 61.84** |
| **Keputusan** | `\|61.84\| > 3.0` | **🚨 ANOMALI!** |
