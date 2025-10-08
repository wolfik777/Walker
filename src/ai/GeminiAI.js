import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

export class GeminiAI {
  constructor(botManager) {
    this.botManager = botManager;
    this.enabled = config.ai.enabled;
    this.apiKey = config.ai.apiKey;
    this.conversationHistory = [];
    this.genAI = null;
    this.model = null;

    if (this.enabled && this.apiKey) {
      try {
        this.genAI = new GoogleGenerativeAI(this.apiKey);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
        logger.success('🤖 Gemini AI активирован!');
        this.setupCommands();
      } catch (error) {
        logger.error(`Ошибка Gemini AI: ${error.message}`);
        this.enabled = false;
      }
    } else if (this.enabled) {
      logger.warn('AI включен, но ключ не указан');
      this.enabled = false;
    }
  }

  setupCommands() {
    this.botManager.registerCommandHandler('ai', this.handleAI.bind(this));
    this.botManager.registerCommandHandler('помоги', this.handleAI.bind(this));
    this.botManager.registerCommandHandler('спроси', this.handleAI.bind(this));
  }

  async handleAI(manager, args, username) {
    if (!this.enabled) {
      manager.broadcastChat('❌ AI отключен. Добавьте GEMINI_API_KEY в .env');
      return;
    }

    const query = args.join(' ');
    if (!query) {
      manager.broadcastChat('💡 Использование: ai [вопрос]');
      return;
    }

    logger.info(`AI запрос от ${username}: ${query}`);
    manager.broadcastChat('🤔 Думаю...');

    try {
      const response = await this.askGemini(query, username);
      
      // Разбиваем на части если длинный
      const parts = this._splitMessage(response, 100);
      for (const part of parts) {
        manager.broadcastChat(`🤖 ${part}`);
        await this._delay(500);
      }

      // Выполняем команды если AI их предложил
      await this._executeCommands(response, manager, username);

    } catch (error) {
      logger.error(`Ошибка AI: ${error.message}`);
      manager.broadcastChat('❌ Ошибка обработки запроса');
    }
  }

  async askGemini(query, username) {
    const context = this._buildContext(username);
    
    const prompt = `Ты - AI помощник для управления ботами в Minecraft.

${context}

Доступные команды:
- "идите за мной" - боты следуют
- "стоп" - остановить
- "копай [дерево/камень/уголь/железо]" - добыча
- "строй [дом/стену/башню]" - строительство
- "передай [бот] [предмет]" - обмен
- "статус" - состояние
- "инвентарь" - показать предметы

Если нужно выполнить команду, добавь [КОМАНДА: текст]

Вопрос игрока ${username}: ${query}

Отвечай кратко и по делу на русском языке.`;

    const result = await this.model.generateContent(prompt);
    const response = result.response;
    return response.text();
  }

  _buildContext(username) {
    const status = this.botManager.getStatusReport();
    let context = `Активных ботов: ${status.active}/${status.total}\n`;
    
    status.bots.forEach(bot => {
      if (bot.health > 0) {
        const inv = bot.position ? `на (${Math.floor(bot.position.x)}, ${Math.floor(bot.position.y)}, ${Math.floor(bot.position.z)})` : '';
        context += `- ${bot.name}: ${bot.status}, HP ${bot.health.toFixed(1)} ${inv}\n`;
      }
    });

    return context;
  }

  async _executeCommands(response, manager, username) {
    const commandRegex = /\[КОМАНДА:\s*(.+?)\]/g;
    const matches = [...response.matchAll(commandRegex)];

    for (const match of matches) {
      const command = match[1].trim();
      logger.info(`AI выполняет: ${command}`);
      
      await this._delay(1000);
      
      // Парсим команду
      const parts = command.toLowerCase().split(' ');
      
      // Ищем подходящий обработчик
      for (const [cmd, handler] of manager.commandHandlers) {
        if (command.toLowerCase().includes(cmd.toLowerCase())) {
          const args = parts.filter(p => !cmd.toLowerCase().includes(p));
          await handler(manager, args, username);
          break;
        }
      }
    }
  }

  _splitMessage(message, maxLength) {
    if (message.length <= maxLength) return [message];
    
    const words = message.split(' ');
    const parts = [];
    let current = '';

    for (const word of words) {
      if ((current + word).length > maxLength) {
        if (current) parts.push(current.trim());
        current = word + ' ';
      } else {
        current += word + ' ';
      }
    }

    if (current.trim()) parts.push(current.trim());
    return parts;
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}


