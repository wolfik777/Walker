import pathfinder from 'mineflayer-pathfinder';
const { goals } = pathfinder;
import minecraftData from 'minecraft-data';
import { logger } from '../utils/logger.js';

export class MiningModule {
  constructor(botManager) {
    this.botManager = botManager;
    this.registerCommands();
  }

  registerCommands() {
    this.botManager.registerCommandHandler('копай дерево', this.mineWood.bind(this));
    this.botManager.registerCommandHandler('копай камень', this.mineStone.bind(this));
    this.botManager.registerCommandHandler('копай уголь', this.mineCoal.bind(this));
    this.botManager.registerCommandHandler('копай железо', this.mineIron.bind(this));
    
    logger.success('Команды добычи зарегистрированы');
  }

  async mineWood(manager, args, username) {
    logger.info('Команда: рубить дерево');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Рублю деревья');
    bot.chat('🪓 Иду рубить деревья!');

    try {
      await this._mineBlock(bot, ['oak_log', 'birch_log', 'spruce_log', 'jungle_log', 'acacia_log', 'dark_oak_log'], 10);
      bot.chat('✅ Нарубил дерева!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка добычи дерева: ${error.message}`, bot.name);
      bot.chat('❌ Не смог нарубить дерево');
      bot.clearTask();
    }
  }

  async mineStone(manager, args, username) {
    logger.info('Команда: копать камень');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Копаю камень');
    bot.chat('⛏️ Иду копать камень!');

    try {
      await this._mineBlock(bot, ['stone', 'cobblestone'], 20);
      bot.chat('✅ Накопал камня!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка добычи камня: ${error.message}`, bot.name);
      bot.chat('❌ Не смог накопать камень');
      bot.clearTask();
    }
  }

  async mineCoal(manager, args, username) {
    logger.info('Команда: копать уголь');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Копаю уголь');
    bot.chat('⛏️ Иду искать уголь!');

    try {
      await this._mineBlock(bot, ['coal_ore', 'deepslate_coal_ore'], 10);
      bot.chat('✅ Накопал угля!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка добычи угля: ${error.message}`, bot.name);
      bot.chat('❌ Не нашёл уголь');
      bot.clearTask();
    }
  }

  async mineIron(manager, args, username) {
    logger.info('Команда: копать железо');
    
    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask('Копаю железо');
    bot.chat('⛏️ Иду искать железо!');

    try {
      await this._mineBlock(bot, ['iron_ore', 'deepslate_iron_ore'], 5);
      bot.chat('✅ Накопал железа!');
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка добычи железа: ${error.message}`, bot.name);
      bot.chat('❌ Не нашёл железо');
      bot.clearTask();
    }
  }

  async _mineBlock(bot, blockNames, count) {
    const mcData = minecraftData(bot.bot.version);
    let mined = 0;

    while (mined < count) {
      // Ищем ближайший блок
      const blockType = mcData.blocksByName[blockNames[0]];
      if (!blockType) {
        throw new Error(`Неизвестный тип блока: ${blockNames[0]}`);
      }

      const block = bot.bot.findBlock({
        matching: (block) => blockNames.includes(block.name),
        maxDistance: 64,
        count: 1
      });

      if (!block) {
        logger.warn(`Не найден блок: ${blockNames.join(', ')}`, bot.name);
        break;
      }

      // Идём к блоку
      const { GoalNear } = goals;
      await bot.bot.pathfinder.goto(new GoalNear(block.position.x, block.position.y, block.position.z, 3));

      // Копаем
      logger.debug(`Копаю блок ${block.name} на ${block.position}`, bot.name);
      await bot.bot.dig(block);
      
      mined++;
      logger.debug(`Добыто: ${mined}/${count}`, bot.name);

      // Небольшая задержка
      await this._delay(500);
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


