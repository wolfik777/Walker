import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

export class AICoordinator {
  constructor(botManager) {
    this.botManager = botManager;
    this.enabled = config.ai.enabled;
    this.apiKey = config.ai.apiKey;
    this.model = config.ai.model || 'gemini-pro';
    this.conversationHistory = [];
    this.genAI = null;
    this.chat = null;

    if (this.enabled && !this.apiKey) {
      logger.warn('AI включен, но API ключ не указан. AI функции недоступны.');
      this.enabled = false;
    }

    if (this.enabled) {
      try {
        this.genAI = new GoogleGenerativeAI(this.apiKey);
        const model = this.genAI.getGenerativeModel({ model: this.model });
        this.chat = model.startChat({
          history: [],
          generationConfig: {
            maxOutputTokens: 500,
            temperature: 0.7,
          },
        });
        logger.success('Gemini AI координатор активирован');
        this.setupAICommands();
      } catch (error) {
        logger.error(`Ошибка инициализации Gemini AI: ${error.message}`);
        this.enabled = false;
      }
    }
  }

  setupAICommands() {
    this.botManager.registerCommandHandler('ai', this.handleAICommand.bind(this));
    this.botManager.registerCommandHandler('помоги', this.handleAICommand.bind(this));
  }

  async handleAICommand(manager, args, username) {
    if (!this.enabled) {
      manager.broadcastChat('❌ AI функции отключены. Добавьте OPENAI_API_KEY в .env');
      return;
    }

    const query = args.join(' ');
    if (!query) {
      manager.broadcastChat('❌ Использование: ai [вопрос/команда]');
      return;
    }

    logger.info(`AI запрос от ${username}: ${query}`);
    manager.broadcastChat('🤔 Думаю...');

    try {
      const response = await this.processAIRequest(query, username);
      
      // Разбиваем длинный ответ на части
      const messages = this._splitMessage(response, 100);
      for (const msg of messages) {
        manager.broadcastChat(`🤖 ${msg}`);
        await this._delay(500);
      }

      // Выполняем команды если AI их предложил
      await this._executeAICommands(response, manager, username);

    } catch (error) {
      logger.error(`Ошибка AI: ${error.message}`);
      manager.broadcastChat('❌ Ошибка обработки AI запроса');
    }
  }

  async processAIRequest(query, username) {
    // Собираем контекст о ботах
    const botsStatus = this.botManager.getStatusReport();
    const context = this._buildContext(botsStatus, username);

    // Формируем промпт
    const systemPrompt = `Ты - AI координатор для ботов в Minecraft. 
Твоя задача - анализировать ситуацию и давать команды ботам.

Доступные команды:
- "идите за мной" - боты следуют за игроком
- "стоп" - остановить ботов
- "копай [дерево/камень/уголь/железо]" - добыча ресурсов
- "строй [дом/стену/башню]" - строительство
- "передай [бот] [предмет]" - обмен предметами
- "статус" - показать состояние ботов
- "инвентарь" - показать инвентарь

Текущая ситуация:
${context}

Отвечай кратко и по делу. Если нужно выполнить команду, включи её в ответ в формате [КОМАНДА: текст_команды]`;

    const userMessage = `${username} спрашивает: ${query}`;

    // Здесь должен быть реальный API вызов к OpenAI/Claude
    // Для демонстрации возвращаем mock ответ
    return this._mockAIResponse(query, botsStatus);
  }

  _buildContext(botsStatus, username) {
    let context = `Активных ботов: ${botsStatus.active}/${botsStatus.total}\n`;
    
    botsStatus.bots.forEach(bot => {
      if (bot.health > 0) {
        context += `- ${bot.name}: ${bot.status}, здоровье ${bot.health.toFixed(1)}, еда ${bot.food}\n`;
      }
    });

    return context;
  }

  _mockAIResponse(query, botsStatus) {
    const lowerQuery = query.toLowerCase();

    // Простая логика для демонстрации
    if (lowerQuery.includes('построй') || lowerQuery.includes('дом')) {
      return 'Хорошо, отправляю бота строить дом. [КОМАНДА: строй дом]';
    }

    if (lowerQuery.includes('добудь') || lowerQuery.includes('дерев')) {
      return 'Отправляю бота рубить деревья. [КОМАНДА: копай дерево]';
    }

    if (lowerQuery.includes('камень') || lowerQuery.includes('камн')) {
      return 'Отправляю бота добывать камень. [КОМАНДА: копай камень]';
    }

    if (lowerQuery.includes('статус') || lowerQuery.includes('как дела')) {
      const active = botsStatus.active;
      const busy = botsStatus.bots.filter(b => b.status.includes('Занят')).length;
      return `У меня ${active} активных ботов, ${busy} из них заняты работой. Все готовы к командам!`;
    }

    if (lowerQuery.includes('помоги') || lowerQuery.includes('что делать')) {
      return 'Я могу помочь управлять ботами. Попробуй: "построй дом", "добудь дерево", "покажи статус"';
    }

    return `Понял запрос: "${query}". Для полноценной работы AI нужен API ключ OpenAI. Пока работаю в демо-режиме.`;
  }

  async _executeAICommands(response, manager, username) {
    // Ищем команды в формате [КОМАНДА: текст]
    const commandRegex = /\[КОМАНДА:\s*(.+?)\]/g;
    const matches = [...response.matchAll(commandRegex)];

    for (const match of matches) {
      const command = match[1].trim();
      logger.info(`AI выполняет команду: ${command}`);
      
      await this._delay(1000);
      
      // Имитируем выполнение команды через чат
      const commandParts = command.split(' ');
      const mainCommand = commandParts.slice(0, 2).join(' ');
      const args = commandParts.slice(2);

      // Находим обработчик команды
      for (const [cmd, handler] of manager.commandHandlers) {
        if (mainCommand.toLowerCase().includes(cmd.toLowerCase())) {
          await handler(manager, args, username);
          break;
        }
      }
    }
  }

  _splitMessage(message, maxLength) {
    const words = message.split(' ');
    const messages = [];
    let current = '';

    for (const word of words) {
      if ((current + word).length > maxLength) {
        messages.push(current.trim());
        current = word + ' ';
      } else {
        current += word + ' ';
      }
    }

    if (current.trim()) {
      messages.push(current.trim());
    }

    return messages;
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Метод для реального API вызова (требует установки openai пакета)
  async _callOpenAI(systemPrompt, userMessage) {
    // Раскомментируйте когда установите openai пакет:
    /*
    const { OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: this.apiKey });

    const completion = await openai.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...this.conversationHistory,
        { role: 'user', content: userMessage }
      ],
      max_tokens: 200,
      temperature: 0.7
    });

    const response = completion.choices[0].message.content;
    
    // Сохраняем в историю
    this.conversationHistory.push(
      { role: 'user', content: userMessage },
      { role: 'assistant', content: response }
    );

    // Ограничиваем историю
    if (this.conversationHistory.length > 10) {
      this.conversationHistory = this.conversationHistory.slice(-10);
    }

    return response;
    */
    
    throw new Error('OpenAI API не настроен');
  }
}
