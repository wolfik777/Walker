import mineflayer from 'mineflayer';
import { pathfinder, Movements } from 'mineflayer-pathfinder';
import minecraftData from 'minecraft-data';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

export class Bot {
  constructor(name) {
    this.name = name;
    this.bot = null;
    this.ready = false;
    this.currentTask = null;
    this.inventory = [];
  }

  async connect() {
    return new Promise((resolve, reject) => {
      logger.info(`Подключение к серверу ${config.server.host}:${config.server.port}...`, this.name);

      this.bot = mineflayer.createBot({
        host: config.server.host,
        port: config.server.port,
        username: this.name,
        version: config.server.version,
        hideErrors: false
      });

      // Загружаем плагины
      this.bot.loadPlugin(pathfinder);

      // Обработчики событий
      this.bot.once('spawn', () => {
        logger.success('Подключён к серверу!', this.name);
        this.ready = true;

        // Настройка pathfinder
        const mcData = minecraftData(this.bot.version);
        const defaultMove = new Movements(this.bot, mcData);
        this.bot.pathfinder.setMovements(defaultMove);

        this.bot.chat(`Привет! Я ${this.name}, готов к работе! 🤖`);
        resolve();
      });

      this.bot.on('error', (err) => {
        logger.error(`Ошибка: ${err.message}`, this.name);
        reject(err);
      });

      this.bot.on('kicked', (reason) => {
        logger.warn(`Кикнут с сервера: ${reason}`, this.name);
        this.ready = false;
      });

      this.bot.on('end', () => {
        logger.warn('Отключён от сервера', this.name);
        this.ready = false;
      });

      this.bot.on('death', () => {
        logger.warn('Умер! Возрождаюсь...', this.name);
        this.bot.chat('Ой, я умер 💀');
      });

      this.bot.on('health', () => {
        if (this.bot.health <= 5) {
          logger.warn(`Мало здоровья: ${this.bot.health}`, this.name);
        }
      });

      // Таймаут подключения
      setTimeout(() => {
        if (!this.ready) {
          reject(new Error('Таймаут подключения'));
        }
      }, 30000);
    });
  }

  disconnect() {
    if (this.bot) {
      this.bot.quit();
      this.ready = false;
      logger.info('Отключён', this.name);
    }
  }

  chat(message) {
    if (this.bot && this.ready) {
      this.bot.chat(message);
    }
  }

  getPosition() {
    return this.bot ? this.bot.entity.position : null;
  }

  getHealth() {
    return this.bot ? this.bot.health : 0;
  }

  getFood() {
    return this.bot ? this.bot.food : 0;
  }

  getInventory() {
    if (!this.bot) return [];
    
    const items = this.bot.inventory.items().map(item => ({
      name: item.name,
      count: item.count,
      slot: item.slot
    }));
    
    this.inventory = items;
    return items;
  }

  setTask(task) {
    this.currentTask = task;
    logger.bot(`Новая задача: ${task}`, this.name);
  }

  clearTask() {
    this.currentTask = null;
    logger.bot('Задача завершена', this.name);
  }

  getStatus() {
    if (!this.ready) return 'Не подключён';
    if (this.currentTask) return `Занят: ${this.currentTask}`;
    return 'Свободен';
  }

  async lookAtPlayer(playerName) {
    const player = this.bot.players[playerName];
    if (player && player.entity) {
      await this.bot.lookAt(player.entity.position.offset(0, player.entity.height, 0));
      return true;
    }
    return false;
  }

  setChatHandler(handler) {
    if (this.bot && this.ready) {
      this.bot.on('chat', handler);
      logger.debug(`Обработчик чата установлен для ${this.name}`);
      return true;
    }
    return false;
  }
}


