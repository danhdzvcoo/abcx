const fs = require('fs');
const path = require('path');
const logger = require('./utils/logger');

class PlayerManager {
    constructor() {
        this.dataPath = path.join(__dirname, 'data');
        this.playersFile = path.join(this.dataPath, 'players.json');
        this.ensureDataDirectory();
        this.players = this.loadPlayers();
    }

    // Ensure data directory exists
    ensureDataDirectory() {
        if (!fs.existsSync(this.dataPath)) {
            fs.mkdirSync(this.dataPath, { recursive: true });
            logger.info('📁 Created data directory');
        }
    }

    // Load players from file
    loadPlayers() {
        try {
            if (fs.existsSync(this.playersFile)) {
                const data = fs.readFileSync(this.playersFile, 'utf8');
                return JSON.parse(data);
            }
            return {};
        } catch (error) {
            logger.error('❌ Error loading players:', error);
            return {};
        }
    }

    // Save players to file
    savePlayers() {
        try {
            fs.writeFileSync(this.playersFile, JSON.stringify(this.players, null, 2));
        } catch (error) {
            logger.error('❌ Error saving players:', error);
        }
    }

    // Get player data
    getPlayer(userId) {
        if (!this.players[userId]) {
            this.players[userId] = this.createNewPlayer(userId);
            this.savePlayers();
        }
        return this.players[userId];
    }

    // Create new player with default values
    createNewPlayer(userId) {
        const now = new Date();
        return {
            id: userId,
            name: '',
            exp: 0,
            realmIndex: 0, // Index in realms array
            level: 1,
            power: 100,
            spirit: 100,
            maxSpirit: 100,
            health: 100,
            maxHealth: 100,
            coins: 1000,
            stones: 0, // Spiritual stones
            
            // Cultivation related
            cultivationCount: 0,
            lastCultivationDate: null,
            isCultivating: false,
            cultivationStartTime: null,
            cultivationEndTime: null,
            
            // Combat stats
            attack: 50,
            defense: 50,
            speed: 50,
            critChance: 5,
            critDamage: 150,
            
            // Inventory
            inventory: {
                pills: {},
                weapons: {},
                armor: {},
                materials: {},
                special: {}
            },
            
            // Equipment
            equipment: {
                weapon: null,
                armor: null,
                accessory: null
            },
            
            // PvP stats
            wins: 0,
            losses: 0,
            pvpRank: 0,
            lastPvpTime: null,
            
            // Mission progress
            dailyMissions: {},
            weeklyMissions: {},
            completedMissions: [],
            
            // Boss battles
            bossKills: {},
            lastBossTime: null,
            
            // Timestamps
            createdAt: now.toISOString(),
            lastActive: now.toISOString(),
            lastDaily: null,
            lastWeekly: null,
            
            // Achievements
            achievements: [],
            
            // Settings
            settings: {
                notifications: true,
                autoSell: false,
                language: 'vi'
            }
        };
    }

    // Update player data
    updatePlayer(userId, updates) {
        const player = this.getPlayer(userId);
        Object.assign(player, updates);
        player.lastActive = new Date().toISOString();
        this.savePlayers();
        return player;
    }

    // Add experience to player
    addExp(userId, amount) {
        const player = this.getPlayer(userId);
        player.exp += amount;
        
        // Check for realm breakthrough
        const Realms = require('./models/Realms');
        while (player.realmIndex < Realms.length - 1 && 
               player.exp >= Realms[player.realmIndex].baseExp) {
            player.realmIndex++;
            player.level = 1;
            player.power += 200;
            player.maxHealth += 50;
            player.maxSpirit += 30;
            player.health = player.maxHealth;
            player.spirit = player.maxSpirit;
            player.attack += 25;
            player.defense += 20;
            player.speed += 15;
            
            logger.info(`🎉 Player ${userId} broke through to ${Realms[player.realmIndex].name}!`);
        }
        
        this.savePlayers();
        return player;
    }

    // Add coins to player
    addCoins(userId, amount) {
        const player = this.getPlayer(userId);
        player.coins += amount;
        this.savePlayers();
        return player;
    }

