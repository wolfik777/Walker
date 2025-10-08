import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { logger } from '../utils/logger.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class WebServer {
  constructor(botManager, port = 3000) {
    this.botManager = botManager;
    this.port = port;
    this.app = express();
    this.server = createServer(this.app);
    this.io = new Server(this.server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
  }

  setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.static(path.join(__dirname, '../../public')));
  }

  setupRoutes() {
    // API endpoints
    this.app.get('/api/status', (req, res) => {
      const status = this.botManager.getStatusReport();
      res.json(status);
    });

    this.app.get('/api/bots', (req, res) => {
      const bots = this.botManager.getAllBots().map(bot => ({
        name: bot.name,
        ready: bot.ready,
        status: bot.getStatus(),
        health: bot.getHealth(),
        food: bot.getFood(),
        position: bot.getPosition(),
        inventory: bot.getInventory()
      }));
      res.json(bots);
    });

    this.app.post('/api/command', async (req, res) => {
      const { command, args = [] } = req.body;
      
      try {
        await this.botManager.executeCommand(command, args, 'WebUI');
        res.json({ success: true, message: 'Команда выполнена' });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    this.app.get('/api/commands', (req, res) => {
      const commands = Array.from(this.botManager.commandHandlers.keys());
      res.json(commands);
    });

    // Главная страница
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '../../public/index.html'));
    });
  }

  setupWebSocket() {
    this.io.on('connection', (socket) => {
      logger.info('🌐 Веб-клиент подключен');

      // Отправляем начальный статус
      socket.emit('status', this.botManager.getStatusReport());

      // Обработка команд через WebSocket
      socket.on('command', async (data) => {
        try {
          await this.botManager.executeCommand(data.command, data.args || [], 'WebUI');
          socket.emit('commandResult', { success: true });
        } catch (error) {
          socket.emit('commandResult', { success: false, error: error.message });
        }
      });

      socket.on('disconnect', () => {
        logger.info('🌐 Веб-клиент отключен');
      });
    });

    // Периодически отправляем обновления
    setInterval(() => {
      this.io.emit('status', this.botManager.getStatusReport());
    }, 2000);
  }

  start() {
    this.server.listen(this.port, () => {
      logger.success(`🌐 Веб-интерфейс: http://localhost:${this.port}`);
    });
  }

  stop() {
    this.server.close();
    logger.info('Веб-сервер остановлен');
  }
}


