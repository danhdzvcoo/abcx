const playerManager = require('../player');
const { Realms, RealmBenefits } = require('../models/Realms');
const logger = require('../utils/logger');
const randomUtils = require('../utils/random');

class BreakthroughService {
    constructor() {
        this.breakthroughHistory = new Map(); // Store breakthrough attempts history
    }

    async attemptBreakthrough(userId, usePill = false) {
        try {
            const player = playerManager.getPlayer(userId);

            // Validation checks
            const validation = this.validateBreakthrough(player);
            if (!validation.canBreakthrough) {
                return { success: false, message: validation.reason };
            }

            const currentRealm = Realms[player.realmIndex];
            const nextRealm = Realms[player.realmIndex + 1];
            const requirements = this.getBreakthroughRequirements(player.realmIndex);

            // Calculate success chance
            let successChance = this.calculateBreakthroughChance(player, usePill);

            // Deduct costs
            player.coins -= requirements.coins;
            player.stones -= requirements.stones;
            player.spirit -= requirements.energy;

            // Use breakthrough pill if specified
            if (usePill && player.inventory.pills?.['breakthrough_pill'] > 0) {
                playerManager.removeItem(userId, 'pills', 'breakthrough_pill', 1);
                successChance += 15; // Pill adds 15% success chance
            }

            // Perform breakthrough attempt
            const isSuccess = randomUtils.percentage(successChance);
            
            // Store attempt in history
            this.recordBreakthroughAttempt(userId, {
                fromRealm: currentRealm.name,
                toRealm: nextRealm.name,
                successChance: successChance,
                success: isSuccess,
                timestamp: new Date().toISOString(),
                usedPill: usePill
            });

            if (isSuccess) {
                return await this.handleSuccessfulBreakthrough(userId, player, nextRealm, requirements);
            } else {
                return await this.handleFailedBreakthrough(userId, player, requirements);
            }

        } catch (error) {
            logger.error('Error in breakthrough attempt:', error);
            return { success: false, message: 'Lỗi hệ thống khi thực hiện đột phá!' };
        }
    }

    validateBreakthrough(player) {
        // Check if player is banned
        if (player.banned) {
            return { canBreakthrough: false, reason: 'Tài khoản đã bị cấm!' };
        }

        // Check if currently cultivating
        if (player.isCultivating) {
            return { canBreakthrough: false, reason: 'Không thể đột phá khi đang tu luyện!' };
        }

        // Check if already at max realm
        if (player.realmIndex >= Realms.length - 1) {
            return { canBreakthrough: false, reason: 'Bạn đã đạt cảnh giới tối cao!' };
        }

        // Check EXP requirement
        const nextRealm = Realms[player.realmIndex + 1];
        if (player.exp < nextRealm.baseExp) {
            const expNeeded = nextRealm.baseExp - player.exp;
            return { 
                canBreakthrough: false, 
                reason: `Chưa đủ EXP! Cần thêm ${expNeeded.toLocaleString()} EXP.` 
            };
        }

        // Check resources
        const requirements = this.getBreakthroughRequirements(player.realmIndex);
        
        if (player.coins < requirements.coins) {
            return { 
                canBreakthrough: false, 
                reason: `Không đủ coins! Cần ${requirements.coins.toLocaleString()} coins.` 
            };
        }

        if (player.stones < requirements.stones) {
            return { 
                canBreakthrough: false, 
                reason: `Không đủ Spiritual Stones! Cần ${requirements.stones} stones.` 
            };
        }

        if (player.spirit < requirements.energy) {
            return { 
                canBreakthrough: false, 
                reason: `Không đủ thể lực! Cần ${requirements.energy} spirit.` 
            };
        }

        return { canBreakthrough: true };
    }

