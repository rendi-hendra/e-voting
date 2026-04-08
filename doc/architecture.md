# Diagram 1 — Arsitektur Sistem

Diagram ini menggambarkan komponen-komponen utama sistem e-voting dan bagaimana mereka saling terhubung.

```mermaid
graph TB
    subgraph CLIENT["🌐 CLIENT LAYER"]
        direction LR
        Browser["🖥️ Browser\n(Dashboard UI)"]
        Simulator["🧪 simulate_fraud.js\n(CLI Script)"]
        TestClient["🔧 test_client.js\n(SSE Tester)"]
    end

    subgraph SERVER["⚙️ SERVER LAYER — Node.js / Express :3000"]
        direction TB

        subgraph MIDDLEWARE["Middleware"]
            RateLimit["🛡️ rateLimiter.js\nMaks 5 req/detik per IP/user"]
        end

        subgraph CONTROLLERS["Controllers"]
            FDC["FraudDetectionController\n• handleVote()\n• streamVotes()"]
        end

        subgraph SERVICES["Services"]
            FDS["FraudDetectionService\n• checkForNewVotes()\n• polling tiap 5 detik\n• emit anomaly event"]
            SS["StreamService\n• addClient()\n• removeClient()\n• broadcast()"]
        end

        subgraph UTILS["Utils"]
            MATH["math.js\n• calculateMean()\n• calculateStdDev()\n• calculateZScore()"]
        end

        subgraph REPOSITORIES["Repositories"]
            VR["VoteRepository\n• getAllVotes()\n• addVote()\n• clearAll()"]
        end
    end

    subgraph STORAGE["🗄️ STORAGE LAYER"]
        Redis["Redis\nlocalhost:6379"]
        Mock["In-Memory Mock\n(fallback otomatis)"]
    end

    %% Client → Server connections
    Browser -->|"POST /api/v1/votes"| RateLimit
    Browser -->|"GET /api/v1/votes/stream (SSE)"| FDC
    Simulator -->|"POST /api/v1/votes"| RateLimit
    TestClient -->|"GET /api/v1/votes/stream (SSE)"| FDC

    %% Middleware → Controller
    RateLimit -->|lolos check| FDC

    %% Controller → Services/Repo
    FDC -->|"addVote()"| VR
    FDC -->|"broadcast('vote_update')"| SS

    %% FraudDetection flow
    FDS -->|"getAllVotes()"| VR
    FDS -->|"calculateZScore()"| MATH
    FDS -->|"broadcast('anomaly')"| SS

    %% SSE back to Browser
    SS -->|"SSE event stream"| Browser
    SS -->|"SSE event stream"| TestClient

    %% Storage
    VR -->|"connect()"| Redis
    VR -.->|"fallback jika Redis gagal"| Mock

    %% Style
    classDef clientStyle fill:#1e3a5f,stroke:#4a9eff,color:#fff
    classDef serverStyle fill:#1a2e1a,stroke:#4caf50,color:#fff
    classDef storageStyle fill:#3a1a1a,stroke:#f44336,color:#fff
    classDef utilStyle fill:#2a2a1a,stroke:#ffeb3b,color:#fff

    class Browser,Simulator,TestClient clientStyle
    class FDC,FDS,SS,RateLimit,VR serverStyle
    class Redis,Mock storageStyle
    class MATH utilStyle
```
