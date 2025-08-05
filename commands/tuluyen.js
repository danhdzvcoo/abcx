const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const playerManager = require('../player');
const cultivationService = require('../services/cultivationService');
const Realms = require('../models/Realms');
const logger = require('../utils/logger');

module.exports = {
    name: 'tuluyen',
    description: 'Bắt đầu tu luyện để tích lũy kinh nghiệm và tăng cường sức mạnh',
    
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

            // Check if already cultivating
            if (player.isCultivating) {
                return this.showCultivationStatus(message, player);
            }

            // Check daily cultivation limit
            const today = new Date().toDateString();
            const lastCultivationDate = player.lastCultivationDate ? 
                new Date(player.lastCultivationDate).toDateString() : null;
            
            if (lastCultivationDate !== today) {
                player.cultivationCount = 0;
            }

            if (player.cultivationCount >= 5) {
                return this.showDailyLimitReached(message, player);
            }

            // Show cultivation menu
            return this.showCultivationMenu(message, player);

        } catch (error) {
            logger.error('Error in tuluyen command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ Lỗi hệ thống')
                .setDescription('Đã xảy ra lỗi khi thực hiện tu luyện!')
                .setTimestamp();
            
            message.reply({ embeds: [errorEmbed] });
        }
    },

    async showCultivationMenu(message, player) {
        const currentRealm = Realms[player.realmIndex];
        const nextRealm = Realms[player.realmIndex + 1];
        
        const progressToNext = nextRealm ? 
            ((player.exp - currentRealm.baseExp) / (nextRealm.baseExp - currentRealm.baseExp) * 100) : 100;

        const menuEmbed = new EmbedBuilder()
            .setColor('#4B0082')
            .setTitle('🧘‍♂️ TU LUYỆN CẢNH GIỚI')
            .setDescription(`**${message.author.username}** - Chào mừng đến với không gian tu luyện!`)
            .addFields(
                {
                    name: '🏔️ Cảnh giới hiện tại',
                    value: `**${currentRealm.name}** (Level ${player.level})`,
                    inline: true
                },
                {
                    name: '⚡ Kinh nghiệm',
                    value: `${player.exp.toLocaleString()} / ${nextRealm ? nextRealm.baseExp.toLocaleString() : 'MAX'} EXP`,
                    inline: true
                },
                {
                    name: '📊 Tiến độ',
                    value: `${Math.min(progressToNext, 100).toFixed(1)}%`,
                    inline: true
                },
                {
                    name: '💪 Sức mạnh',
                    value: `${player.power.toLocaleString()}`,
                    inline: true
                },
                {
                    name: '🔋 Thể lực',
                    value: `${player.spirit}/${player.maxSpirit}`,
                    inline: true
                },
                {
                    name: '📅 Tu luyện hôm nay',
                    value: `${player.cultivationCount}/5 lần`,
                    inline: true
                },
                {
                    name: '🎯 Hiệu quả tu luyện',
                    value: `**1 EXP/giây** trong 30 phút\n**Tổng thu được:** 1,800 EXP`,
                    inline: false
                },
                {
                    name: '🌟 Lợi ích tu luyện',
                    value: '• Tăng EXP để đột phá cảnh giới\n• Hồi phục thể lực và sinh lực\n• Tăng sức mạnh tổng thể\n• Mở khóa kỹ năng mới',
                    inline: false
                }
            )
            .setThumbnail('https://cdn.discordapp.com/attachments/placeholder/meditation.png')
            .setFooter({ text: 'Tu Tiên Bot - Hệ thống tu luyện' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('start_cultivation')
                    .setLabel('🧘‍♂️ Bắt đầu tu luyện')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🌟'),
                new ButtonBuilder()
                    .setCustomId('cultivation_info')
                    .setLabel('📖 Thông tin chi tiết')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('ℹ️'),
                new ButtonBuilder()
                    .setCustomId('cultivation_history')
                    .setLabel('📊 Lịch sử tu luyện')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📈')
            );

        const secondRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('check_realm_progress')
                    .setLabel('🏔️ Tiến độ cảnh giới')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('📊'),
                new ButtonBuilder()
                    .setCustomId('cultivation_tips')
                    .setLabel('💡 Mẹo tu luyện')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('💭'),
                new ButtonBuilder()
                    .setCustomId('meditation_techniques')
                    .setLabel('🎯 Kỹ thuật thiền')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🧠')
            );

        message.reply({ 
            embeds: [menuEmbed], 
            components: [actionRow, secondRow] 
        });
    },

    async showCultivationStatus(message, player) {
        const startTime = new Date(player.cultivationStartTime);
        const endTime = new Date(player.cultivationEndTime);
        const now = new Date();
        
        const remainingTime = Math.max(0, endTime - now);
        const elapsedTime = Math.max(0, now - startTime);
        const totalTime = 30 * 60 * 1000; // 30 minutes
        
        const progress = Math.min(100, (elapsedTime / totalTime) * 100);
        const expGained = Math.floor(elapsedTime / 1000); // 1 exp per second
        
        const remainingMinutes = Math.floor(remainingTime / 60000);
        const remainingSeconds = Math.floor((remainingTime % 60000) / 1000);

        const statusEmbed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🧘‍♂️ ĐANG TU LUYỆN')
            .setDescription(`**${message.author.username}** đang trong trạng thái thiền định sâu...`)
            .addFields(
                {
                    name: '⏰ Thời gian còn lại',
                    value: `${remainingMinutes}:${remainingSeconds.toString().padStart(2, '0')}`,
                    inline: true
                },
                {
                    name: '📊 Tiến độ',
                    value: `${progress.toFixed(1)}%`,
                    inline: true
                },
                {
                    name: '⚡ EXP đã thu được',
                    value: `${expGained.toLocaleString()} EXP`,
                    inline: true
                },
                {
                    name: '🔮 Trạng thái tu luyện',
                    value: this.getCultivationPhase(progress),
                    inline: false
                },
                {
                    name: '🎯 Dự kiến hoàn thành',
                    value: `<t:${Math.floor(endTime.getTime() / 1000)}:R>`,
                    inline: false
                }
            )
            .setThumbnail('https://cdn.discordapp.com/attachments/placeholder/meditating.gif')
            .setFooter({ text: 'Đừng làm phiền khi đang tu luyện!' })
            .setTimestamp();

        // Progress bar
        const progressBar = this.createProgressBar(progress);
        statusEmbed.addFields({
            name: '📈 Tiến độ tu luyện',
            value: progressBar,
            inline: false
        });

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('check_cultivation_status')
                    .setLabel('🔄 Cập nhật trạng thái')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔄'),
                new ButtonBuilder()
                    .setCustomId('stop_cultivation')
                    .setLabel('⏹️ Dừng tu luyện')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🛑'),
                new ButtonBuilder()
                    .setCustomId('cultivation_benefits')
                    .setLabel('🎁 Xem lợi ích')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('💎')
            );

        message.reply({ embeds: [statusEmbed], components: [actionRow] });
    },

    async showDailyLimitReached(message, player) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        const timeUntilReset = tomorrow - new Date();
        const hoursUntilReset = Math.floor(timeUntilReset / (1000 * 60 * 60));
        const minutesUntilReset = Math.floor((timeUntilReset % (1000 * 60 * 60)) / (1000 * 60));

        const limitEmbed = new EmbedBuilder()
            .setColor('#FF6B6B')
            .setTitle('⏰ ĐÃ ĐẠT GIỚI HẠN HÀNG NGÀY')
            .setDescription(`**${message.author.username}**, bạn đã tu luyện đủ 5 lần trong ngày hôm nay!`)
            .addFields(
                {
                    name: '📊 Thống kê hôm nay',
                    value: `**Tu luyện:** ${player.cultivationCount}/5 lần\n**EXP kiếm được:** ~9,000 EXP\n**Thời gian tu luyện:** ~2.5 giờ`,
                    inline: true
                },
                {
                    name: '⏰ Reset vào',
                    value: `${hoursUntilReset}h ${minutesUntilReset}m nữa\n<t:${Math.floor(tomorrow.getTime() / 1000)}:R>`,
                    inline: true
                },
                {
                    name: '💡 Trong lúc chờ đợi',
                    value: '🗡️ Thử PvP với người chơi khác\n👹 Thách đấu Boss để kiếm thưởng\n📋 Làm nhiệm vụ hàng ngày\n🛒 Ghé thăm cửa hàng\n📊 Xem bảng xếp hạng',
                    inline: false
                },
                {
                    name: '🎯 Lời khuyên',
                    value: 'Tu luyện đều đặn mỗi ngày sẽ giúp bạn tiến bộ nhanh hơn. Hãy quay lại vào ngày mai để tiếp tục hành trình tu tiên!',
                    inline: false
                }
            )
            .setThumbnail('https://cdn.discordapp.com/attachments/placeholder/limit_reached.png')
            .setFooter({ text: 'Tu Tiên Bot - Giới hạn hàng ngày' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('view_alternatives')
                    .setLabel('🎮 Hoạt động khác')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🌟'),
                new ButtonBuilder()
                    .setCustomId('daily_summary')
                    .setLabel('📊 Tổng kết ngày')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📈'),
                new ButtonBuilder()
                    .setCustomId('set_reminder')
                    .setLabel('⏰ Đặt nhắc nhở')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔔')
            );

        message.reply({ embeds: [limitEmbed], components: [actionRow] });
    },

    getCultivationPhase(progress) {
        if (progress < 10) return '🌱 **Khởi động:** Tâm trí đang tĩnh lặng...';
        if (progress < 25) return '🧘‍♂️ **Nhập định:** Bước vào trạng thái thiền định...';
        if (progress < 50) return '⚡ **Tụ khí:** Năng lượng đang tích tụ...';
        if (progress < 75) return '🔥 **Luyện hóa:** Tinh luyện nội lực...';
        if (progress < 90) return '💎 **Thăng hoa:** Năng lượng đang thăng hoa...';
        if (progress < 100) return '✨ **Hoàn thành:** Chuẩn bị hoàn tất tu luyện...';
        return '🎉 **Đại thành:** Tu luyện hoàn tất!';
    },

    createProgressBar(progress, length = 20) {
        const filled = Math.round((progress / 100) * length);
        const empty = length - filled;
        
        const fillChar = '█';
        const emptyChar = '░';
        
        return `[${fillChar.repeat(filled)}${emptyChar.repeat(empty)}] ${progress.toFixed(1)}%`;
    },

    async handleCultivationComplete(userId) {
        try {
            const player = playerManager.getPlayer(userId);
            
            if (!player.isCultivating) return;
            
            const expGained = 1800; // 30 minutes * 60 seconds * 1 exp
            const coinsGained = Math.floor(expGained / 10);
            const spiritRecovered = 50;
            
            // Update player stats
            playerManager.addExp(userId, expGained);
            playerManager.addCoins(userId, coinsGained);
            
            player.spirit = Math.min(player.maxSpirit, player.spirit + spiritRecovered);
            player.health = Math.min(player.maxHealth, player.health + 25);
            player.cultivationCount++;
            player.lastCultivationDate = new Date().toISOString();
            player.isCultivating = false;
            player.cultivationStartTime = null;
            player.cultivationEndTime = null;
            
            playerManager.updatePlayer(userId, player);
            
            // Check for realm breakthrough
            const currentRealm = Realms[player.realmIndex];
            const newRealm = Realms[player.realmIndex];
            
            const completionEmbed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('🎉 TU LUYỆN HOÀN THÀNH!')
                .setDescription('Bạn đã hoàn thành phiên tu luyện một cách xuất sắc!')
                .addFields(
                    {
                        name: '⚡ Phần thưởng nhận được',
                        value: `**EXP:** +${expGained.toLocaleString()}\n**Coins:** +${coinsGained.toLocaleString()}\n**Thể lực:** +${spiritRecovered}\n**Sinh lực:** +25`,
                        inline: true
                    },
                    {
                        name: '📊 Thống kê mới',
                        value: `**Tổng EXP:** ${player.exp.toLocaleString()}\n**Cảnh giới:** ${newRealm.name}\n**Sức mạnh:** ${player.power.toLocaleString()}\n**Tu luyện hôm nay:** ${player.cultivationCount}/5`,
                        inline: true
                    }
                );
            
            if (player.realmIndex > currentRealm) {
                completionEmbed.addFields({
                    name: '🌟 ĐỘT PHÁ CẢNH GIỚI!',
                    value: `Chúc mừng! Bạn đã đột phá lên **${newRealm.name}**!`,
                    inline: false
                });
            }
            
            return completionEmbed;
            
        } catch (error) {
            logger.error('Error handling cultivation completion:', error);
            return null;
        }
    }
};
