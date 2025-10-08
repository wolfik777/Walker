import { Bot } from './Bot.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

export class BotManager {
  constructor() {
    this.bots = new Map();
    this.commandHandlers = new Map();
  }

  async createBots() {
    logger.info(`Создание ${config.bots.names.length} ботов...`);

    for (const name of config.bots.names) {
      const bot = new Bot(name);
      this.bots.set(name, bot);

      try {
        await bot.connect();
        await this._delay(2000); // Задержка между подключениями
      } catch (error) {
        logger.error(`Не удалось подключить бота ${name}: ${error.message}`);
      }
    }

    logger.success(`Подключено ботов: ${this.getActiveBots().length}/${config.bots.names.length}`);
  }

  getBot(name) {
    return this.bots.get(name);
  }

  getAllBots() {
    return Array.from(this.bots.values());
  }

  getActiveBots() {
    return this.getAllBots().filter(bot => bot.ready);
  }

  registerCommandHandler(command, handler) {
    this.commandHandlers.set(command, handler);
    logger.debug(`Зарегистрирована команда: ${command}`);
  }

  async executeCommand(command, args, username) {
    const handler = this.commandHandlers.get(command);
    
    if (handler) {
      try {
        await handler(this, args, username);
      } catch (error) {
        logger.error(`Ошибка выполнения команды ${command}: ${error.message}`);
        this.broadcastChat(`Ошибка: ${error.message}`);
      }
    } else {
      logger.warn(`Неизвестная команда: ${command}`);
    }
  }

  broadcastChat(message) {
    this.getActiveBots().forEach(bot => bot.chat(message));
  }

  async disconnectAll() {
    logger.info('Отключение всех ботов...');
    this.getAllBots().forEach(bot => bot.disconnect());
    this.bots.clear();
  }

  getStatusReport() {
    const report = {
      total: this.bots.size,
      active: this.getActiveBots().length,
      bots: []
    };

    this.getAllBots().forEach(bot => {
      report.bots.push({
        name: bot.name,
        status: bot.getStatus(),
        health: bot.getHealth(),
        food: bot.getFood(),
        position: bot.getPosition()
      });
    });

    return report;
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}