    // Add item to inventory
    addItem(userId, itemType, itemId, quantity = 1) {
        const player = this.getPlayer(userId);
        
        if (!player.inventory[itemType]) {
            player.inventory[itemType] = {};
        }
        
        if (!player.inventory[itemType][itemId]) {
            player.inventory[itemType][itemId] = 0;
        }
        
        player.inventory[itemType][itemId] += quantity;
        this.savePlayers();
        return player;
    }

    // Remove item from inventory
    removeItem(userId, itemType, itemId, quantity = 1) {
        const player = this.getPlayer(userId);
        
        if (player.inventory[itemType] && player.inventory[itemType][itemId]) {
            player.inventory[itemType][itemId] -= quantity;
            
            if (player.inventory[itemType][itemId] <= 0) {
                delete player.inventory[itemType][itemId];
            }
        }
        
        this.savePlayers();
        return player;
    }

    // Get all players (for leaderboards)
    getAllPlayers() {
        return this.players;
    }

    // Get top players by criteria
    getTopPlayers(criteria = 'exp', limit = 10) {
        const players = Object.values(this.players);
        
        return players
            .sort((a, b) => {
                if (criteria === 'realm') {
                    if (a.realmIndex !== b.realmIndex) {
                        return b.realmIndex - a.realmIndex;
                    }
                    return b.exp - a.exp;
                } else if (criteria === 'pvp') {
                    const aRatio = a.wins / (a.wins + a.losses) || 0;
                    const bRatio = b.wins / (b.wins + b.losses) || 0;
                    if (Math.abs(aRatio - bRatio) < 0.01) {
                        return b.wins - a.wins;
                    }
                    return bRatio - aRatio;
                } else {
                    return b[criteria] - a[criteria];
                }
            })
            .slice(0, limit);
    }

    // Clean up expired cultivation sessions
    cleanupExpiredCultivation() {
        const now = new Date();
        let cleaned = 0;
        
        for (const userId in this.players) {
            const player = this.players[userId];
            
            if (player.isCultivating && player.cultivationEndTime) {
                const endTime = new Date(player.cultivationEndTime);
                
                if (now > endTime) {
                    player.isCultivating = false;
                    player.cultivationStartTime = null;
                    player.cultivationEndTime = null;
                    cleaned++;
                }
            }
        }
        
        if (cleaned > 0) {
            this.savePlayers();
            logger.info(`🧹 Cleaned up ${cleaned} expired cultivation sessions`);
        }
        
        return cleaned;
    }

    // Reset daily cultivation count
    resetDailyCultivation() {
        const today = new Date().toDateString();
        let reset = 0;
        
        for (const userId in this.players) {
            const player = this.players[userId];
            const lastDate = player.lastCultivationDate ? 
                new Date(player.lastCultivationDate).toDateString() : null;
            
            if (lastDate !== today) {
                player.cultivationCount = 0;
                reset++;
            }
        }
        
        if (reset > 0) {
            this.savePlayers();
            logger.info(`🔄 Reset cultivation count for ${reset} players`);
        }
        
        return reset;
    }

    // Get player statistics
    getStatistics() {
        const players = Object.values(this.players);
        const now = new Date();
        const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        return {
            totalPlayers: players.length,
            activePlayers: players.filter(p => new Date(p.lastActive) > dayAgo).length,
            weeklyActive: players.filter(p => new Date(p.lastActive) > weekAgo).length,
            cultivatingPlayers: players.filter(p => p.isCultivating).length,
            newPlayersToday: players.filter(p => new Date(p.createdAt) > dayAgo).length,
            averageRealm: players.reduce((sum, p) => sum + p.realmIndex, 0) / players.length || 0,
            totalExp: players.reduce((sum, p) => sum + p.exp, 0),
            totalCoins: players.reduce((sum, p) => sum + p.coins, 0)
        };
    }
}

// Create and export singleton instance
const playerManager = new PlayerManager();

// Auto-save every 5 minutes
setInterval(() => {
    playerManager.savePlayers();
}, 5 * 60 * 1000);

// Cleanup expired cultivation every minute
setInterval(() => {
    playerManager.cleanupExpiredCultivation();
}, 60 * 1000);

// Reset daily cultivation at midnight
setInterval(() => {
    playerManager.resetDailyCultivation();
}, 60 * 60 * 1000); // Check every hour

module.exports = playerManager;
