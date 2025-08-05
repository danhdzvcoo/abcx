const { Collection } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
    name: 'messageCreate',
    
    async execute(message) {
        // Ignore messages from bots
        if (message.author.bot) return;
        
        // Check if message starts with command prefix
        const prefix = '!';
        if (!message.content.startsWith(prefix)) return;

        // Parse command and arguments
        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        // Get command from client
        const command = message.client.commands.get(commandName) || 
                       message.client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));

        if (!command) return;

        // Initialize cooldowns collection if it doesn't exist
        if (!message.client.cooldowns) {
            message.client.cooldowns = new Collection();
        }

        const { cooldowns } = message.client;

        // Check cooldowns
        if (!cooldowns.has(command.name)) {
            cooldowns.set(command.name, new Collection());
        }

        const now = Date.now();
        const timestamps = cooldowns.get(command.name);
        const cooldownAmount = (command.cooldown || 3) * 1000;

        if (timestamps.has(message.author.id)) {
            const expirationTime = timestamps.get(message.author.id) + cooldownAmount;

            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return message.reply(`⏰ Vui lòng chờ ${timeLeft.toFixed(1)} giây nữa trước khi sử dụng lệnh \`${command.name}\` lại.`);
            }
        }

        timestamps.set(message.author.id, now);
        setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);

        try {
            // Log command usage
            logger.info(`Command executed: ${command.name} by ${message.author.tag} (${message.author.id}) in ${message.guild?.name || 'DM'}`);
            
            // Execute command
            await command.execute(message, args);
            
            // Update player last active time
            const playerManager = require('../player');
            const userId = message.author.id;
            
            if (playerManager.players[userId]) {
                playerManager.updatePlayer(userId, { 
                    lastActive: new Date().toISOString() 
                });
            }
            
        } catch (error) {
            logger.error(`Error executing command ${command.name}:`, error);
            
            const errorMessages = [
                '❌ Đã xảy ra lỗi khi thực hiện lệnh!',
                '⚠️ Có vẻ như có lỗi xảy ra. Vui lòng thử lại sau.',
                '🔧 Hệ thống đang gặp sự cố. Hãy báo cáo cho admin.',
                '💥 Oops! Có gì đó không đúng. Thử lại nhé!'
            ];
            
            const randomErrorMessage = errorMessages[Math.floor(Math.random() * errorMessages.length)];
            
            try {
                await message.reply(randomErrorMessage);
            } catch (replyError) {
                logger.error('Failed to send error message:', replyError);
            }
        }
    }
};
