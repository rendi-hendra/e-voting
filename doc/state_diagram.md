# Diagram 6 — State Diagram: FraudDetectionService

Menggambarkan siklus state dari `FraudDetectionService` mulai dari inisialisasi hingga deteksi anomali berulang.

```mermaid
stateDiagram-v2
    [*] --> Initializing : Server start\napp.listen()

    Initializing --> Idle : init() selesai\nlastCheckedId ditetapkan

    Idle --> Polling : setInterval() trigger\n(tiap 5 detik)

    Polling --> Idle : isProcessing == true\n(skip — masih sibuk)

    Polling --> FetchingVotes : isProcessing = false\nMulai proses

    FetchingVotes --> CheckingNewVotes : getAllVotes() selesai

    CheckingNewVotes --> Idle : Tidak ada vote baru\n(newVotes.length == 0)

    CheckingNewVotes --> CheckingHistory : Ada vote baru

    CheckingHistory --> SkippingZScore : historicalVotes < 5\n(data tidak cukup)
    CheckingHistory --> ComputingBaseline : historicalVotes ≥ 5

    SkippingZScore --> Idle : Update lastCheckedId\nisProcessing = false

    ComputingBaseline --> EvaluatingVotes : mean & stdDev dihitung

    EvaluatingVotes --> NormalVote : |Z-Score| ≤ 3.0
    EvaluatingVotes --> AnomalyDetected : |Z-Score| > 3.0

    NormalVote --> EvaluatingVotes : Proses vote berikutnya
    NormalVote --> Idle : Semua vote selesai\nisProcessing = false

    AnomalyDetected --> Broadcasting : emit('anomaly')\nbroadcast via SSE

    Broadcasting --> EvaluatingVotes : Proses vote berikutnya
    Broadcasting --> Idle : Semua vote selesai\nisProcessing = false

    Idle --> [*] : Server shutdown
```
