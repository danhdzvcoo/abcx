const playerManager = require('../player');
const { Realms } = require('../models/Realms');
const logger = require('../utils/logger');
const timeUtils = require('../utils/time');

class CultivationService {
    constructor() {
        this.activeCultivations = new Map(); // Store active cultivation sessions
        this.initializeService();
    }

    initializeService() {
        // Check for completed cultivations every 30 seconds
        setInterval(() => {
            this.checkCompletedCultivations();
        }, 30000);

        logger.info('🧘‍♂️ Cultivation Service initialized');
    }

    async startCultivation(userId) {
        try {
            const player = playerManager.getPlayer(userId);

            // Validation checks
            if (player.banned) {
                return { success: false, message: 'Tài khoản đã bị cấm!' };
            }

            if (player.isCultivating) {
                return { success: false, message: 'Bạn đang trong quá trình tu luyện!' };
            }

            // Check daily limit
            const today = new Date().toDateString();
            const lastDate = player.lastCultivationDate ? 
                new Date(player.lastCultivationDate).toDateString() : null;
            
            if (lastDate !== today) {
                player.cultivationCount = 0;
            }

            if (player.cultivationCount >= 5) {
                return { success: false, message: 'Bạn đã tu luyện đủ 5 lần hôm nay!' };
            }

            // Check energy requirement
            if (player.spirit < 50) {
                return { success: false, message: 'Không đủ thể lực để tu luyện! (Cần ít nhất 50 Spirit)' };
            }

            // Start cultivation
            const now = new Date();
            const endTime = new Date(now.getTime() + 30 * 60 * 1000); // 30 minutes

            player.isCultivating = true;
            player.cultivationStartTime = now.toISOString();
            player.cultivationEndTime = endTime.toISOString();
            player.lastCultivationDate = now.toISOString();

            playerManager.updatePlayer(userId, player);

            // Store in active cultivations for tracking
            this.activeCultivations.set(userId, {
                startTime: now,
                endTime: endTime,
                expPerSecond: this.calculateExpPerSecond(player),
                bonusMultiplier: this.calculateBonusMultiplier(player)
            });

            logger.info(`Player ${userId} started cultivation`);

            return {
                success: true,
                message: 'Bắt đầu tu luyện thành công!',
                duration: '30 phút',
                expPerSecond: 1,
                totalExpEstimate: 1800
            };

        } catch (error) {
            logger.error('Error starting cultivation:', error);
            return { success: false, message: 'Lỗi hệ thống khi bắt đầu tu luyện!' };
        }
    }

    async stopCultivation(userId) {
        try {
            const player = playerManager.getPlayer(userId);

            if (!player.isCultivating) {
                return { success: false, message: 'Bạn không đang tu luyện!' };
            }

            const result = await this.completeCultivation(userId, true);
            return result;

        } catch (error) {
            logger.error('Error stopping cultivation:', error);
            return { success: false, message: 'Lỗi hệ thống khi dừng tu luyện!' };
        }
    }

    async completeCultivation(userId, manualStop = false) {
        try {
            const player = playerManager.getPlayer(userId);
            const cultivation = this.activeCultivations.get(userId);

            if (!cultivation) {
                return { success: false, message: 'Không tìm thấy phiên tu luyện!' };
            }

            const now = new Date();
            const startTime = new Date(player.cultivationStartTime);
            const actualDuration = Math.min(now - startTime, 30 * 60 * 1000); // Max 30 minutes
            const secondsCultivated = Math.floor(actualDuration / 1000);

            // Calculate EXP gained
            const baseExpGained = secondsCultivated * cultivation.expPerSecond;
            const bonusExpGained = Math.floor(baseExpGained * cultivation.bonusMultiplier);
            const totalExpGained = baseExpGained + bonusExpGained;

            // Update player
            playerManager.addExp(userId, totalExpGained);
            
            if (!manualStop) {
                player.cultivationCount++;
            }

            player.isCultivating = false;
            player.cultivationStartTime = null;
            player.cultivationEndTime = null;

            // Spirit cost and recovery
            const spiritCost = Math.floor(secondsCultivated / 60); // 1 spirit per minute
            player.spirit = Math.max(0, player.spirit - spiritCost);
            
            // Health recovery during cultivation
            const healthRecovery = Math.floor(secondsCultivated / 30); // 1 HP per 30 seconds
            player.health = Math.min(player.maxHealth, player.health + healthRecovery);

            playerManager.updatePlayer(userId, player);

            // Remove from active cultivations
            this.activeCultivations.delete(userId);

            const timeSpent = timeUtils.formatDuration(actualDuration);

            logger.info(`Player ${userId} completed cultivation: ${totalExpGained} EXP in ${timeSpent}`);

            return {
                success: true,
                message: manualStop ? 'Tu luyện đã được dừng!' : 'Tu luyện hoàn thành!',
                expGained: totalExpGained,
                bonusExp: bonusExpGained,
                timeSpent: timeSpent,
                actualDuration: secondsCultivated,
                healthRecovered: healthRecovery,
                spiritUsed: spiritCost
            };

        } catch (error) {
            logger.error('Error completing cultivation:', error);
            return { success: false, message: 'Lỗi hệ thống khi hoàn thành tu luyện!' };
        }
    }

    checkCompletedCultivations() {
        const now = new Date();
        const completedUsers = [];

        for (const [userId, cultivation] of this.activeCultivations.entries()) {
            if (now >= cultivation.endTime) {
                completedUsers.push(userId);
            }
        }

        // Complete cultivations that have finished
        completedUsers.forEach(async (userId) => {
            await this.completeCultivation(userId, false);
        });
    }

