import pathfinder from 'mineflayer-pathfinder';
const { goals } = pathfinder;
import { logger } from '../utils/logger.js';

export class CommandHandler {
  constructor(botManager) {
    this.botManager = botManager;
    this.registerCommands();
    this.setupChatListeners();
  }

  registerCommands() {
    // Базовые команды
    this.botManager.registerCommandHandler('помощь', this.helpCommand.bind(this));
    this.botManager.registerCommandHandler('статус', this.statusCommand.bind(this));
    this.botManager.registerCommandHandler('стоп', this.stopCommand.bind(this));
    this.botManager.registerCommandHandler('идите за мной', this.followCommand.bind(this));
    this.botManager.registerCommandHandler('инвентарь', this.inventoryCommand.bind(this));
    
    logger.success('Команды зарегистрированы');
  }

  setupChatListeners() {
    let setupCount = 0;
    
    this.botManager.getAllBots().forEach(bot => {
      const handler = (username, message) => {
        // Игнорируем сообщения от ботов
        if (this.botManager.getBot(username)) {
          logger.debug(`Игнорируем сообщение от бота: ${username}`);
          return;
        }
        
        logger.info(`📨 [${username}]: ${message}`);
        this.handleChatMessage(username, message);
      };
      
      if (bot.setChatHandler(handler)) {
        setupCount++;
      }
    });
    
    logger.success(`✅ Чат-обработчики установлены для ${setupCount} ботов`);
    
    if (setupCount === 0) {
      logger.warn('⚠️ Не удалось установить чат-обработчики. Подождите подключения ботов.');
    }
  }

  handleChatMessage(username, message) {
    const lowerMessage = message.toLowerCase().trim();
    
    logger.debug(`Чат от ${username}: ${message}`);

    // Проверяем команды
    for (const [command, handler] of this.botManager.commandHandlers) {
      if (lowerMessage.includes(command.toLowerCase())) {
        const args = message.split(' ').slice(1);
        this.botManager.executeCommand(command, args, username);
        return;
      }
    }
  }

  async helpCommand(manager, args, username) {
    const commands = [
      '📋 Доступные команды:',
      '• помощь - список команд',
      '• статус - состояние ботов',
      '• инвентарь - показать инвентарь',
      '• идите за мной - следовать за игроком',
      '• стоп - остановить всех ботов',
      '• копай [дерево/камень/уголь/железо] - добывать ресурсы',
      '• строй [дом/стену/башню] - строительство',
      '• передай [бот] [предмет] - обмен предметами',
      '• крафт [предмет] - скрафтить предмет',
      '• крафт доски - сделать доски из брёвен',
      '• крафт палки - сделать палки из досок',
      '• крафт верстак - сделать верстак',
      '• крафт деревянная кирка - сделать инструмент'
    ];

    for (const cmd of commands) {
      manager.broadcastChat(cmd);
      await this._delay(500);
    }
  }

  async statusCommand(manager, args, username) {
    const report = manager.getStatusReport();
    
    manager.broadcastChat(`📊 Активно ботов: ${report.active}/${report.total}`);
    await this._delay(300);

    for (const botInfo of report.bots) {
      if (botInfo.health > 0) {
        const pos = botInfo.position;
        const posStr = pos ? `(${Math.floor(pos.x)}, ${Math.floor(pos.y)}, ${Math.floor(pos.z)})` : 'неизвестно';
        manager.broadcastChat(
          `🤖 ${botInfo.name}: ${botInfo.status} | ❤️ ${botInfo.health.toFixed(1)} | 🍖 ${botInfo.food} | 📍 ${posStr}`
        );
        await this._delay(300);
      }
    }
  }

  async stopCommand(manager, args, username) {
    logger.info('Команда остановки от ' + username);
    
    const activeBots = manager.getActiveBots();
    
    for (const bot of activeBots) {
      if (bot.bot && bot.bot.pathfinder) {
        bot.bot.pathfinder.stop();
      }
      bot.clearTask();
    }

    manager.broadcastChat('⏹️ Остановлен');
  }

  async followCommand(manager, args, username) {
    logger.info(`Команда следования за ${username}`);
    
    const activeBots = manager.getActiveBots();
    let followingCount = 0;

    for (const bot of activeBots) {
      const player = bot.bot.players[username];
      
      if (player && player.entity) {
        const { GoalFollow } = goals;
        bot.bot.pathfinder.setGoal(new GoalFollow(player.entity, 2), true);
        bot.setTask(`Следую за ${username}`);
        followingCount++;
      }
    }

    if (followingCount > 0) {
      manager.broadcastChat(`👣 Иду за тобой! (${followingCount} ботов)`);
    } else {
      manager.broadcastChat('❌ Не вижу тебя');
    }
  }

  async inventoryCommand(manager, args, username) {
    const activeBots = manager.getActiveBots();

    for (const bot of activeBots) {
      const items = bot.getInventory();
      
      if (items.length === 0) {
        bot.chat(`🎒 ${bot.name}: Инвентарь пуст`);
      } else {
        const itemSummary = items.slice(0, 5).map(item => 
          `${item.name} x${item.count}`
        ).join(', ');
        
        bot.chat(`🎒 ${bot.name}: ${itemSummary}${items.length > 5 ? '...' : ''}`);
      }
      
      await this._delay(500);
    }
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}


