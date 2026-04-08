const EventEmitter = require('events');
const voteRepository = require('../repositories/VoteRepository');
const { calculateMean, calculateStandardDeviation, calculateZScore } = require('../utils/math');
const streamService = require('./StreamService');

class FraudDetectionService extends EventEmitter {
    constructor() {
        super();
        this.threshold = 3.0; // Z-Score > 3 is considered an anomaly
        this.lastCheckedId = 0;
        this.isProcessing = false;
    }

    /**
     * Initializes the service by setting the lastCheckedId to the current last item in dataset.
     */
    async init() {
        const votes = await voteRepository.getAllVotes();
        if (votes.length > 0) {
            this.lastCheckedId = votes[votes.length - 1].id;
        }
        console.log(`FraudDetectionService initialized. Last Checked ID: ${this.lastCheckedId}`);
        
        // Start periodic check every 5 seconds
        setInterval(() => this.checkForNewVotes(), 5000);
    }

    /**
     * Periodically checks for new votes and analyzes them.
     */
    async checkForNewVotes() {
        if (this.isProcessing) return;
        this.isProcessing = true;

        try {
            const allVotes = await voteRepository.getAllVotes();
            const newVotes = allVotes.filter(v => v.id > this.lastCheckedId);

            if (newVotes.length > 0) {
                console.log(`Found ${newVotes.length} new votes at ${new Date().toLocaleTimeString()}`);

                // Historical baseline = all votes BEFORE these new ones
                const historicalVotes = allVotes.filter(v => v.id <= this.lastCheckedId);

                // Need at least 5 historical votes to compute a meaningful baseline
                if (historicalVotes.length >= 5) {
                    const voteCounts = historicalVotes.map(v => v.vote_count);
                    const mean = calculateMean(voteCounts);
                    const stdDev = calculateStandardDeviation(voteCounts, mean);

                    console.log(`  Baseline: mean=${mean.toFixed(2)}, stdDev=${stdDev.toFixed(2)} (from ${historicalVotes.length} votes)`);

                    for (const vote of newVotes) {
                        const zScore = calculateZScore(vote.vote_count, mean, stdDev);
                        console.log(`  Vote #${vote.id} (${vote.user_id}) count=${vote.vote_count} → Z-Score: ${zScore.toFixed(2)}`);

                        if (Math.abs(zScore) > this.threshold) {
                            console.warn(`[ANOMALY] Detected anomaly in vote ID: ${vote.id}, Z-Score: ${zScore.toFixed(2)}`);
                            const anomalyData = {
                                ...vote,
                                zScore,
                                detectedAt: new Date().toISOString()
                            };
                            this.emit('anomaly', anomalyData);
                            streamService.broadcast('anomaly', anomalyData);
                        }
                        this.lastCheckedId = vote.id;
                    }
                } else {
                    // Not enough history yet — just update lastCheckedId silently
                    console.log(`  Not enough historical data yet (${historicalVotes.length} votes), skipping Z-Score check.`);
                    for (const vote of newVotes) {
                        this.lastCheckedId = vote.id;
                    }
                }
            }
        } catch (error) {
            console.error('Error in checkForNewVotes:', error);
        } finally {
            this.isProcessing = false;
        }
    }
}

module.exports = new FraudDetectionService();
