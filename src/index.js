import { BotManager } from './core/BotManager.js';
import { CommandHandler } from './modules/CommandHandler.js';
import { MiningModule } from './modules/MiningModule.js';
import { BuildModule } from './modules/BuildModule.js';
import { TradeModule } from './modules/TradeModule.js';
import { CraftingModule } from './modules/CraftingModule.js';
import { GeminiAI } from './ai/GeminiAI.js';
import { WebServer } from './web/WebServer.js';
import { logger } from './utils/logger.js';
import { config } from './utils/config.js';

// ASCII арт логотип
const logo = `
╦ ╦┌─┐┬  ┬┌─┌─┐┬─┐
║║║├─┤│  ├┴┐├┤ ├┬┘
╚╩╝┴ ┴┴─┘┴ ┴└─┘┴└─
Minecraft AI Bots v1.0
`;

async function main() {
  console.clear();
  console.log('\x1b[36m' + logo + '\x1b[0m');
  
  logger.info('Запуск системы ботов...');
  logger.info(`Сервер: ${config.server.host}:${config.server.port}`);
  logger.info(`Боты: ${config.bots.names.join(', ')}`);
  logger.info(`AI: ${config.ai.enabled ? 'Включен' : 'Выключен'}`);
  console.log('');

  try {
    // Создаём менеджер ботов
    const botManager = new BotManager();

    // Подключаем ботов
    await botManager.createBots();

    // Небольшая задержка для стабилизации
    await delay(3000);

    // Инициализируем модули
    logger.info('Загрузка модулей...');
    
    const commandHandler = new CommandHandler(botManager);
    const miningModule = new MiningModule(botManager);
    const buildModule = new BuildModule(botManager);
    const tradeModule = new TradeModule(botManager);
    const craftingModule = new CraftingModule(botManager);
    const geminiAI = new GeminiAI(botManager);

    logger.success('Все модули загружены!');
    console.log('');

    // Запускаем веб-сервер
    let webServer = null;
    if (config.web.enabled) {
      webServer = new WebServer(botManager, config.web.port);
      webServer.start();
      console.log('');
    }

    logger.info('🎮 Боты готовы к работе! Напишите "помощь" в чате Minecraft');
    if (config.web.enabled) {
      logger.info(`🌐 Откройте http://localhost:${config.web.port} для веб-управления`);
    }
    console.log('');

    // Обработка выхода
    process.on('SIGINT', async () => {
      console.log('');
      logger.info('Получен сигнал завершения...');
      if (webServer) webServer.stop();
      await botManager.disconnectAll();
      logger.success('Все боты отключены. До свидания!');
      process.exit(0);
    });

    // Держим процесс активным
    await new Promise(() => {});

  } catch (error) {
    logger.error(`Критическая ошибка: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Запуск
main().catch(error => {
  logger.error(`Необработанная ошибка: ${error.message}`);
  console.error(error);
  process.exit(1);
});
