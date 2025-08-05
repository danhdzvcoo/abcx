const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const playerManager = require('../player');
const breakthroughService = require('../services/breakthroughService');
const Realms = require('../models/Realms');
const logger = require('../utils/logger');

module.exports = {
    name: 'dotpha',
    description: 'Thực hiện đột phá cảnh giới để tăng sức mạnh và mở khóa khả năng mới',
    
    async execute(message, args) {
        try {
            const userId = message.author.id;
            const player = playerManager.getPlayer(userId);
            
            // Check if player is banned
            if (player.banned) {
                const bannedEmbed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('🚫 Tài khoản bị cấm')
                    .setDescription('Bạn đã bị cấm sử dụng bot. Liên hệ admin để biết thêm chi tiết.')
                    .setTimestamp();
                
                return message.reply({ embeds: [bannedEmbed] });
            }

            // Check if currently cultivating
            if (player.isCultivating) {
                const cultivatingEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('🧘‍♂️ Đang tu luyện')
                    .setDescription('Bạn đang trong quá trình tu luyện. Hãy hoàn thành trước khi thử đột phá!')
                    .setTimestamp();
                
                return message.reply({ embeds: [cultivatingEmbed] });
            }

            const currentRealm = Realms[player.realmIndex];
            const nextRealm = Realms[player.realmIndex + 1];
            
            // Check if already at max realm
            if (!nextRealm) {
                return this.showMaxRealmReached(message, player);
            }

            // Check if has enough EXP for breakthrough
            if (player.exp < nextRealm.baseExp) {
                return this.showInsufficientExp(message, player, currentRealm, nextRealm);
            }

            // Show breakthrough options
            return this.showBreakthroughMenu(message, player, currentRealm, nextRealm);

        } catch (error) {
            logger.error('Error in dotpha command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ Lỗi hệ thống')
                .setDescription('Đã xảy ra lỗi khi thực hiện đột phá!')
                .setTimestamp();
            
            message.reply({ embeds: [errorEmbed] });
        }
    },

    async showBreakthroughMenu(message, player, currentRealm, nextRealm) {
        const breakthroughChance = breakthroughService.calculateBreakthroughChance(player);
        const requirements = breakthroughService.getBreakthroughRequirements(player.realmIndex);
        
        const menuEmbed = new EmbedBuilder()
            .setColor('#8B0000')
            .setTitle('⚡ ĐỘT PHÁ CẢNH GIỚI')
            .setDescription(`**${message.author.username}** - Bạn đã sẵn sàng cho hành trình đột phá!`)
            .addFields(
                {
                    name: '🏔️ Cảnh giới hiện tại',
                    value: `**${currentRealm.name}** (Level ${player.level})`,
                    inline: true
                },
                {
                    name: '🌟 Cảnh giới tiếp theo',
                    value: `**${nextRealm.name}**`,
                    inline: true
                },
                {
                    name: '📊 Tỷ lệ thành công',
                    value: `${breakthroughChance.toFixed(1)}%`,
                    inline: true
                },
                {
                    name: '💰 Chi phí đột phá',
                    value: `**Coins:** ${requirements.coins.toLocaleString()}\n**Spiritual Stones:** ${requirements.stones}\n**Energy:** ${requirements.energy}`,
                    inline: true
                },
                {
                    name: '🎁 Phần thưởng khi thành công',
                    value: `**Power:** +${requirements.powerGain}\n**Max HP:** +${requirements.healthGain}\n**Max Spirit:** +${requirements.spiritGain}\n**Kỹ năng mới:** Có thể mở khóa`,
                    inline: true
                },
                {
                    name: '⚠️ Rủi ro khi thất bại',
                    value: `**Mất 50% coins**\n**Mất 25% current EXP**\n**Giảm 20% thể lực trong 1 giờ**`,
                    inline: true
                },
                {
                    name: '📋 Yêu cầu hiện tại',
                    value: this.checkRequirements(player, requirements),
                    inline: false
                },
                {
                    name: '💡 Mẹo tăng tỷ lệ thành công',
                    value: '• Sử dụng Breakthrough Pills (+15%)\n• Tu luyện đủ 5 lần trong ngày (+10%)\n• Có thể lực đầy (+5%)\n• Thực hiện vào giờ hoàng đạo (+5%)',
                    inline: false
                }
            )
            .setThumbnail('https://cdn.discordapp.com/attachments/placeholder/breakthrough.png')
            .setFooter({ text: 'Tu Tiên Bot - Hệ thống đột phá' })
            .setTimestamp();

        const hasRequirements = this.hasBreakthroughRequirements(player, requirements);
        
        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('attempt_breakthrough')
                    .setLabel('⚡ Thực hiện đột phá')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🔥')
                    .setDisabled(!hasRequirements),
                new ButtonBuilder()
                    .setCustomId('use_breakthrough_pill')
                    .setLabel('💊 Dùng Breakthrough Pill')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('💎')
                    .setDisabled(!this.hasBreakthroughPill(player)),
                new ButtonBuilder()
                    .setCustomId('breakthrough_meditation')
                    .setLabel('🧘‍♂️ Thiền định trước khi đột phá')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🕯️')
            );

        const secondRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('breakthrough_info')
                    .setLabel('📖 Thông tin chi tiết')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('ℹ️'),
                new ButtonBuilder()
                    .setCustomId('breakthrough_history')
                    .setLabel('📊 Lịch sử đột phá')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📈'),
                new ButtonBuilder()
                    .setCustomId('calculate_optimal_time')
                    .setLabel('⏰ Tính giờ tốt nhất')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔮')
            );

        message.reply({ 
            embeds: [menuEmbed], 
            components: [actionRow, secondRow] 
        });
    },

    async showInsufficientExp(message, player, currentRealm, nextRealm) {
        const expNeeded = nextRealm.baseExp - player.exp;
        const progress = (player.exp / nextRealm.baseExp) * 100;
        
        const insufficientEmbed = new EmbedBuilder()
            .setColor('#FF6B6B')
            .setTitle('📈 CHƯA ĐỦ KINH NGHIỆM')
            .setDescription(`**${message.author.username}**, bạn cần thêm kinh nghiệm để đột phá!`)
            .addFields(
                {
                    name: '📊 Tiến độ hiện tại',
                    value: `**EXP hiện tại:** ${player.exp.toLocaleString()}\n**EXP cần thiết:** ${nextRealm.baseExp.toLocaleString()}\n**Còn thiếu:** ${expNeeded.toLocaleString()}`,
                    inline: true
                },
                {
                    name: '🎯 Tiến độ đột phá',
                    value: `${progress.toFixed(1)}%\n${this.createProgressBar(progress)}`,
                    inline: false
                },
                {
                    name: '💡 Cách kiếm EXP nhanh',
                    value: '🧘‍♂️ **Tu luyện:** 1,800 EXP/lần (30 phút)\n👹 **Đánh Boss:** 500-2,000 EXP/lần\n⚔️ **PvP thắng:** 300-800 EXP/trận\n📋 **Nhiệm vụ:** 100-1,500 EXP/nhiệm vụ\n💊 **Sử dụng EXP Pills:** Boost ngay lập tức',
                    inline: false
                },
                {
                    name: '⏰ Ước tính thời gian',
                    value: this.calculateTimeToBreakthrough(player, expNeeded),
                    inline: false
                }
            )
            .setThumbnail('https://cdn.discordapp.com/attachments/placeholder/insufficient_exp.png')
            .setFooter({ text: 'Hãy kiên trì tu luyện!' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('start_cultivation_for_breakthrough')
                    .setLabel('🧘‍♂️ Bắt đầu tu luyện')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('⚡'),
                new ButtonBuilder()
                    .setCustomId('find_boss_battles')
                    .setLabel('👹 Tìm Boss để đánh')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⚔️'),
                new ButtonBuilder()
                    .setCustomId('check_missions_for_exp')
                    .setLabel('📋 Xem nhiệm vụ')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📝')
            );

        message.reply({ embeds: [insufficientEmbed], components: [actionRow] });
    },

    async showMaxRealmReached(message, player) {
        const maxEmbed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('👑 CẢNH GIỚI TỐI CAO')
            .setDescription(`**${message.author.username}**, bạn đã đạt đến cảnh giới cao nhất!`)
            .addFields(
                {
                    name: '🏔️ Cảnh giới hiện tại',
                    value: `**${Realms[player.realmIndex].name}**\nLevel ${player.level}`,
                    inline: true
                },
                {
                    name: '👑 Thành tích',
                    value: `**Sức mạnh:** ${player.power.toLocaleString()}\n**Tổng EXP:** ${player.exp.toLocaleString()}\n**Thắng PvP:** ${player.wins} trận`,
                    inline: true
                },
                {
                    name: '🌟 Đặc quyền Thiên Đạo',
                    value: '• Regeneration tự động mỗi giờ\n• Crit chance +50%\n• Damage tăng 500%\n• Miễn nhiễm debuff\n• Thu EXP x10 từ mọi nguồn',
                    inline: false
                },
                {
                    name: '🎯 Hoạt động khuyến nghị',
                    value: '⚔️ **PvP Master:** Thống trị đấu trường\n👹 **Boss Hunter:** Săn lùng Boss huyền thoại\n🏆 **Mentor:** Hướng dẫn newbie\n💎 **Collector:** Thu thập item hiếm\n🌍 **Explorer:** Khám phá secret areas',
                    inline: false
                },
                {
                    name: '🔮 Bí mật',
                    value: 'Những kẻ đạt Thiên Đạo được cho là có thể mở ra **Dimension mới**...\nHãy theo dõi các bản cập nhật!',
                    inline: false
                }
            )
            .setThumbnail('https://cdn.discordapp.com/attachments/placeholder/max_realm.png')
            .setFooter({ text: 'Chúc mừng! Bạn là Tu Tiên Master!' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('view_master_stats')
                    .setLabel('📊 Thống kê Master')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('👑'),
                new ButtonBuilder()
                    .setCustomId('master_challenges')
                    .setLabel('🎯 Thử thách đặc biệt')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⚡'),
                new ButtonBuilder()
                    .setCustomId('master_leaderboard')
                    .setLabel('🏆 BXH Masters')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🌟')
            );

        message.reply({ embeds: [maxEmbed], components: [actionRow] });
    },

    checkRequirements(player, requirements) {
        let status = '';
        
        // Check coins
        if (player.coins >= requirements.coins) {
            status += `✅ Coins: ${player.coins.toLocaleString()}/${requirements.coins.toLocaleString()}\n`;
        } else {
            status += `❌ Coins: ${player.coins.toLocaleString()}/${requirements.coins.toLocaleString()}\n`;
        }
        
        // Check stones
        if (player.stones >= requirements.stones) {
            status += `✅ Spiritual Stones: ${player.stones}/${requirements.stones}\n`;
        } else {
            status += `❌ Spiritual Stones: ${player.stones}/${requirements.stones}\n`;
        }
        
        // Check energy
        if (player.spirit >= requirements.energy) {
            status += `✅ Energy: ${player.spirit}/${requirements.energy}`;
        } else {
            status += `❌ Energy: ${player.spirit}/${requirements.energy}`;
        }
        
        return status;
    },

    hasBreakthroughRequirements(player, requirements) {
        return player.coins >= requirements.coins && 
               player.stones >= requirements.stones && 
               player.spirit >= requirements.energy;
    },

    hasBreakthroughPill(player) {
        return player.inventory.pills && player.inventory.pills['breakthrough_pill'] > 0;
    },

    calculateTimeToBreakthrough(player, expNeeded) {
        const cultivationExp = 1800; // per session
        const dailyCultivation = 5;
        const maxDailyFromCultivation = cultivationExp * dailyCultivation;
        
        const daysNeeded = Math.ceil(expNeeded / maxDailyFromCultivation);
        
        if (daysNeeded <= 1) {
            const sessionsNeeded = Math.ceil(expNeeded / cultivationExp);
            return `**Cần ${sessionsNeeded} phiên tu luyện** (có thể hoàn thành trong ngày)`;
        } else {
            return `**Cần khoảng ${daysNeeded} ngày** tu luyện đều đặn\n(Có thể rút ngắn bằng Boss fights & PvP)`;
        }
    },

    createProgressBar(progress, length = 20) {
        const filled = Math.round((progress / 100) * length);
        const empty = length - filled;
        
        const fillChar = '█';
        const emptyChar = '░';
        
        return `[${fillChar.repeat(filled)}${emptyChar.repeat(empty)}] ${progress.toFixed(1)}%`;
    },

    async performBreakthrough(userId, usePill = false) {
        try {
            const player = playerManager.getPlayer(userId);
            const breakthroughResult = await breakthroughService.attemptBreakthrough(player, usePill);
            
            if (breakthroughResult.success) {
                // Success - update player
                const updatedPlayer = breakthroughResult.updatedPlayer;
                playerManager.updatePlayer(userId, updatedPlayer);
                
                const successEmbed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('🎉 ĐỘT PHÁ THÀNH CÔNG!')
                    .setDescription(`Chúc mừng! Bạn đã đột phá lên **${Realms[updatedPlayer.realmIndex].name}**!`)
                    .addFields(
                        {
                            name: '🌟 Cảnh giới mới',
                            value: `**${Realms[updatedPlayer.realmIndex].name}**`,
                            inline: true
                        },
                        {
                            name: '💪 Sức mạnh tăng',
                            value: `+${breakthroughResult.powerGain.toLocaleString()}`,
                            inline: true
                        },
                        {
                            name: '🎁 Phần thưởng',
                            value: breakthroughResult.rewards,
                            inline: false
                        }
                    )
                    .setTimestamp();
                
                return successEmbed;
            } else {
                // Failure - apply penalties
                playerManager.updatePlayer(userId, breakthroughResult.updatedPlayer);
                
                const failureEmbed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('💥 ĐỘT PHÁ THẤT BẠI')
                    .setDescription('Đột phá thất bại! Bạn đã bị phản tổn.')
                    .addFields(
                        {
                            name: '💸 Tổn thất',
                            value: breakthroughResult.penalties,
                            inline: false
                        },
                        {
                            name: '💡 Lời khuyên',
                            value: 'Hãy tu luyện thêm và chuẩn bị kỹ lưỡng hơn cho lần đột phá tiếp theo!',
                            inline: false
                        }
                    )
                    .setTimestamp();
                
                return failureEmbed;
            }
            
        } catch (error) {
            logger.error('Error performing breakthrough:', error);
            return null;
        }
    }
};
