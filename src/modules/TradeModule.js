import pathfinder from 'mineflayer-pathfinder';
const { goals } = pathfinder;
import { logger } from '../utils/logger.js';

export class TradeModule {
  constructor(botManager) {
    this.botManager = botManager;
    this.registerCommands();
  }

  registerCommands() {
    this.botManager.registerCommandHandler('передай', this.transferItem.bind(this));
    
    logger.success('Команды обмена зарегистрированы');
  }

  async transferItem(manager, args, username) {
    // Формат: "передай [имя_бота] [предмет]"
    if (args.length < 2) {
      manager.broadcastChat('❌ Использование: передай [бот] [предмет]');
      return;
    }

    const targetBotName = args[0];
    const itemName = args.slice(1).join(' ').toLowerCase();

    logger.info(`Команда передачи: ${itemName} -> ${targetBotName}`);

    // Находим ботов
    const senderBot = this._getAvailableBot(manager);
    const receiverBot = manager.getBot(targetBotName);

    if (!senderBot) {
      manager.broadcastChat('❌ Нет свободных ботов для передачи');
      return;
    }

    if (!receiverBot || !receiverBot.ready) {
      manager.broadcastChat(`❌ Бот ${targetBotName} не найден или не активен`);
      return;
    }

    if (senderBot.name === receiverBot.name) {
      manager.broadcastChat('❌ Нельзя передать предмет самому себе');
      return;
    }

    try {
      await this._performTransfer(senderBot, receiverBot, itemName);
      manager.broadcastChat(`✅ ${senderBot.name} передал ${itemName} боту ${receiverBot.name}`);
    } catch (error) {
      logger.error(`Ошибка передачи: ${error.message}`);
      manager.broadcastChat(`❌ Не удалось передать: ${error.message}`);
    }
  }

  async _performTransfer(senderBot, receiverBot, itemName) {
    // Ищем предмет у отправителя
    const item = senderBot.bot.inventory.items().find(i => 
      i.name.toLowerCase().includes(itemName) || 
      i.displayName.toLowerCase().includes(itemName)
    );

    if (!item) {
      throw new Error(`У ${senderBot.name} нет предмета "${itemName}"`);
    }

    logger.info(`Найден предмет: ${item.name} x${item.count}`, senderBot.name);

    // Подходим к получателю
    const receiverPos = receiverBot.getPosition();
    if (!receiverPos) {
      throw new Error('Не могу найти позицию получателя');
    }

    senderBot.setTask(`Передаю ${item.name}`);
    receiverBot.setTask(`Получаю ${item.name}`);

    const { GoalNear } = goals;
    await senderBot.bot.pathfinder.goto(new GoalNear(receiverPos.x, receiverPos.y, receiverPos.z, 2));

    logger.debug('Боты рядом, выбрасываю предмет', senderBot.name);

    // Отправитель выбрасывает предмет
    await senderBot.bot.toss(item.type, null, 1);
    
    senderBot.chat(`📦 Передал ${item.name}`);
    
    // Ждём чтобы получатель подобрал
    await this._delay(2000);

    // Проверяем, подобрал ли получатель
    const receivedItem = receiverBot.bot.inventory.items().find(i => i.type === item.type);
    
    if (receivedItem) {
      receiverBot.chat(`📦 Получил ${item.name}!`);
    }

    senderBot.clearTask();
    receiverBot.clearTask();
  }

  _getAvailableBot(manager) {
    const activeBots = manager.getActiveBots();
    // Находим бота с предметами
    return activeBots.find(bot => bot.getInventory().length > 0) || activeBots[0];
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}


