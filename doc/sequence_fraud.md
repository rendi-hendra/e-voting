# Diagram 3 — Sequence Diagram: Alur Deteksi Fraud (Z-Score)

Menggambarkan bagaimana `FraudDetectionService` secara periodik mengevaluasi vote baru menggunakan Z-Score dan menyiarkan peringatan anomali.

```mermaid
sequenceDiagram
    participant Timer as ⏱️ setInterval (5 detik)
    participant FDS as FraudDetectionService
    participant VR as VoteRepository
    participant MATH as utils/math.js
    participant SS as StreamService
    participant Browser as 🖥️ Browser (SSE)

    loop Setiap 5 detik
        Timer->>+FDS: checkForNewVotes()

        alt isProcessing == true
            FDS-->>Timer: skip (sedang berjalan)
        else isProcessing == false
            FDS-->>FDS: isProcessing = true

            FDS->>+VR: getAllVotes()
            VR-->>-FDS: allVotes[]

            FDS-->>FDS: newVotes = allVotes.filter(v.id > lastCheckedId)

            alt newVotes.length == 0
                FDS-->>Timer: tidak ada vote baru
            else ada vote baru
                FDS-->>FDS: historicalVotes = allVotes.filter(v.id ≤ lastCheckedId)

                alt historicalVotes.length < 5
                    Note over FDS: Belum cukup data historis
                    FDS-->>FDS: update lastCheckedId saja
                else historicalVotes.length ≥ 5
                    FDS->>+MATH: calculateMean(voteCounts)
                    MATH-->>-FDS: μ (mean)

                    FDS->>+MATH: calculateStandardDeviation(voteCounts, μ)
                    MATH-->>-FDS: σ (stdDev)

                    loop Untuk setiap vote baru
                        FDS->>+MATH: calculateZScore(vote.vote_count, μ, σ)
                        MATH-->>-FDS: Z

                        alt |Z| > 3.0 — ANOMALI!
                            FDS-->>FDS: emit('anomaly', { ...vote, zScore, detectedAt })
                            FDS->>SS: broadcast('anomaly', anomalyData)
                            SS-->>Browser: SSE event: anomaly\n{ user_id, vote_count, zScore }
                            Note over Browser: 🚨 Toast alert muncul di dashboard
                        else |Z| ≤ 3.0 — Normal
                            Note over FDS: Vote dianggap wajar
                        end

                        FDS-->>FDS: lastCheckedId = vote.id
                    end
                end
            end

            FDS-->>FDS: isProcessing = false
        end
    end
```
