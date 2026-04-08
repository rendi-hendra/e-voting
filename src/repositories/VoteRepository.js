const { createClient } = require('redis');

/**
 * In-memory mock for systems without a running Redis server.
 */
class RedisMock {
    constructor() {
        this.store = new Map();
        this.lists = new Map();
        console.warn('⚠️  Redis server not found. Using In-Memory Mock Redis.');
    }
    async connect() { return Promise.resolve(); }
    on(event, cb) {}
    async lRange(key, start, end) {
        const list = this.lists.get(key) || [];
        return Promise.resolve(end === -1 ? [...list] : list.slice(start, end + 1));
    }
    async rPush(key, value) {
        if (!this.lists.has(key)) this.lists.set(key, []);
        this.lists.get(key).push(value);
        return Promise.resolve(this.lists.get(key).length);
    }
    async incr(key) {
        const val = (this.store.get(key) || 0) + 1;
        this.store.set(key, val);
        return Promise.resolve(val);
    }
    async expire(key, seconds) {
        setTimeout(() => this.store.delete(key), seconds * 1000);
        return Promise.resolve(1);
    }
    async del(key) {
        this.store.delete(key);
        this.lists.delete(key);
        return Promise.resolve(1);
    }
}

class VoteRepository {
    constructor() {
        this.listKey = 'votes_list';
        this.client = null;
        this.isConnected = false;
    }

    /**
     * Connects to Redis or falls back to mock.
     * Tries to connect with a 2-second timeout.
     */
    async connect() {
        if (this.isConnected) return;

        try {
            const realClient = createClient({ url: 'redis://localhost:6379' });
            
            // Try connecting with a 2 second timeout
            await Promise.race([
                realClient.connect(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
            ]);

            this.client = realClient;
            this.isConnected = true;
            console.log('✅ Connected to Redis server');
        } catch (err) {
            // Fallback to in-memory mock
            const mock = new RedisMock();
            await mock.connect();
            this.client = mock;
            this.isConnected = true;
        }
    }

    async getAllVotes() {
        await this.connect();
        const rawVotes = await this.client.lRange(this.listKey, 0, -1);
        return rawVotes.map(v => JSON.parse(v));
    }

    async addVote(voteData) {
        await this.connect();
        await this.client.rPush(this.listKey, JSON.stringify(voteData));
        return voteData;
    }

    async clearAll() {
        await this.connect();
        await this.client.del(this.listKey);
    }
}

module.exports = new VoteRepository();
