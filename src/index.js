const express = require('express');
const cors = require('cors');
const path = require('path');
const fraudDetectionController = require('./controllers/FraudDetectionController');
const rateLimiter = require('./middlewares/rateLimiter');
const fraudDetectionService = require('./services/FraudDetectionService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));


// Routes

/**
 * @route GET /api/v1/votes/stream
 * @desc Server-Sent Events (SSE) endpoint for real-time vote updates (for frontend graphs)
 */
app.get('/api/v1/votes/stream', (req, res) => {
    fraudDetectionController.streamVotes(req, res);
});

/**
 * @route POST /api/v1/votes
 * @desc Endpoint to record a new vote. Includes anti-spam rate limiting.
 */
app.post('/api/v1/votes', (req, res) => {
    fraudDetectionController.handleVote(req, res);
});

/**
 * @route GET /
 * @desc System Status and API Overview
 */
app.get('/', (req, res) => {
    res.json({
        status: 'online',
        system: 'E-Voting Real-time Monitoring',
        endpoints: {
            vote_stream: '/api/v1/votes/stream (SSE)',
            submit_vote: '/api/v1/votes (POST) [Rate Limited]'
        }
    });
});

// Start server and initialize services
app.listen(PORT, async () => {
    console.log(`========================================`);
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`========================================`);
    
    // Initialize services
    try {
        await fraudDetectionService.init();
    } catch (err) {
        console.error('Failed to initialize FraudDetectionService:', err.message);
    }
});
