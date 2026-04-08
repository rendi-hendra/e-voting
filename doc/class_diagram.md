# Diagram 5 — Class Diagram

Menggambarkan struktur kelas, properti, metode, dan relasi antar komponen dalam sistem.

```mermaid
classDiagram
    direction TB

    class FraudDetectionController {
        +streamVotes(req, res) void
        +handleVote(req, res) Promise~void~
    }

    class FraudDetectionService {
        -threshold : number = 3.0
        -lastCheckedId : number = 0
        -isProcessing : boolean = false
        +init() Promise~void~
        +checkForNewVotes() Promise~void~
        -emit(event, data) void
    }

    class StreamService {
        -clients : Set~Response~
        +addClient(res) void
        +removeClient(res) void
        +broadcast(event, data) void
    }

    class VoteRepository {
        -listKey : string = "votes_list"
        -client : RedisClient|RedisMock
        -isConnected : boolean = false
        +connect() Promise~void~
        +getAllVotes() Promise~Vote[]~
        +addVote(voteData) Promise~Vote~
        +clearAll() Promise~void~
    }

    class RedisMock {
        -store : Map
        -lists : Map
        +connect() Promise~void~
        +lRange(key, start, end) Promise~string[]~
        +rPush(key, value) Promise~number~
        +incr(key) Promise~number~
        +expire(key, seconds) Promise~number~
        +del(key) Promise~number~
    }

    class MathUtils {
        <<utility>>
        +calculateMean(data) number$
        +calculateStandardDeviation(data, mean) number$
        +calculateZScore(x, mean, stdDev) number$
    }

    class rateLimiter {
        <<middleware>>
        +THRESHOLD : number = 5
        +handle(req, res, next) Promise~void~$
    }

    class Vote {
        <<interface>>
        +id : number
        +timestamp : string
        +user_id : string
        +vote_count : number
        +actual_label : string
    }

    class AnomalyPayload {
        <<interface>>
        +id : number
        +timestamp : string
        +user_id : string
        +vote_count : number
        +actual_label : string
        +zScore : number
        +detectedAt : string
    }

    %% Relationships
    FraudDetectionController --> FraudDetectionService : uses
    FraudDetectionController --> StreamService : uses
    FraudDetectionController --> VoteRepository : uses
    FraudDetectionController --> rateLimiter : uses as middleware

    FraudDetectionService --> VoteRepository : getAllVotes()
    FraudDetectionService --> MathUtils : calculateZScore()
    FraudDetectionService --> StreamService : broadcast('anomaly')
    FraudDetectionService --|> EventEmitter : extends

    VoteRepository --> RedisMock : fallback to

    FraudDetectionService ..> AnomalyPayload : emits
    FraudDetectionController ..> Vote : creates
    VoteRepository ..> Vote : stores & retrieves
```
