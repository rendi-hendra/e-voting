const EventEmitter = require('events');
const voteRepository = require('../repositories/VoteRepository');
const { calculateMean, calculateStandardDeviation, calculateZScore } = require('../utils/math');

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
                
                // Calculate historical baseline (all votes including new ones for current context)
                const voteCounts = allVotes.map(v => v.vote_count);
                const mean = calculateMean(voteCounts);
                const stdDev = calculateStandardDeviation(voteCounts, mean);

                for (const vote of newVotes) {
                    const zScore = calculateZScore(vote.vote_count, mean, stdDev);
                    
                    if (Math.abs(zScore) > this.threshold) {
                        console.warn(`[ANOMALY] Detected anomaly in vote ID: ${vote.id}, Z-Score: ${zScore.toFixed(2)}`);
                        this.emit('anomaly', {
                            ...vote,
                            zScore,
                            detectedAt: new Date().toISOString()
                        });
                    }
                    this.lastCheckedId = vote.id;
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
