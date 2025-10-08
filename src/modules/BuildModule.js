import pathfinder from 'mineflayer-pathfinder';
const { goals } = pathfinder;
import minecraftData from 'minecraft-data';
import { Vec3 } from 'vec3';
import { logger } from '../utils/logger.js';

export class BuildModule {
  constructor(botManager) {
    this.botManager = botManager;
    this.registerCommands();
  }

  registerCommands() {
    this.botManager.registerCommandHandler('строй дом', this.buildHouse.bind(this));
    this.botManager.registerCommandHandler('строй стену', this.buildWall.bind(this));
    this.botManager.registerCommandHandler('строй башню', this.buildTower.bind(this));
    
    logger.success('Команды строительства зарегистрированы');
  }

  async buildHouse(manager, args, username) {
    logger.info('Команда: строить дом');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Строю дом');
    bot.chat('🏠 Начинаю строить дом!');

    try {
      const player = bot.bot.players[username];
      if (!player || !player.entity) {
        bot.chat('❌ Не вижу тебя, не знаю где строить');
        bot.clearTask();
        return;
      }

      const startPos = player.entity.position.offset(5, 0, 5);
      await this._buildSimpleHouse(bot, startPos);
      
      bot.chat('✅ Дом построен!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка строительства дома: ${error.message}`, bot.name);
      bot.chat('❌ Не смог построить дом');
      bot.clearTask();
    }
  }

  async buildWall(manager, args, username) {
    logger.info('Команда: строить стену');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Строю стену');
    bot.chat('🧱 Начинаю строить стену!');

    try {
      const player = bot.bot.players[username];
      if (!player || !player.entity) {
        bot.chat('❌ Не вижу тебя');
        bot.clearTask();
        return;
      }

      const startPos = player.entity.position.offset(3, 0, 0);
      await this._buildWall(bot, startPos, 10, 3);
      
      bot.chat('✅ Стена построена!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка строительства стены: ${error.message}`, bot.name);
      bot.chat('❌ Не смог построить стену');
      bot.clearTask();
    }
  }

  async buildTower(manager, args, username) {
    logger.info('Команда: строить башню');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Строю башню');
    bot.chat('🗼 Начинаю строить башню!');

    try {
      const player = bot.bot.players[username];
      if (!player || !player.entity) {
        bot.chat('❌ Не вижу тебя');
        bot.clearTask();
        return;
      }

      const startPos = player.entity.position.offset(5, 0, 0);
      await this._buildTower(bot, startPos, 10);
      
      bot.chat('✅ Башня построена!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка строительства башни: ${error.message}`, bot.name);
      bot.chat('❌ Не смог построить башню');
      bot.clearTask();
    }
  }

  async _buildSimpleHouse(bot, startPos) {
    const mcData = minecraftData(bot.bot.version);
    const blockType = mcData.blocksByName['cobblestone'] || mcData.blocksByName['oak_planks'];
    
    if (!blockType) {
      throw new Error('Нет подходящих блоков для строительства');
    }

    // Проверяем наличие блоков
    const hasBlocks = bot.bot.inventory.items().some(item => 
      item.name === 'cobblestone' || item.name === 'oak_planks' || item.name === 'stone'
    );

    if (!hasBlocks) {
      bot.chat('⚠️ У меня нет блоков для строительства! (нужен камень или доски)');
      throw new Error('Нет блоков');
    }

    // Строим простой дом 5x5x3
    const width = 5;
    const length = 5;
    const height = 3;

    // Пол
    for (let x = 0; x < width; x++) {
      for (let z = 0; z < length; z++) {
        await this._placeBlock(bot, startPos.offset(x, 0, z), blockType.name);
      }
    }

    // Стены
    for (let y = 1; y <= height; y++) {
      for (let x = 0; x < width; x++) {
        for (let z = 0; z < length; z++) {
          // Только по периметру
          if (x === 0 || x === width - 1 || z === 0 || z === length - 1) {
            // Оставляем дверь
            if (!(y <= 2 && x === Math.floor(width / 2) && z === 0)) {
              await this._placeBlock(bot, startPos.offset(x, y, z), blockType.name);
            }
          }
        }
      }
    }

    // Крыша
    for (let x = 0; x < width; x++) {
      for (let z = 0; z < length; z++) {
        await this._placeBlock(bot, startPos.offset(x, height + 1, z), blockType.name);
      }
    }
  }

  async _buildWall(bot, startPos, length, height) {
    const mcData = minecraftData(bot.bot.version);
    const blockType = mcData.blocksByName['cobblestone'] || mcData.blocksByName['stone'];

    for (let x = 0; x < length; x++) {
      for (let y = 0; y < height; y++) {
        await this._placeBlock(bot, startPos.offset(x, y, 0), blockType.name);
      }
    }
  }

  async _buildTower(bot, startPos, height) {
    const mcData = minecraftData(bot.bot.version);
    const blockType = mcData.blocksByName['cobblestone'] || mcData.blocksByName['stone'];

    // Строим столб
    for (let y = 0; y < height; y++) {
      await this._placeBlock(bot, startPos.offset(0, y, 0), blockType.name);
    }

    // Платформа наверху
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        await this._placeBlock(bot, startPos.offset(x, height, z), blockType.name);
      }
    }
  }

  async _placeBlock(bot, position, blockName) {
    try {
      // Находим блок в инвентаре
      const item = bot.bot.inventory.items().find(item => 
        item.name === blockName || item.name === 'cobblestone' || item.name === 'stone' || item.name === 'oak_planks'
      );

      if (!item) {
        logger.warn('Закончились блоки', bot.name);
        return;
      }

      // Экипируем блок
      await bot.bot.equip(item, 'hand');

      // Идём к позиции
      const { GoalNear } = goals;
      await bot.bot.pathfinder.goto(new GoalNear(position.x, position.y, position.z, 4));

      // Находим опорный блок
      const referenceBlock = bot.bot.blockAt(position.offset(0, -1, 0));
      
      if (referenceBlock && referenceBlock.name !== 'air') {
        await bot.bot.placeBlock(referenceBlock, new Vec3(0, 1, 0));
        logger.debug(`Поставлен блок на ${position}`, bot.name);
      }

      await this._delay(200);
    } catch (error) {
      logger.debug(`Не удалось поставить блок: ${error.message}`, bot.name);
    }
  }

  _getAvailableBot(manager) {
    const activeBots = manager.getActiveBots();
    return activeBots.find(bot => !bot.currentTask) || activeBots[0];
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}