    getBreakthroughRequirements(currentRealmIndex) {
        const baseCoins = Math.floor(Math.pow(1.8, currentRealmIndex + 1) * 1000);
        const baseStones = Math.floor(Math.pow(1.5, currentRealmIndex) * 2);
        const baseEnergy = Math.min(50 + currentRealmIndex * 10, 200);

        return {
            coins: baseCoins,
            stones: baseStones,
            energy: baseEnergy,
            // Benefits gained on success
            powerGain: Math.floor(Math.pow(1.6, currentRealmIndex + 1) * 200),
            healthGain: Math.floor(Math.pow(1.4, currentRealmIndex + 1) * 50),
            spiritGain: Math.floor(Math.pow(1.3, currentRealmIndex + 1) * 30),
            attackGain: Math.floor(Math.pow(1.5, currentRealmIndex + 1) * 25),
            defenseGain: Math.floor(Math.pow(1.4, currentRealmIndex + 1) * 20)
        };
    }

    calculateBreakthroughChance(player, usePill = false) {
        let baseChance = 60; // Base 60% success rate

        // Realm difficulty modifier
        const realmPenalty = Math.floor(player.realmIndex / 3) * 5; // -5% every 3 realms
        baseChance -= realmPenalty;

        // Equipment bonuses
        if (player.equipment.weapon) {
            const weaponBonus = this.getWeaponBreakthroughBonus(player.equipment.weapon);
            baseChance += weaponBonus;
        }

        if (player.equipment.armor) {
            const armorBonus = this.getArmorBreakthroughBonus(player.equipment.armor);
            baseChance += armorBonus;
        }

        // Spirit condition bonus
        const spiritRatio = player.spirit / player.maxSpirit;
        if (spiritRatio >= 1.0) baseChance += 10; // Full spirit
        else if (spiritRatio >= 0.8) baseChance += 5; // High spirit

        // Health condition bonus
        const healthRatio = player.health / player.maxHealth;
        if (healthRatio >= 1.0) baseChance += 5; // Full health

        // Daily cultivation bonus
        if (player.cultivationCount >= 3) baseChance += 5; // Cultivated 3+ times today

        // EXP overflow bonus
        const nextRealm = Realms[player.realmIndex + 1];
        const expOverflow = player.exp - nextRealm.baseExp;
        if (expOverflow > 0) {
            const overflowBonus = Math.min(Math.floor(expOverflow / 1000), 10); // Max 10% bonus
            baseChance += overflowBonus;
        }

        // Recent breakthrough failures increase chance
        const recentFailures = this.getRecentBreakthroughFailures(player.id);
        baseChance += recentFailures * 2; // +2% per recent failure

        // Pill bonus
        if (usePill) {
            baseChance += 15;
        }

        // Time of day bonus (optional feature)
        const hour = new Date().getHours();
        if (hour >= 6 && hour <= 8) baseChance += 3; // Morning bonus
        if (hour >= 20 && hour <= 22) baseChance += 3; // Evening bonus

        // Cap the chance
        return Math.max(10, Math.min(95, baseChance));
    }

    async handleSuccessfulBreakthrough(userId, player, nextRealm, requirements) {
        const oldRealm = Realms[player.realmIndex];
        
        // Update realm
        player.realmIndex++;
        player.level = 1; // Reset level in new realm

        // Apply stat bonuses
        player.power += requirements.powerGain;
        player.maxHealth += requirements.healthGain;
        player.maxSpirit += requirements.spiritGain;
        player.attack += requirements.attackGain;
        player.defense += requirements.defenseGain;

        // Full heal and restore spirit on breakthrough
        player.health = player.maxHealth;
        player.spirit = player.maxSpirit;

        // Increase crit chance slightly
        player.critChance = Math.min(player.critChance + 1, 50);

        // Special realm bonuses
        this.applyRealmSpecialBonuses(player);

        // Save changes
        playerManager.updatePlayer(userId, player);

        logger.info(`Player ${userId} successfully broke through to ${nextRealm.name}`);

        return {
            success: true,
            message: `Chúc mừng! Bạn đã đột phá thành công lên **${nextRealm.name}**!`,
            newRealm: nextRealm.name,
            oldRealm: oldRealm.name,
            powerGain: requirements.powerGain,
            healthGain: requirements.healthGain,
            spiritGain: requirements.spiritGain,
            attackGain: requirements.attackGain,
            defenseGain: requirements.defenseGain,
            updatedPlayer: player,
            rewards: this.generateBreakthroughRewards(player.realmIndex)
        };
    }

