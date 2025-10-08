import { logger } from '../utils/logger.js';

export class CraftingModule {
  constructor(botManager) {
    this.botManager = botManager;
    this.registerCommands();
  }

  registerCommands() {
    this.botManager.registerCommandHandler('скрафти', this.craftItem.bind(this));
    this.botManager.registerCommandHandler('крафт', this.craftItem.bind(this));
    this.botManager.registerCommandHandler('сделай', this.craftItem.bind(this));
    
    logger.success('Команды крафтинга зарегистрированы');
  }

  async craftItem(manager, args, username) {
    if (args.length === 0) {
      manager.broadcastChat('❌ Использование: крафт [предмет]');
      manager.broadcastChat('💡 Доступно: доски, палки, верстак, кирка, топор, меч, лопата');
      return;
    }

    const itemName = args.join(' ').toLowerCase();
    logger.info(`Команда крафта: ${itemName}`);

    const bot = this._getAvailableBot(manager);
    if (!bot) {
      manager.broadcastChat('❌ Нет свободных ботов');
      return;
    }

    bot.setTask(`Крафчу ${itemName}`);
    bot.chat(`🔨 Начинаю крафтить ${itemName}!`);

    try {
      await this._craftByName(bot, itemName);
      bot.chat(`✅ Скрафтил ${itemName}!`);
      bot.clearTask();
    } catch (error) {
      logger.error(`Ошибка крафта: ${error.message}`, bot.name);
      bot.chat(`❌ Не смог скрафтить: ${error.message}`);
      bot.clearTask();
    }
  }

  async _craftByName(bot, itemName) {
    // Нормализуем название
    const normalized = itemName.toLowerCase().trim();

    // Маппинг русских названий на английские
    const nameMap = {
      'доски': 'planks',
      'доска': 'planks',
      'палки': 'stick',
      'палка': 'stick',
      'верстак': 'crafting_table',
      'стол': 'crafting_table',
      'кирка': 'pickaxe',
      'топор': 'axe',
      'меч': 'sword',
      'лопата': 'shovel',
      'мотыга': 'hoe',
      'сундук': 'chest',
      'печь': 'furnace',
      'факел': 'torch',
      'лестница': 'ladder',
      'дверь': 'door',
      'забор': 'fence',
      'ворота': 'fence_gate',
      'кровать': 'bed',
      'лодка': 'boat'
    };

    const englishName = nameMap[normalized] || normalized;

    // Определяем что крафтить
    if (englishName.includes('planks') || englishName.includes('доск')) {
      await this._craftPlanks(bot);
    } else if (englishName.includes('stick') || englishName.includes('палк')) {
      await this._craftSticks(bot);
    } else if (englishName.includes('crafting_table') || englishName.includes('верстак')) {
      await this._craftCraftingTable(bot);
    } else if (englishName.includes('pickaxe') || englishName.includes('кирк')) {
      await this._craftPickaxe(bot, args);
    } else if (englishName.includes('axe') || englishName.includes('топор')) {
      await this._craftAxe(bot, args);
    } else if (englishName.includes('sword') || englishName.includes('меч')) {
      await this._craftSword(bot, args);
    } else if (englishName.includes('shovel') || englishName.includes('лопат')) {
      await this._craftShovel(bot, args);
    } else if (englishName.includes('chest') || englishName.includes('сундук')) {
      await this._craftChest(bot);
    } else if (englishName.includes('furnace') || englishName.includes('печь')) {
      await this._craftFurnace(bot);
    } else if (englishName.includes('torch') || englishName.includes('факел')) {
      await this._craftTorch(bot);
    } else {
      throw new Error(`Не знаю как крафтить "${itemName}"`);
    }
  }

  async _craftPlanks(bot) {
    logger.info('Крафт досок из брёвен', bot.name);

    const mcData = require('minecraft-data')(bot.bot.version);
    
    // Ищем любые брёвна в инвентаре
    const logs = bot.bot.inventory.items().find(item => 
      item.name.includes('log') || item.name.includes('wood')
    );

    if (!logs) {
      throw new Error('Нет брёвен для крафта досок');
    }

    // Определяем тип досок
    let plankType = 'oak_planks';
    if (logs.name.includes('birch')) plankType = 'birch_planks';
    else if (logs.name.includes('spruce')) plankType = 'spruce_planks';
    else if (logs.name.includes('jungle')) plankType = 'jungle_planks';
    else if (logs.name.includes('acacia')) plankType = 'acacia_planks';
    else if (logs.name.includes('dark_oak')) plankType = 'dark_oak_planks';

    const recipe = bot.bot.recipesFor(mcData.itemsByName[plankType].id, null, 1, null)[0];
    
    if (!recipe) {
      throw new Error('Рецепт досок не найден');
    }

    // Крафтим максимум досок
    const count = Math.min(logs.count, 64);
    await bot.bot.craft(recipe, count, null);
    
    logger.success(`Скрафтил ${count * 4} досок`, bot.name);
  }

