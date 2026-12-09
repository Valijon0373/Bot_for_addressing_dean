import { Telegraf, Markup } from 'telegraf';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import https from 'https';
import { run, getOne } from '../db/database.js';
import { FACULTIES, findFacultyByText } from '../faculties.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Memory store for user multi-step dialog state
const userState = {};

export const initBot = (token) => {
  if (!token || token === 'YOUR_TELEGRAM_BOT_TOKEN_HERE') {
    console.warn('⚠️ WARNING: Telegram BOT_TOKEN is not set in .env. Bot runner disabled until valid token is provided.');
    return null;
  }

  const bot = new Telegraf(token);

  const getSession = (ctx) => {
    const id = ctx.from.id;
    if (!userState[id]) {
      userState[id] = {
        step: 'AWAITING_FACULTY',
        data: {}
      };
    }
    return userState[id];
  };

  const sendFacultyMenu = async (ctx) => {
    const session = getSession(ctx);
    session.step = 'AWAITING_FACULTY';
    session.data = {};

    await ctx.reply(
      'Assalom alaykum! Dekanga Murojaat botiga xush kelibsiz!\nQaysi Fakultet dekaniga murojaat qilmoqchisiz?',
      Markup.keyboard(FACULTIES.map((f) => [f.name])).resize()
    );
  };

  // Helper: Download photo from Telegram server
  const downloadTelegramPhoto = async (botInstance, fileId) => {
    try {
      const fileUrl = await botInstance.telegram.getFileLink(fileId);
      const filename = `appeal_${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`;
      const localPath = path.join(uploadsDir, filename);

      return new Promise((resolve, reject) => {
        const fileStream = fs.createWriteStream(localPath);
        https.get(fileUrl.href, (response) => {
          response.pipe(fileStream);
          fileStream.on('finish', () => {
            fileStream.close();
            resolve(`/uploads/${filename}`);
          });
        }).on('error', (err) => {
          fs.unlink(localPath, () => {});
          reject(err);
        });
      });
    } catch (err) {
      console.error('Failed to download Telegram photo:', err);
      return null;
    }
  };

  const askPhoneStep = (ctx) => {
    return ctx.reply(
      'Telefon raqamingizni ulashing:',
      Markup.keyboard([
        [Markup.button.contactRequest('📱 Telefon raqamni ulashish')]
      ]).resize()
    );
  };

  // Finalize Appeal saving logic
  const finalizeAppeal = async (ctx, session, photoPath = null, telegramPhotoId = null) => {
    const trackingId = `#APP-${Math.floor(100000 + Math.random() * 900000)}`;
    const telegramId = String(ctx.from.id);
    const username = ctx.from.username || '';
    const fullName = `${session.data.last_name || ''} ${session.data.first_name || ''}`.trim() || ctx.from.first_name || '';

    try {
      await run(
        `INSERT INTO appeals
         (tracking_id, telegram_id, username, first_name, full_name, phone_number, is_anonymous, language, category, category_key, faculty, dean, group_name, text, photo_path, telegram_photo_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          trackingId,
          telegramId,
          username,
          session.data.first_name || ctx.from.first_name || '',
          fullName,
          session.data.phone_number || '',
          0,
          'uz',
          session.data.faculty || '',
          session.data.faculty_key || 'system',
          session.data.faculty || '',
          session.data.dean || '',
          session.data.group_name || '',
          session.data.text || '',
          photoPath,
          telegramPhotoId
        ]
      );

      const summary =
        `✅ Murojaatingiz qabul qilindi!\n\n` +
        `🆔 Murojaat raqami: ${trackingId}\n` +
        `🏛 Fakultet: ${session.data.faculty_short}\n` +
        `👨‍💼 Dekan: ${session.data.dean}\n` +
        `👤 F.I.Sh: ${fullName}\n` +
        `🎓 Guruh: ${session.data.group_name}\n` +
        `📞 Telefon: ${session.data.phone_number}\n` +
        `✍️ Murojaat: ${session.data.text}`;

      session.step = 'IDLE';
      session.data = {};

      await ctx.reply(
        summary,
        Markup.keyboard([['📝 Yangi murojaat yuborish']]).resize()
      );
    } catch (err) {
      console.error('Failed to save appeal:', err);
      await ctx.reply("❌ Murojaatni saqlashda xatolik yuz berdi. Qayta urinib ko'ring.");
    }
  };

  // Command /start & /restart
  bot.command(['start', 'restart'], async (ctx) => {
    await sendFacultyMenu(ctx);
  });

  // Handle Text & Keyboard buttons
  bot.on('text', async (ctx) => {
    const text = ctx.message.text.trim();
    const session = getSession(ctx);

    if (text === '📝 Yangi murojaat yuborish') {
      return sendFacultyMenu(ctx);
    }

    if (session.step === 'AWAITING_FACULTY' || session.step === 'IDLE') {
      const faculty = findFacultyByText(text);
      if (!faculty) {
        return sendFacultyMenu(ctx);
      }

      let deanName = faculty.dean;
      try {
        const dbDean = await getOne('SELECT name FROM admins WHERE faculty_key = ?', [faculty.key]);
        if (dbDean?.name) deanName = dbDean.name;
      } catch (err) {
        // Fallback to default dean name
      }

      session.data = {
        faculty: faculty.name,
        faculty_short: faculty.shortName,
        faculty_key: faculty.key,
        dean: deanName
      };
      session.step = 'AWAITING_LAST_NAME';

      await ctx.reply(
        `🏛 Fakultet: ${faculty.shortName}\n👨‍💼 Dekan: ${deanName}`,
        Markup.removeKeyboard()
      );

      return ctx.reply(
        `📝 ${deanName} ga Murojaat yo'llamoqdasiz...\n\nFamiliyangizni kiriting:`
      );
    }

    if (session.step === 'AWAITING_LAST_NAME') {
      session.data.last_name = text;
      session.step = 'AWAITING_FIRST_NAME';
      return ctx.reply('Ismingizni kiriting:');
    }

    if (session.step === 'AWAITING_FIRST_NAME') {
      session.data.first_name = text;
      session.step = 'AWAITING_GROUP';
      return ctx.reply('Guruhingizni kiriting (masalan: 111-guruh):');
    }

    if (session.step === 'AWAITING_GROUP') {
      session.data.group_name = text;
      session.step = 'AWAITING_PHONE';
      return askPhoneStep(ctx);
    }

    if (session.step === 'AWAITING_PHONE') {
      session.data.phone_number = text;
      session.step = 'AWAITING_TEXT';
      return ctx.reply('Murojaatingizni yozing:', Markup.removeKeyboard());
    }

    if (session.step === 'AWAITING_TEXT') {
      session.data.text = text;
      return finalizeAppeal(ctx, session, null, null);
    }
  });

  // Handle Contact button share
  bot.on('contact', async (ctx) => {
    const session = getSession(ctx);

    if (session.step === 'AWAITING_PHONE') {
      const phoneNumber = ctx.message.contact.phone_number;
      session.data.phone_number = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
      session.step = 'AWAITING_TEXT';
      return ctx.reply('Murojaatingizni yozing:', Markup.removeKeyboard());
    }
  });

  // Handle Photo upload during appeal text step
  bot.on('photo', async (ctx) => {
    const session = getSession(ctx);

    if (session.step === 'AWAITING_TEXT') {
      const photos = ctx.message.photo;
      const largestPhoto = photos[photos.length - 1];
      session.data.text = (ctx.message.caption || '').trim() || '[Rasm biriktirilgan]';

      await ctx.reply('⏳ Rasm yuklanmoqda...');
      const photoPath = await downloadTelegramPhoto(bot, largestPhoto.file_id);

      return finalizeAppeal(ctx, session, photoPath, largestPhoto.file_id);
    }
  });

  bot.launch().then(() => {
    console.log('🤖 Telegram Bot launched successfully and listening for messages!');
  }).catch((err) => {
    console.error('Error starting Telegram Bot:', err.message);
  });

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));

  return bot;
};