    async handleFailedBreakthrough(userId, player, requirements) {
        // Apply failure penalties
        const coinLoss = Math.floor(player.coins * 0.1);
        const expLoss = Math.floor(player.exp * 0.05);
        const healthLoss = Math.floor(player.health * 0.2);

        player.coins = Math.max(0, player.coins - coinLoss);
        player.exp = Math.max(0, player.exp - expLoss);
        player.health = Math.max(1, player.health - healthLoss);

        // Temporary debuff
        const debuffEndTime = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
        player.breakthroughDebuff = {
            endTime: debuffEndTime.toISOString(),
            powerReduction: 0.15, // 15% power reduction
            expReduction: 0.1 // 10% exp gain reduction
        };

        playerManager.updatePlayer(userId, player);

        logger.info(`Player ${userId} failed breakthrough attempt`);

        return {
            success: false,
            message: 'Đột phá thất bại! Bạn đã bị phản tổn.',
            coinLoss: coinLoss,
            expLoss: expLoss,
            healthLoss: healthLoss,
            debuffDuration: '2 giờ',
            penalties: `Mất ${coinLoss.toLocaleString()} coins, ${expLoss.toLocaleString()} EXP, ${healthLoss} HP`,
            updatedPlayer: player
        };
    }

    applyRealmSpecialBonuses(player) {
        const realmIndex = player.realmIndex;

        // Special bonuses at certain realms
        switch (realmIndex) {
            case 3: // Luyện Khí
                player.critChance += 2;
                break;
            case 6: // Kim Đan
                player.maxSpirit += 50;
                break;
            case 9: // Hợp Thể
                player.speed += 20;
                break;
            case 12: // Phi Thăng
                player.critDamage += 25;
                break;
            case 15: // Thái Ất Chân Tiên
                player.critChance += 5;
                player.critDamage += 50;
                break;
            case 18: // Tiên Đế
                player.maxHealth += 1000;
                player.maxSpirit += 500;
                break;
            case 21: // Thánh Vương
                player.attack += 500;
                player.defense += 400;
                break;
            case 24: // Tiên Tổ
                player.power *= 1.5; // 50% power multiplier
                break;
            case 27: // Thiên Đạo
                // Ultimate bonuses
                player.critChance = 50;
                player.critDamage += 200;
                player.power *= 2;
                break;
        }
    }

    generateBreakthroughRewards(newRealmIndex) {
        const rewards = [];

        // Coins reward
        const coinReward = Math.floor(Math.pow(1.5, newRealmIndex) * 500);
        rewards.push(`${coinReward.toLocaleString()} Coins`);

        // Items based on realm
        if (newRealmIndex >= 5 && newRealmIndex % 3 === 0) {
            rewards.push('1x Rare Equipment Box');
        }

        if (newRealmIndex >= 10 && newRealmIndex % 5 === 0) {
            rewards.push('1x Spiritual Stone Pack (x10)');
        }

        if (newRealmIndex >= 15) {
            rewards.push('1x Legendary Enhancement Stone');
        }

        if (newRealmIndex >= 20) {
            rewards.push('1x Mythic Breakthrough Pill');
        }

        if (newRealmIndex === 27) { // Thiên Đạo
            rewards.push('👑 Thiên Đạo Title');
            rewards.push('✨ Ultimate Power Aura');
            rewards.push('🌟 Cosmic Ability Unlock');
        }

        return rewards.join('\n');
    }