  async _craftSticks(bot) {
    logger.info('Крафт палок из досок', bot.name);

    const mcData = require('minecraft-data')(bot.bot.version);
    
    // Сначала проверяем есть ли доски
    let planks = bot.bot.inventory.items().find(item => item.name.includes('planks'));

    if (!planks) {
      // Если нет досок, крафтим из брёвен
      logger.info('Нет досок, крафчу из брёвен', bot.name);
      await this._craftPlanks(bot);
      planks = bot.bot.inventory.items().find(item => item.name.includes('planks'));
    }

    if (!planks) {
      throw new Error('Нет досок для крафта палок');
    }

    const recipe = bot.bot.recipesFor(mcData.itemsByName['stick'].id, null, 1, null)[0];
    
    if (!recipe) {
      throw new Error('Рецепт палок не найден');
    }

    const count = Math.min(Math.floor(planks.count / 2), 32);
    await bot.bot.craft(recipe, count, null);
    
    logger.success(`Скрафтил ${count * 4} палок`, bot.name);
  }

  async _craftCraftingTable(bot) {
    logger.info('Крафт верстака', bot.name);

    const mcData = require('minecraft-data')(bot.bot.version);
    
    // Проверяем доски
    let planks = bot.bot.inventory.items().find(item => item.name.includes('planks'));

    if (!planks) {
      logger.info('Нет досок, крафчу из брёвен', bot.name);
      await this._craftPlanks(bot);
      planks = bot.bot.inventory.items().find(item => item.name.includes('planks'));
    }

    if (!planks || planks.count < 4) {
      throw new Error('Нужно минимум 4 доски для верстака');
    }

    const recipe = bot.bot.recipesFor(mcData.itemsByName['crafting_table'].id, null, 1, null)[0];
    
    if (!recipe) {
      throw new Error('Рецепт верстака не найден');
    }

    await bot.bot.craft(recipe, 1, null);
    logger.success('Скрафтил верстак', bot.name);
  }

  async _craftPickaxe(bot, args) {
    // Определяем материал (деревянная, каменная, железная)
    const material = this._determineMaterial(args);
    logger.info(`Крафт ${material} кирки`, bot.name);

    await this._ensureCraftingTable(bot);
    await this._ensureSticks(bot, 2);

    const mcData = require('minecraft-data')(bot.bot.version);
    const pickaxeName = `${material}_pickaxe`;
    
    // Проверяем материал для головки
    const materialItem = this._getMaterialItem(bot, material, 3);
    if (!materialItem) {
      throw new Error(`Нужно 3 ${material} для кирки`);
    }

    const recipe = bot.bot.recipesFor(mcData.itemsByName[pickaxeName].id, null, 1, 
      bot.bot.inventory.items().find(item => item.name === 'crafting_table'))[0];
    
    if (!recipe) {
      throw new Error(`Рецепт ${material} кирки не найден`);
    }

    await bot.bot.craft(recipe, 1, 
      bot.bot.inventory.items().find(item => item.name === 'crafting_table'));
    
    logger.success(`Скрафтил ${material} кирку`, bot.name);
  }

  async _craftAxe(bot, args) {
    const material = this._determineMaterial(args);
    logger.info(`Крафт ${material} топора`, bot.name);

    await this._ensureCraftingTable(bot);
    await this._ensureSticks(bot, 2);

    const mcData = require('minecraft-data')(bot.bot.version);
    const axeName = `${material}_axe`;
    
    const materialItem = this._getMaterialItem(bot, material, 3);
    if (!materialItem) {
      throw new Error(`Нужно 3 ${material} для топора`);
    }

    const craftingTable = bot.bot.inventory.items().find(item => item.name === 'crafting_table');
    const recipe = bot.bot.recipesFor(mcData.itemsByName[axeName].id, null, 1, craftingTable)[0];
    
    if (!recipe) {
      throw new Error(`Рецепт ${material} топора не найден`);
    }

    await bot.bot.craft(recipe, 1, craftingTable);
    logger.success(`Скрафтил ${material} топор`, bot.name);
  }

  async _craftSword(bot, args) {
    const material = this._determineMaterial(args);
    logger.info(`Крафт ${material} меча`, bot.name);

    await this._ensureCraftingTable(bot);
    await this._ensureSticks(bot, 1);

    const mcData = require('minecraft-data')(bot.bot.version);
    const swordName = `${material}_sword`;
    
    const materialItem = this._getMaterialItem(bot, material, 2);
    if (!materialItem) {
      throw new Error(`Нужно 2 ${material} для меча`);
    }

    const craftingTable = bot.bot.inventory.items().find(item => item.name === 'crafting_table');
    const recipe = bot.bot.recipesFor(mcData.itemsByName[swordName].id, null, 1, craftingTable)[0];
    
    if (!recipe) {
      throw new Error(`Рецепт ${material} меча не найден`);
    }

    await bot.bot.craft(recipe, 1, craftingTable);
    logger.success(`Скрафтил ${material} меч`, bot.name);
  }

