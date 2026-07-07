import { createClient } from "redis";

class RedisService {
    constructor() {
        this.client = null;
    }

    async initialize() {
        if (this.client) return;

        try {
            this.client = createClient({
                url: process.env.REDIS_URI,
            })

            this.client.on("error", (error) => console.error("Redis Client Error", error));

            await this.client.connect();
            console.log("Redis Connected!");

        } catch (error) {
            console.error("Failed to initialize redis", error);
        }
    }

    async disconnect() {
        if (this.client) {
            await this.client.quit();
            this.client = null;
            console.log("Redis disconnected!");
        }
    }

    async _safe(action, fallback = null) {
        if (!this.client) {
            await this.initialize();
            if (!this.client) return fallback;
        }

        try {
            return await action();
        } catch (error) {
            console.error("Redis error", error);
            return fallback;
        }
    }

    async addUserSession(userId, socketId) {
        await this._safe(async () => {
            const key = `user:${userId}:sessions`;
            await this.client.sAdd(key, socketId);
            await this.client.expire(key, 600); // 10 minutes
        })
    }

    async getUserSessionsCount(userId) {
        return await this._safe(async () => {
            return this.client.sCard(`user:${userId}:sessions`);
        }, 0)
    }

    async removeUserSession(userId, socketId) {
        await this._safe(async () => {
            const key = `user:${userId}:sessions`;
            await this.client.sRem(key, socketId);

            // UNNECESSARY: Redis automatically removes the key when the set is empty, but we can check and delete it explicitly if needed.
            const remaining = await this.getUserSessionsCount(userId);
            if (remaining == 0) {
                await this.client.del(key);
            }
        })
    }

    async removeAllUserSessions(userId) {
        await this._safe(async () => {
            await this.client.del(`user:${userId}:sessions`); // or await client.unlink(`user:${userId}:sessions`);
        })
    }

    async isUserOnline(userId) {
        const count = await this.getUserSessionsCount(userId);
        return count > 0;
    }

    async getUserSessions(userId) {
        return await this._safe(async () => {
            return this.client.sMembers(`user:${userId}:sessions`);
        }, []);
    }

    async getUsersOnlineStatus(userIds) {
        return this._safe(async () => {
            const pipeline = this.client.multi();

            for (const id of userIds) {
                pipeline.sCard(`user:${id}:sessions`);
            }

            const results = await pipeline.exec();
            // alice   -> 5 sessions
            // bob     -> 0 sessions
            // charlie -> 2 sessions

            // return userIds.reduce((map, id, index) => {
            //     map[id] = results[index] > 0; //eg map["alice"] = 5 > 0;  --> true
            //     return map;
            // }, {});

            const onlineUsers = new Set();

            for (const [index, id] of userIds.entries()) {
                if (results[index] > 0) {
                    onlineUsers.add(id);
                }
            }

            return onlineUsers;

            // const onlineMap = new Map();

            // for (const [index, id] of userIds.entries()) {
            //     onlineMap.set(id, results[index] > 0);
            // }

            // const onlineMap = {};

            // for (let i = 0; i < userIds.length; i++) {
            //     onlineMap[userIds[i]] = results[i] > 0;
            // }

            //return onlineMap;
        }, new Set());
    }
}

export default new RedisService();