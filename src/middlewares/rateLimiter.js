const voteRepository = require('../repositories/VoteRepository');

const rateLimiter = async (req, res, next) => {
    try {
        await voteRepository.connect();
        const client = voteRepository.client;

        // Use IP or a specific userId from body/headers as the key
        const identifier = req.ip || req.body.user_id || 'anonymous';
        const key = `rate_limit:${identifier}`;

        const requestCount = await client.incr(key);

        if (requestCount === 1) {
            // First request in the current window, set expiry to 1 second
            await client.expire(key, 1);
        }

        const THRESHOLD = 5; // Max 5 requests per second
        if (requestCount > THRESHOLD) {
            console.warn(`[FRAUD BLOCKED] Rate limit exceeded for identifier: ${identifier}`);
            return res.status(429).json({
                status: 'error',
                message: 'Fraud Detected: Terlalu banyak request (Spamming)',
                data: {
                    identifier,
                    requestCount,
                    threshold: THRESHOLD
                }
            });
        }

        next();
    } catch (error) {
        console.error('Rate Limiter Error:', error);
        next(); // Fallback to allow request if Redis fails (production might want to fail closed)
    }
};

module.exports = rateLimiter;