  async _craftShovel(bot, args) {
    const material = this._determineMaterial(args);
    logger.info(`Крафт ${material} лопаты`, bot.name);

    await this._ensureCraftingTable(bot);
    await this._ensureSticks(bot, 2);

    const mcData = require('minecraft-data')(bot.bot.version);
    const shovelName = `${material}_shovel`;
    
    const materialItem = this._getMaterialItem(bot, material, 1);
    if (!materialItem) {
      throw new Error(`Нужно 1 ${material} для лопаты`);
    }

    const craftingTable = bot.bot.inventory.items().find(item => item.name === 'crafting_table');
    const recipe = bot.bot.recipesFor(mcData.itemsByName[shovelName].id, null, 1, craftingTable)[0];
    
    if (!recipe) {
      throw new Error(`Рецепт ${material} лопаты не найден`);
    }

    await bot.bot.craft(recipe, 1, craftingTable);
    logger.success(`Скрафтил ${material} лопату`, bot.name);
  }

  async _craftChest(bot) {
    logger.info('Крафт сундука', bot.name);

    let planks = bot.bot.inventory.items().find(item => item.name.includes('planks'));
    if (!planks || planks.count < 8) {
      await this._craftPlanks(bot);
      planks = bot.bot.inventory.items().find(item => item.name.includes('planks'));
    }

    if (!planks || planks.count < 8) {
      throw new Error('Нужно 8 досок для сундука');
    }

    const mcData = require('minecraft-data')(bot.bot.version);
    const recipe = bot.bot.recipesFor(mcData.itemsByName['chest'].id, null, 1, null)[0];
    
    await bot.bot.craft(recipe, 1, null);
    logger.success('Скрафтил сундук', bot.name);
  }

  async _craftFurnace(bot) {
    logger.info('Крафт печи', bot.name);

    const cobblestone = bot.bot.inventory.items().find(item => 
      item.name === 'cobblestone'
    );

    if (!cobblestone || cobblestone.count < 8) {
      throw new Error('Нужно 8 булыжника для печи');
    }

    const mcData = require('minecraft-data')(bot.bot.version);
    const recipe = bot.bot.recipesFor(mcData.itemsByName['furnace'].id, null, 1, null)[0];
    
    await bot.bot.craft(recipe, 1, null);
    logger.success('Скрафтил печь', bot.name);
  }

  async _craftTorch(bot) {
    logger.info('Крафт факелов', bot.name);

    await this._ensureSticks(bot, 1);

    const coal = bot.bot.inventory.items().find(item => 
      item.name === 'coal' || item.name === 'charcoal'
    );

    if (!coal) {
      throw new Error('Нужен уголь для факелов');
    }

    const mcData = require('minecraft-data')(bot.bot.version);
    const recipe = bot.bot.recipesFor(mcData.itemsByName['torch'].id, null, 1, null)[0];
    
    const count = Math.min(coal.count, 16);
    await bot.bot.craft(recipe, count, null);
    logger.success(`Скрафтил ${count * 4} факелов`, bot.name);
  }

  // Вспомогательные методы

  async _ensureCraftingTable(bot) {
    const table = bot.bot.inventory.items().find(item => item.name === 'crafting_table');
    if (!table) {
      logger.info('Нет верстака, крафчу', bot.name);
      await this._craftCraftingTable(bot);
    }
  }

  async _ensureSticks(bot, count) {
    const sticks = bot.bot.inventory.items().find(item => item.name === 'stick');
    if (!sticks || sticks.count < count) {
      logger.info(`Нужно ${count} палок, крафчу`, bot.name);
      await this._craftSticks(bot);
    }
  }

  _determineMaterial(args) {
    const text = args.join(' ').toLowerCase();
    
    if (text.includes('дерев') || text.includes('wooden')) return 'wooden';
    if (text.includes('камен') || text.includes('stone')) return 'stone';
    if (text.includes('желез') || text.includes('iron')) return 'iron';
    if (text.includes('золот') || text.includes('golden')) return 'golden';
    if (text.includes('алмаз') || text.includes('diamond')) return 'diamond';
    
    // По умолчанию деревянный
    return 'wooden';
  }

  _getMaterialItem(bot, material, count) {
    let itemName;
    
    switch(material) {
      case 'wooden':
        itemName = 'planks';
        break;
      case 'stone':
        itemName = 'cobblestone';
        break;
      case 'iron':
        itemName = 'iron_ingot';
        break;
      case 'golden':
        itemName = 'gold_ingot';
        break;
      case 'diamond':
        itemName = 'diamond';
        break;
      default:
        return null;
    }

    const item = bot.bot.inventory.items().find(i => 
      i.name === itemName || i.name.includes(itemName)
    );

    return (item && item.count >= count) ? item : null;
  }

  _getAvailableBot(manager) {
    const activeBots = manager.getActiveBots();
    return activeBots.find(bot => !bot.currentTask) || activeBots[0];
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
