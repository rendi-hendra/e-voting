const http = require('http');

const listenToVotesStream = () => {
    console.log('--- [Client] Connecting to SSE Vote Stream: http://localhost:3000/api/v1/votes/stream ---');
    const req = http.request('http://localhost:3000/api/v1/votes/stream', {
        headers: { 'Accept': 'text/event-stream' }
    }, (res) => {
        res.on('data', (chunk) => {
            const lines = chunk.toString().split('\n');
            lines.forEach(line => {
                if (line.startsWith('data: ')) {
                    const data = JSON.parse(line.replace('data: ', ''));
                    console.log('--- [Stream Event] New Vote Received:', data, '---');
                }
            });
        });
    });

    req.on('error', (err) => console.error('SSE connection error:', err.message));
    req.end();
};

const sendVote = (id) => {
    return new Promise((resolve) => {
        const data = JSON.stringify({ user_id: 'voter_x', vote_count: 1 });
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/v1/votes',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (d) => body += d);
            res.on('end', () => {
                console.log(`[Request #${id}] Status: ${res.statusCode} | Body: ${body}`);
                resolve();
            });
        });

        req.on('error', (error) => {
            console.error(`[Request #${id}] Error:`, error.message);
            resolve();
        });
        req.write(data);
        req.end();
    });
};

const runSpamSimulation = async () => {
    console.log('\n--- [Simulation] Starting Spam Attack (10 requests in 500ms) ---\n');
    const requests = [];
    for (let i = 1; i <= 10; i++) {
        requests.push(sendVote(i));
    }
    await Promise.all(requests);
    console.log('\n--- [Simulation] Spam Attack Finished ---\n');
};

// Start the process
listenToVotesStream();

// Wait for SSE to stabilize then run attack
setTimeout(() => {
    runSpamSimulation();
}, 2000);
