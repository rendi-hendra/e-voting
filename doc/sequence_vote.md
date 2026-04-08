# Diagram 2 — Sequence Diagram: Alur Vote Normal

Menggambarkan urutan interaksi antar komponen ketika seorang user mengirim satu vote yang valid.

```mermaid
sequenceDiagram
    actor User as 👤 User / Client
    participant RL as 🛡️ rateLimiter
    participant FDC as FraudDetectionController
    participant VR as VoteRepository
    participant SS as StreamService
    participant Browser as 🖥️ Browser (SSE)

    User->>+RL: POST /api/v1/votes\n{ user_id, vote_count }

    Note over RL: Cek request count\nper IP dalam 1 detik

    RL-->>RL: incr(rate_limit:IP)
    RL-->>RL: expire(key, 1 detik)

    alt requestCount ≤ 5 (normal)
        RL->>+FDC: next() — lolos
        FDC->>+VR: getAllVotes()
        VR-->>-FDC: [ ...existing votes ]
        FDC-->>FDC: generate newId = last.id + 1
        FDC->>+VR: addVote(newVote)
        VR-->>-FDC: newVote saved ✅
        FDC->>SS: broadcast('vote_update', newVote)
        SS-->>Browser: SSE event: vote_update\n{ id, user_id, vote_count, timestamp }
        FDC-->>-User: 201 Created\n{ status: 'success', data: newVote }
    else requestCount > 5 (spam)
        RL-->>User: 429 Too Many Requests\n{ status: 'error', message: 'Spamming' }
    end
```
