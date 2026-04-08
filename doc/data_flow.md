# Diagram 7 — Data Flow Diagram (DFD)

Menggambarkan aliran data dari semua sumber eksternal melalui proses-proses internal hingga ke penyimpanan dan output.

```mermaid
flowchart LR
    subgraph EXT["🌐 Entitas Eksternal"]
        USER["👤 User\n(Browser / CLI)"]
        BROWSER["🖥️ Dashboard\n(SSE Listener)"]
    end

    subgraph PROC["⚙️ Proses Sistem"]
        P1["P1\nValidasi &\nRate Limiting"]
        P2["P2\nPenyimpanan\nVote"]
        P3["P3\nKalkulasi\nZ-Score"]
        P4["P4\nBroadcast\nSSE"]
    end

    subgraph STORE["🗄️ Penyimpanan"]
        DS1[(votes_list\nRedis / Mock)]
        DS2[(rate_limit:IP\nRedis / Mock)]
    end

    %% Input flows
    USER -->|"POST /api/v1/votes\n{ user_id, vote_count }"| P1

    %% Rate Limiting
    P1 -->|"incr / expire"| DS2
    DS2 -->|"requestCount"| P1
    P1 -->|"Vote valid"| P2
    P1 -->|"429 Rejected"| USER

    %% Storage
    P2 -->|"rPush(newVote)"| DS1
    DS1 -->|"Konfirmasi tersimpan"| P2
    P2 -->|"201 Success + newVote"| USER
    P2 -->|"vote_update event"| P4

    %% Z-Score periodic check
    DS1 -->|"lRange (semua vote)"| P3
    P3 -->|"anomaly event\njika |Z| > 3.0"| P4

    %% SSE output
    P4 -->|"SSE: vote_update\nSSE: anomaly"| BROWSER

    style P1 fill:#1a3060,stroke:#4a80ff,color:#fff
    style P2 fill:#1a3060,stroke:#4a80ff,color:#fff
    style P3 fill:#3a1a1a,stroke:#ff6b6b,color:#fff
    style P4 fill:#1a3a1a,stroke:#6bff6b,color:#fff
    style DS1 fill:#2a2a40,stroke:#9988ff,color:#fff
    style DS2 fill:#2a2a40,stroke:#9988ff,color:#fff
```

---

## Keterangan Aliran Data

| ID | Aliran Data | Dari | Ke | Format |
|---|---|---|---|---|
| D1 | Request vote | User | P1 | JSON `{ user_id, vote_count }` |
| D2 | Counter request | P1 | DS2 | Key-value Redis |
| D3 | Keputusan rate limit | DS2 | P1 | integer `requestCount` |
| D4 | Vote valid | P1 | P2 | Vote object |
| D5 | Simpan vote | P2 | DS1 | JSON string (rPush) |
| D6 | Respons sukses | P2 | User | JSON `{ status, data }` |
| D7 | Trigger broadcast | P2 | P4 | Vote object |
| D8 | Semua vote | DS1 | P3 | Vote array (lRange) |
| D9 | Anomali terdeteksi | P3 | P4 | AnomalyPayload `{ zScore, ... }` |
| D10 | SSE stream | P4 | Browser | `event: vote_update/anomaly\ndata: {...}` |
