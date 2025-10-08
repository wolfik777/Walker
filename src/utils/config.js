import dotenv from 'dotenv';
dotenv.config();

export const config = {
  server: {
    host: process.env.SERVER_HOST || '127.0.0.1',
    port: parseInt(process.env.SERVER_PORT) || 25565,
    version: process.env.SERVER_VERSION || '1.21'
  },
  bots: {
    names: process.env.BOT_NAMES ? process.env.BOT_NAMES.split(',').map(n => n.trim()) : ['Bot1', 'Bot2', 'Bot3']
  },
  ai: {
    enabled: process.env.AI_ENABLED === 'true',
    apiKey: process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || '',
    model: process.env.AI_MODEL || 'gemini-pro'
  },
  web: {
    enabled: process.env.WEB_ENABLED !== 'false',
    port: parseInt(process.env.WEB_PORT) || 3000
  },
  debug: process.env.DEBUG === 'true'
};
