import { BotManager } from './core/BotManager.js';
import { CommandHandler } from './modules/CommandHandler.js';
import { MiningModule } from './modules/MiningModule.js';
import { BuildModule } from './modules/BuildModule.js';
import { TradeModule } from './modules/TradeModule.js';
import { AICoordinator } from './ai/AICoordinator.js';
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
    await delay(2000);

    // Инициализируем модули
    logger.info('Загрузка модулей...');
    
    const commandHandler = new CommandHandler(botManager);
    const miningModule = new MiningModule(botManager);
    const buildModule = new BuildModule(botManager);
    const tradeModule = new TradeModule(botManager);
    const aiCoordinator = new AICoordinator(botManager);

    logger.success('Все модули загружены!');
    console.log('');
    logger.info('🎮 Боты готовы к работе! Напишите "помощь" в чате Minecraft');
    console.log('');

    // Обработка выхода
    process.on('SIGINT', async () => {
      console.log('');
      logger.info('Получен сигнал завершения...');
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