    getWeaponBreakthroughBonus(weaponId) {
        // Different weapons give different breakthrough bonuses
        const weaponBonuses = {
            'wooden_sword': 1,
            'iron_sword': 3,
            'steel_blade': 5,
            'mystic_spear': 8,
            'dragon_sword': 12,
            'celestial_blade': 15
        };
        return weaponBonuses[weaponId] || 0;
    }

    getArmorBreakthroughBonus(armorId) {
        // Different armors give different breakthrough bonuses
        const armorBonuses = {
            'cloth_robe': 1,
            'leather_armor': 2,
            'iron_plate': 4,
            'mystic_robes': 6,
            'dragon_scale': 10,
            'celestial_armor': 12
        };
        return armorBonuses[armorId] || 0;
    }

    recordBreakthroughAttempt(userId, attempt) {
        if (!this.breakthroughHistory.has(userId)) {
            this.breakthroughHistory.set(userId, []);
        }
        
        const history = this.breakthroughHistory.get(userId);
        history.push(attempt);
        
        // Keep only last 20 attempts
        if (history.length > 20) {
            history.shift();
        }
    }

    getRecentBreakthroughFailures(userId) {
        const history = this.breakthroughHistory.get(userId) || [];
        const recentAttempts = history.slice(-5); // Last 5 attempts
        return recentAttempts.filter(attempt => !attempt.success).length;
    }

    getBreakthroughHistory(userId) {
        return this.breakthroughHistory.get(userId) || [];
    }

    getBreakthroughStatistics(userId) {
        const history = this.getBreakthroughHistory(userId);
        
        if (history.length === 0) {
            return {
                totalAttempts: 0,
                successRate: 0,
                averageSuccessChance: 0,
                pillsUsed: 0
            };
        }

        const successful = history.filter(h => h.success).length;
        const successRate = (successful / history.length) * 100;
        const averageSuccessChance = history.reduce((sum, h) => sum + h.successChance, 0) / history.length;
        const pillsUsed = history.filter(h => h.usedPill).length;

        return {
            totalAttempts: history.length,
            successfulAttempts: successful,
            failedAttempts: history.length - successful,
            successRate: successRate.toFixed(1),
            averageSuccessChance: averageSuccessChance.toFixed(1),
            pillsUsed: pillsUsed,
            lastAttempt: history[history.length - 1]
        };
    }

    // Check and remove expired debuffs
    checkExpiredDebuffs() {
        let cleanedCount = 0;
        const allPlayers = Object.values(playerManager.getAllPlayers());
        const now = new Date();

        for (const player of allPlayers) {
            if (player.breakthroughDebuff && new Date(player.breakthroughDebuff.endTime) <= now) {
                delete player.breakthroughDebuff;
                playerManager.updatePlayer(player.id, player);
                cleanedCount++;
            }
        }

        if (cleanedCount > 0) {
            logger.info(`Removed expired breakthrough debuffs for ${cleanedCount} players`);
        }
    }

    // Admin functions
    forceBreakthrough(userId) {
        const player = playerManager.getPlayer(userId);
        if (player.realmIndex < Realms.length - 1) {
            const nextRealm = Realms[player.realmIndex + 1];
            const requirements = this.getBreakthroughRequirements(player.realmIndex);
            return this.handleSuccessfulBreakthrough(userId, player, nextRealm, requirements);
        }
        return { success: false, message: 'Player đã ở realm tối đa!' };
    }

    resetBreakthroughDebuff(userId) {
        const player = playerManager.getPlayer(userId);
        if (player.breakthroughDebuff) {
            delete player.breakthroughDebuff;
            playerManager.updatePlayer(userId, player);
            return true;
        }
        return false;
    }
}

// Initialize service and start debuff cleanup
const breakthroughService = new BreakthroughService();

// Check for expired debuffs every 10 minutes
setInterval(() => {
    breakthroughService.checkExpiredDebuffs();
}, 10 * 60 * 1000);

module.exports = breakthroughService;