    calculateExpPerSecond(player) {
        let baseExp = 1;
        
        // Realm bonus
        if (player.realmIndex >= 5) baseExp += 0.2; // Kim Đan+
        if (player.realmIndex >= 10) baseExp += 0.3; // Đại Thừa+
        if (player.realmIndex >= 15) baseExp += 0.5; // Thái Ất Chân Tiên+

        // Equipment bonus
        if (player.equipment.weapon) baseExp += 0.1;
        if (player.equipment.armor) baseExp += 0.1;

        // Spirit bonus
        const spiritRatio = player.spirit / player.maxSpirit;
        if (spiritRatio >= 0.8) baseExp += 0.2; // High spirit bonus

        return Math.floor(baseExp);
    }

    calculateBonusMultiplier(player) {
        let multiplier = 0;

        // Perfect conditions bonus
        if (player.spirit === player.maxSpirit && player.health === player.maxHealth) {
            multiplier += 0.15;
        }

        // Daily cultivation bonus (first cultivation of the day gets bonus)
        if (player.cultivationCount === 0) {
            multiplier += 0.1;
        }

        // Realm mastery bonus
        const currentRealm = Realms[player.realmIndex];
        const nextRealm = Realms[player.realmIndex + 1];
        
        if (nextRealm) {
            const progress = (player.exp - currentRealm.baseExp) / (nextRealm.baseExp - currentRealm.baseExp);
            if (progress >= 0.9) multiplier += 0.05; // Close to breakthrough
        }

        // Equipment set bonuses
        if (player.equipment.weapon && player.equipment.armor) {
            multiplier += 0.05; // Complete equipment set
        }

        return multiplier;
    }

    getCultivationStatus(userId) {
        const player = playerManager.getPlayer(userId);
        const cultivation = this.activeCultivations.get(userId);

        if (!player.isCultivating || !cultivation) {
            return { isCultivating: false };
        }

        const now = new Date();
        const startTime = cultivation.startTime;
        const endTime = cultivation.endTime;
        const elapsed = now - startTime;
        const remaining = Math.max(0, endTime - now);
        const progress = Math.min(100, (elapsed / (30 * 60 * 1000)) * 100);

        const expGained = Math.floor(elapsed / 1000) * cultivation.expPerSecond;

        return {
            isCultivating: true,
            progress: progress,
            timeRemaining: remaining,
            timeElapsed: elapsed,
            expGained: expGained,
            expPerSecond: cultivation.expPerSecond,
            bonusMultiplier: cultivation.bonusMultiplier,
            estimatedTotalExp: Math.floor(1800 * (1 + cultivation.bonusMultiplier))
        };
    }

    // Get cultivation statistics for a player
    getCultivationStats(userId) {
        const player = playerManager.getPlayer(userId);
        
        return {
            cultivationCount: player.cultivationCount,
            maxDailyCultivations: 5,
            lastCultivationDate: player.lastCultivationDate,
            totalExpFromCultivation: this.estimateTotalCultivationExp(player),
            averageExpPerSession: this.estimateAverageExpPerSession(player),
            cultivationEfficiency: this.calculateCultivationEfficiency(player)
        };
    }

    estimateTotalCultivationExp(player) {
        // Rough estimation based on level and realm
        const baseExpPerDay = 1800 * 5; // 5 sessions per day
        const daysPlayed = this.getDaysPlayed(player);
        return Math.floor(baseExpPerDay * daysPlayed * 0.7); // 70% estimate
    }

    estimateAverageExpPerSession(player) {
        const baseExp = 1800;
        const bonusMultiplier = this.calculateBonusMultiplier(player);
        return Math.floor(baseExp * (1 + bonusMultiplier));
    }

    calculateCultivationEfficiency(player) {
        // Based on realm, equipment, and other factors
        let efficiency = 1.0;
        
        efficiency += player.realmIndex * 0.02; // 2% per realm
        if (player.equipment.weapon) efficiency += 0.1;
        if (player.equipment.armor) efficiency += 0.1;
        if (player.spirit / player.maxSpirit >= 0.8) efficiency += 0.15;
        
        return Math.min(efficiency, 2.0); // Cap at 200%
    }

    getDaysPlayed(player) {
        const now = new Date();
        const created = new Date(player.createdAt);
        return Math.floor((now - created) / (1000 * 60 * 60 * 24));
    }

    // Admin functions
    async forceCultivationComplete(userId) {
        return await this.completeCultivation(userId, false);
    }

    resetDailyCultivationCount(userId) {
        const player = playerManager.getPlayer(userId);
        player.cultivationCount = 0;
        playerManager.updatePlayer(userId, player);
        return true;
    }

    // Cleanup expired cultivations
    cleanupExpiredCultivations() {
        const now = new Date();
        let cleanedCount = 0;

        for (const [userId, cultivation] of this.activeCultivations.entries()) {
            if (now > new Date(cultivation.endTime.getTime() + 5 * 60 * 1000)) { // 5 minutes grace period
                this.activeCultivations.delete(userId);
                
                // Reset player cultivation status
                const player = playerManager.getPlayer(userId);
                if (player.isCultivating) {
                    player.isCultivating = false;
                    player.cultivationStartTime = null;
                    player.cultivationEndTime = null;
                    playerManager.updatePlayer(userId, player);
                }
                
                cleanedCount++;
            }
        }

        if (cleanedCount > 0) {
            logger.info(`Cleaned up ${cleanedCount} expired cultivation sessions`);
        }

        return cleanedCount;
    }
}

// Export singleton instance
module.exports = new CultivationService();
