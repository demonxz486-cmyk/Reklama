const { Telegraf, Markup } = require('telegraf');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Инициализация конфигурации
const BOT_TOKEN = process.env.BOT_TOKEN;
const PORT = process.env.PORT || 3000;
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://your-app-url.onrender.com';

if (!BOT_TOKEN) {
  console.error('Ошибка: Переменная окружения BOT_TOKEN не задана!');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

// Имитация базы данных (в реальном проекте используйте MongoDB/PostgreSQL)
let ads = [
  { id: 1, name: 'CryptoPulse', desc: 'Сигналы и аналитика крипторынка в реальном времени.', link: 't.me/cryptopulse', category: 'Финансы', price: 'Бесплатно', rating: 4.9, icon: '💰' },
  { id: 2, name: 'AI Image Gen', desc: 'Генерация изображений по текстовому описанию прямо в ТГ.', link: 't.me/ai_gen_bot', category: 'Нейросети', price: 'Premium', rating: 4.7, icon: '🎨' },
  { id: 3, name: 'TaskMaster', desc: 'Удобный таск-менеджер для командной работы.', link: 't.me/task_bot', category: 'Инструменты', price: 'Бесплатно', rating: 4.5, icon: '✅' }
];

// Команды бота
bot.start(async (ctx) => {
  try {
    await ctx.replyWithPhoto(
      'https://images.unsplash.com/photo-1614850523296-d8c1af93d400?q=80&w=1000&auto=format&fit=crop',
      {
        caption: `👋 *Привет, ${ctx.from.first_name}!*\n\nДобро пожаловать в *BotAds* — премиальную площадку для продвижения Telegram ботов.\n\n🚀 Ищите лучшие инструменты или продвигайте свои решения через наше Mini App.`,
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.webApp('🚀 Открыть Маркетплейс', WEBAPP_URL)],
          [Markup.button.callback('❓ Как это работает?', 'help')]
        ])
      }
    );
  } catch (err) {
    console.error('Ошибка в команде start:', err);
  }
});

bot.action('help', (ctx) => {
  ctx.reply('В BotAds вы можете:\n1. Просматривать каталог проверенных ботов.\n2. Размещать рекламу своего бота за внутреннюю валюту.\n3. Поднимать свои объявления в топ выдачи.', 
    Markup.inlineKeyboard([Markup.button.webApp('Начать', WEBAPP_URL)])
  );
});

// Обработка ошибок бота
bot.catch((err, ctx) => {
  console.error(`Ошибка Telegraf для ${ctx.updateType}:`, err);
});

// HTTP Сервер для Mini App и API
const server = http.createServer((req, res) => {
  // CORS заголовки
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/' || req.url === '/index.html') {
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Internal Server Error');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else if (req.url === '/api/ads' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(ads));
  } else if (req.url === '/api/ads' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const newAd = JSON.parse(body);
        if (!newAd.name || !newAd.link) throw new Error('Missing fields');
        
        const adEntry = {
          id: ads.length + 1,
          name: newAd.name,
          desc: newAd.desc || 'Без описания',
          link: newAd.link.replace('@', '').replace('https://t.me/', ''),
          category: newAd.category || 'Общее',
          price: 'На проверке',
          rating: 5.0,
          icon: '🤖'
        };
        
        ads.unshift(adEntry);
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, ad: adEntry }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Invalid data' }));
      }
    });
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// Запуск сервера на 0.0.0.0 для Render
server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Сервер запущен: http://0.0.0.0:${PORT}`);
  
  bot.launch().then(() => {
    console.log('🤖 Бот успешно запущен в режиме Long Polling');
  }).catch(err => {
    console.error('❌ Ошибка запуска бота:', err);
  });
});

// Graceful shutdown
process.once('SIGINT', () => { bot.stop('SIGINT'); server.close(); });
process.once('SIGTERM', () => { bot.stop('SIGTERM'); server.close(); });

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});