class StreamService {
    constructor() {
        /** @type {Set<import('express').Response>} */
        this.clients = new Set();
    }

    /**
     * Adds a new client connection to the stream.
     * @param {import('express').Response} res 
     */
    addClient(res) {
        this.clients.add(res);
        console.log(`New SSE client added. Total clients: ${this.clients.size}`);
    }

    /**
     * Removes a client connection from the stream.
     * @param {import('express').Response} res 
     */
    removeClient(res) {
        this.clients.delete(res);
        console.log(`SSE client removed. Total clients: ${this.clients.size}`);
    }

    /**
     * Broadcasts data to all connected SSE clients.
     * @param {string} event 
     * @param {Object} data 
     */
    broadcast(event, data) {
        const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        this.clients.forEach(client => {
            client.write(payload);
        });
    }
}

module.exports = new StreamService();
