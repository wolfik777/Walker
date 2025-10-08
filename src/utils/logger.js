import { config } from './config.js';

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

class Logger {
  constructor() {
    this.debugMode = config.debug;
  }

  _formatTime() {
    const now = new Date();
    return now.toLocaleTimeString('ru-RU');
  }

  _log(level, color, message, botName = null) {
    const time = this._formatTime();
    const prefix = botName ? `[${botName}]` : '';
    console.log(`${colors.dim}${time}${colors.reset} ${color}[${level}]${colors.reset} ${prefix} ${message}`);
  }

  info(message, botName = null) {
    this._log('INFO', colors.blue, message, botName);
  }

  success(message, botName = null) {
    this._log('OK', colors.green, message, botName);
  }

  warn(message, botName = null) {
    this._log('WARN', colors.yellow, message, botName);
  }

  error(message, botName = null) {
    this._log('ERROR', colors.red, message, botName);
  }

  debug(message, botName = null) {
    if (this.debugMode) {
      this._log('DEBUG', colors.magenta, message, botName);
    }
  }

  bot(message, botName) {
    this._log('BOT', colors.cyan, message, botName);
  }
}

export const logger = new Logger();


