const fraudDetectionService = require('../services/FraudDetectionService');
const streamService = require('../services/StreamService');
const voteRepository = require('../repositories/VoteRepository');

class FraudDetectionController {
    /**
     * Handles Server-Sent Events (SSE) for real-time vote updates.
     * @param {Object} req 
     * @param {Object} res 
     */
    streamVotes(req, res) {
        // Set headers for SSE
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('Access-Control-Allow-Origin', '*'); // Allow cross-origin for testing

        // Initial response headers
        res.flushHeaders();

        // Add client to StreamService
        streamService.addClient(res);

        // Keep connection alive with heartbeat
        const heartbeat = setInterval(() => {
            res.write(': heartbeat\n\n');
        }, 15000);

        // Handle client disconnect
        req.on('close', () => {
            console.log('SSE client connection closed');
            clearInterval(heartbeat);
            streamService.removeClient(res);
            res.end();
        });
    }

    /**
     * Endpoint to handle a new vote. 
     * Integrates with Rate Limiting (applied as middleware) and broadcasts to SSE clients.
     */
    async handleVote(req, res) {
        try {
            const { vote_count = 1, user_id } = req.body;
            
            if (!user_id) {
                return res.status(400).json({ status: 'error', message: 'user_id is required' });
            }

            const votes = await voteRepository.getAllVotes();
            const newId = votes.length > 0 ? votes[votes.length - 1].id + 1 : 1;

            const newVote = {
                id: newId,
                timestamp: new Date().toLocaleTimeString('en-GB'),
                user_id: user_id,
                vote_count: parseInt(vote_count),
                actual_label: 'normal'
            };

            // Save to Redis
            await voteRepository.addVote(newVote);

            // Broadcast to all SSE clients for real-time graphs
            streamService.broadcast('vote_update', newVote);

            res.status(201).json({ 
                status: 'success', 
                message: 'Vote recorded and streamed', 
                data: newVote 
            });
        } catch (error) {
            console.error('Error handling vote:', error);
            res.status(500).json({ status: 'error', message: 'Internal Server Error' });
        }
    }
}

module.exports = new FraudDetectionController();
