const { createClient } = require('redis');

/**
 * A simple in-memory mock of the Redis client for systems that don't have Redis installed.
 * Supports basic operations used in this project: connect, lRange, rPush, incr, expire, del.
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
        return Promise.resolve(list.slice(start, end === -1 ? undefined : end + 1));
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
        this.isMock = false;
        try {
            this.client = createClient({ url: 'redis://localhost:6379' });
            this.client.on('error', (err) => {
                if (!this.isMock) {
                    console.error('Redis connection failed, switching to Mock.');
                    this.client = new RedisMock();
                    this.isMock = true;
                    this.isConnected = true;
                }
            });
        } catch (e) {
            this.client = new RedisMock();
            this.isMock = true;
        }
        
        this.listKey = 'votes_list';
        this.isConnected = false;
    }

    async connect() {
        if (this.isConnected) return;
        try {
            await this.client.connect();
            this.isConnected = true;
            console.log('Connected to Redis (Real or Mock)');
        } catch (err) {
            console.error('Initial Redis connect failed, using Mock.');
            this.client = new RedisMock();
            this.isMock = true;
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
        const jsonVote = JSON.stringify(voteData);
        await this.client.rPush(this.listKey, jsonVote);
        return voteData;
    }

    async clearAll() {
        await this.connect();
        await this.client.del(this.listKey);
    }
}

module.exports = new VoteRepository();
