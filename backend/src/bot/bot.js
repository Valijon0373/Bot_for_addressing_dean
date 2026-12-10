import { Telegraf, Markup } from 'telegraf';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import https from 'https';
import { run, getOne, query } from '../db/database.js';
import { getLiveFaculties, findFacultyByText } from '../faculties.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const BTN = {
  SEND_APPEAL: '📝 Murojaat yuborish',
  CHECK_STATUS: '🔍 Murojaat holati',
  MY_APPEALS: '📋 Mening murojaatlarim',
  CONTACT: '📞 Bog‘lanish',
  ABOUT: 'ℹ️ Bot haqida',
  CHANGE_FACULTY: '🔄 Fakultetni o‘zgartirish',
  BACK: '⬅️ Orqaga',
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const formatStatus = (status) => {
  switch (status) {
    case 'Yangi':
      return '🔵 Yangi';
    case 'Jarayonda':
      return '🟡 Jarayonda';
    case 'Bajarildi':
      return '🟢 Bajarildi';
    case 'Rad etildi':
      return '🔴 Rad etildi';
    default:
      return status || '🔵 Yangi';
  }
};

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const normalizeTrackingId = (raw) => {
  const cleaned = (raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (/^\d{4,10}$/.test(cleaned)) {
    return `#APP-${cleaned}`;
  }
  if (/^APP-\d{4,10}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return cleaned;
};

const normalizeButtonText = (text = '') =>
  text.trim().replace(/['‘’`]/g, "'").toLowerCase();

const isButtonMatch = (text, target) => {
  const normText = normalizeButtonText(text);
  const normTarget = normalizeButtonText(target);
  const plainTarget = normTarget.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  return normText === normTarget || normText === plainTarget;
};

// Memory store for user multi-step dialog state
const userState = {};

export const initBot = (token) => {
  if (!token || token === 'YOUR_TELEGRAM_BOT_TOKEN_HERE') {
    console.warn('⚠️ WARNING: Telegram BOT_TOKEN is not set in .env. Bot runner disabled until valid token is provided.');
    return null;
  }

  const bot = new Telegraf(token);

  bot.catch((err) => {
    console.error('Telegram bot error:', err);
  });

  const getSession = (ctx) => {
    const id = ctx.from.id;
    if (!userState[id]) {
      userState[id] = {
        step: 'MAIN_MENU',
        data: {}
      };
    }
    return userState[id];
  };

  const mainMenuKeyboard = () =>
    Markup.keyboard([
      [BTN.SEND_APPEAL, BTN.CHECK_STATUS],
      [BTN.MY_APPEALS, BTN.CONTACT],
      [BTN.ABOUT],
    ]).resize();

  const backKeyboard = () => Markup.keyboard([[BTN.BACK]]).resize();

  const getRegisteredUser = async (telegramId) => {
    return getOne('SELECT * FROM bot_users WHERE telegram_id = ?', [String(telegramId)]);
  };

  const saveRegisteredUser = async ({ telegramId, username, firstName, lastName, groupName, phoneNumber }) => {
    const fullName = `${lastName || ''} ${firstName || ''}`.trim();
    const existing = await getRegisteredUser(telegramId);

    if (existing) {
      await run(
        `UPDATE bot_users
         SET username = ?, first_name = ?, last_name = ?, full_name = ?, group_name = ?, phone_number = ?, updated_at = CURRENT_TIMESTAMP
         WHERE telegram_id = ?`,
        [username || '', firstName || '', lastName || '', fullName, groupName || '', phoneNumber || '', String(telegramId)]
      );
    } else {
      await run(
        `INSERT INTO bot_users (telegram_id, username, first_name, last_name, full_name, group_name, phone_number)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [String(telegramId), username || '', firstName || '', lastName || '', fullName, groupName || '', phoneNumber || '']
      );
    }

    return getRegisteredUser(telegramId);
  };

  const sendMainMenu = async (ctx, prefix = '') => {
    const session = getSession(ctx);
    session.step = 'MAIN_MENU';
    session.data = {};

    const body =
      `🎓 <b>Dekanga murojaat</b>\n` +
      `<i>Urganch davlat pedagogika instituti</i>\n\n` +
      `Assalomu alaykum! Botimizga xush kelibsiz. Kerakli bo‘limni tanlang.`;

    const message = prefix ? `${prefix}\n\n${body}` : body;

    return ctx.reply(message, {
      parse_mode: 'HTML',
      ...mainMenuKeyboard(),
    });
  };

  const startRegistration = async (ctx, isUpdating = false) => {
    const session = getSession(ctx);
    session.step = 'REG_LAST_NAME';
    session.data = { isUpdating };

    const intro = isUpdating
      ? `✏️ <b>Profil ma’lumotlarini yangilash</b>\n\n👤 Familiyangizni kiriting:`
      : `🎓 <b>Dekanga murojaat</b>\n` +
        `<i>Urganch davlat pedagogika instituti</i>\n\n` +
        `Assalomu alaykum! Botdan foydalanish uchun avval ro‘yxatdan o‘ting.\n\n` +
        `👤 Familiyangizni kiriting:`;

    return ctx.reply(intro, {
      parse_mode: 'HTML',
      ...(isUpdating ? backKeyboard() : Markup.removeKeyboard()),
    });
  };

  const askPhoneStep = (ctx, isUpdating = false) => {
    const rows = [[Markup.button.contactRequest('📱 Telefon raqamni ulashish')]];
    if (isUpdating) {
      rows.push([BTN.BACK]);
    }
    return ctx.reply(
      '📱 Telefon raqamingizni ulashing:',
      Markup.keyboard(rows).resize()
    );
  };

  const facultyInlineKeyboard = async () => {
    const faculties = await getLiveFaculties(query);
    const rows = [];
    for (let i = 0; i < faculties.length; i += 2) {
      const pair = faculties.slice(i, i + 2).map((f) =>
        Markup.button.callback(f.name, `faculty:${f.key}`)
      );
      rows.push(pair);
    }
    return Markup.inlineKeyboard(rows);
  };

  const sendFacultyMenu = async (ctx) => {
    const session = getSession(ctx);
    session.step = 'AWAITING_FACULTY';
    session.data = {};

    return ctx.reply(
      'Qaysi fakultet dekaniga murojaat qilmoqchisiz?',
      await facultyInlineKeyboard()
    );
  };

  const selectFacultyAndPromptText = async (ctx, faculty) => {
    const session = getSession(ctx);
    let deanName = faculty.dean;
    let facultyName = faculty.name;
    try {
      const dbDean = await getOne('SELECT name, faculty_name FROM admins WHERE faculty_key = ?', [faculty.key]);
      if (dbDean?.name) deanName = dbDean.name;
      if (dbDean?.faculty_name) facultyName = dbDean.faculty_name;
    } catch (err) {
      // Fallback to provided faculty object
    }

    session.data = {
      faculty: facultyName,
      faculty_short: faculty.shortName,
      faculty_key: faculty.key,
      dean: deanName
    };
    session.step = 'AWAITING_TEXT';

    return ctx.reply(
      `Fakultet: <b>${escapeHtml(facultyName)}</b>\n` +
      `👨‍💼 Dekan: <b>${escapeHtml(deanName)}</b>\n\n` +
      `✍️ Murojaatingizni yozing (xohlasangiz rasm ham biriktirishingiz mumkin):`,
      {
        parse_mode: 'HTML',
        ...backKeyboard(),
      }
    );
  };

  const handleMyAppeals = async (ctx) => {
    const telegramId = String(ctx.from.id);
    const appeals = await query(
      'SELECT id, tracking_id, faculty, dean, text, status, created_at FROM appeals WHERE telegram_id = ? ORDER BY created_at DESC LIMIT 10',
      [telegramId]
    );

    if (!appeals || appeals.length === 0) {
      return ctx.reply(
        '📋 Sizda hozircha yuborilgan murojaatlar mavjud emas.\n\nYangi murojaat yuborish uchun «📝 Murojaat yuborish» tugmasini bosing.',
        mainMenuKeyboard()
      );
    }

    const lines = appeals.map((item, idx) => {
      const preview = item.text && item.text.length > 60
        ? `${item.text.slice(0, 60)}...`
        : (item.text || '');
      return (
        `${idx + 1}. <code>${escapeHtml(item.tracking_id)}</code> — ${formatStatus(item.status)}\n` +
        `   ${escapeHtml(item.faculty || '-')} • ${formatDate(item.created_at)}\n` +
        `   <i>${escapeHtml(preview)}</i>`
      );
    });

    const msg =
      `📋 <b>Mening murojaatlarim</b> (so‘nggi ${appeals.length} ta):\n\n` +
      lines.join('\n\n') +
      `\n\nBatafsil ma’lumot va javoblarni ko‘rish uchun «🔍 Murojaat holati» bo‘limidan murojaat raqamini kiriting.`;

    return ctx.reply(msg, {
      parse_mode: 'HTML',
      ...mainMenuKeyboard(),
    });
  };

  const handleContact = async (ctx) => {
    const faculties = await getLiveFaculties(query);

    const facultyList = faculties.map(
      (f) => `• <b>${escapeHtml(f.name)}</b> — ${escapeHtml(f.dean)}`
    ).join('\n');

    const msg =
      `📞 <b>Bog‘lanish</b>\n\n` +
      `🎓 <b>Urganch davlat pedagogika instituti</b>\n` +
      `🌐 Rasmiy veb-sayt: https://urspi.uz\n\n` +
      `<b>Fakultetlar va dekanlar:</b>\n${facultyList}\n\n` +
      `Murojaat yuborish uchun «📝 Murojaat yuborish» tugmasidan foydalaning.`;

    return ctx.reply(msg, {
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...mainMenuKeyboard(),
    });
  };

  const handleAbout = async (ctx, user) => {
    const msg =
      `ℹ️ <b>Bot haqida</b>\n\n` +
      `🎓 <b>Dekanga murojaat</b> — Urganch davlat pedagogika instituti talabalari va fuqarolari uchun fakultet dekanlariga tezkor murojaat yuborish boti.\n\n` +
      `<b>Imkoniyatlar:</b>\n` +
      `• Fakultet dekaniga matn yoki rasm ko‘rinishida murojaat yuborish\n` +
      `• Murojaat raqami orqali ko‘rib chiqish holatini tekshirish\n` +
      `• Yuborilgan murojaatlar tarixini kuzatish\n` +
      `• Dekan javoblarini Telegram orqali tezkor qabul qilish\n\n` +
      `👤 <b>Sizning profilingiz:</b>\n` +
      `• F.I.Sh: ${escapeHtml(user?.full_name || '-')}\n` +
      `• Guruh: ${escapeHtml(user?.group_name || '-')}\n` +
      `• Telefon: ${escapeHtml(user?.phone_number || '-')}\n\n` +
      `Ma’lumotlaringizni yangilash uchun /register buyrug‘ini yuboring.`;

    return ctx.reply(msg, {
      parse_mode: 'HTML',
      ...mainMenuKeyboard(),
    });
  };

  const handleCheckStatusLookup = async (ctx, rawInput) => {
    const trackingId = normalizeTrackingId(rawInput);
    const telegramId = String(ctx.from.id);

    const appeal = await getOne(
      'SELECT * FROM appeals WHERE UPPER(tracking_id) = ? AND telegram_id = ?',
      [trackingId, telegramId]
    );

    if (!appeal) {
      return ctx.reply(
        `❌ <code>${escapeHtml(trackingId)}</code> raqamli murojaat topilmadi.\nRaqamni tekshirib qayta kiriting yoki «⬅️ Orqaga» tugmasini bosing.`,
        {
          parse_mode: 'HTML',
          ...backKeyboard(),
        }
      );
    }

    const replies = await query(
      'SELECT admin_username, message, created_at FROM replies WHERE appeal_id = ? ORDER BY created_at ASC',
      [appeal.id]
    );

    let msg =
      `🔍 <b>Murojaat holati</b>\n\n` +
      `🆔 Raqam: <code>${escapeHtml(appeal.tracking_id)}</code>\n` +
      `📌 Holati: <b>${formatStatus(appeal.status)}</b>\n` +
      `Fakultet: ${escapeHtml(appeal.faculty || '-')}\n` +
      `👨‍💼 Dekan: ${escapeHtml(appeal.dean || '-')}\n` +
      `📅 Sana: ${formatDate(appeal.created_at)}\n` +
      `✍️ Murojaat: ${escapeHtml(appeal.text || '-')}`;

    if (appeal.admin_notes) {
      msg += `\n\n🗒 <b>Izoh:</b> ${escapeHtml(appeal.admin_notes)}`;
    }

    if (replies && replies.length > 0) {
      const formattedReplies = replies
        .map((r) => `• ${escapeHtml(r.message)} <i>(${formatDate(r.created_at)})</i>`)
        .join('\n');
      msg += `\n\n💬 <b>Javoblar:</b>\n${formattedReplies}`;
    }

    const session = getSession(ctx);
    session.step = 'MAIN_MENU';
    session.data = {};

    return ctx.reply(msg, {
      parse_mode: 'HTML',
      ...mainMenuKeyboard(),
    });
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

  const promptAppealConfirmation = async (ctx, session, user) => {
    session.step = 'AWAITING_CONFIRMATION';
    const fullName = user?.full_name || ctx.from.first_name || '';
    const photoLine = session.data.telegramPhotoId ? '\n📎 Rasm: Biriktirilgan' : '';

    const preview =
      `📋 <b>Murojaatingiz ma’lumotlari:</b>\n\n` +
      `Fakultet: ${escapeHtml(session.data.faculty)}\n` +
      `👨‍💼 Dekan: ${escapeHtml(session.data.dean)}\n` +
      `👤 F.I.Sh: ${escapeHtml(fullName)}\n` +
      `🎓 Guruh: ${escapeHtml(user?.group_name || '-')}\n` +
      `📞 Telefon: ${escapeHtml(user?.phone_number || '-')}\n` +
      `✍️ Murojaat: ${escapeHtml(session.data.text)}` +
      photoLine +
      `\n\n❓ <b>Murojaatingiz to‘g‘ri ekanini tasdiqlaysizmi?</b>`;

    return ctx.reply(preview, {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [
          Markup.button.callback('✅ Ha, to‘g‘ri', 'appeal_confirm:yes'),
          Markup.button.callback('❌ Yo‘q, tahrirlash', 'appeal_confirm:no'),
        ],
      ]),
    });
  };

  const promptEditAppeal = async (ctx, session) => {
    session.step = 'AWAITING_TEXT';
    session.data.text = '';
    session.data.telegramPhotoId = null;

    return ctx.reply(
      `✏️ <b>Murojaatni tahrirlash</b>\n\n` +
      `Fakultet: <b>${escapeHtml(session.data.faculty)}</b>\n` +
      `👨‍💼 Dekan: <b>${escapeHtml(session.data.dean)}</b>\n\n` +
      `✍️ Murojaatingizni qaytadan yozing (xohlasangiz rasm ham biriktirishingiz mumkin):`,
      {
        parse_mode: 'HTML',
        ...Markup.keyboard([[BTN.CHANGE_FACULTY], [BTN.BACK]]).resize(),
      }
    );
  };

  const submitConfirmedAppeal = async (ctx, session, user) => {
    let photoPath = null;
    const telegramPhotoId = session.data.telegramPhotoId || null;

    if (telegramPhotoId) {
      await ctx.reply('⏳ Rasm yuklanmoqda...');
      photoPath = await downloadTelegramPhoto(bot, telegramPhotoId);
    }

    return finalizeAppeal(ctx, session, user, photoPath, telegramPhotoId);
  };

  // Finalize Appeal saving logic
  const finalizeAppeal = async (ctx, session, user, photoPath = null, telegramPhotoId = null) => {
    const trackingId = `#APP-${Math.floor(100000 + Math.random() * 900000)}`;
    const telegramId = String(ctx.from.id);
    const username = ctx.from.username || user?.username || '';
    const fullName = user?.full_name || ctx.from.first_name || '';

    try {
      await run(
        `INSERT INTO appeals
         (tracking_id, telegram_id, username, first_name, full_name, phone_number, is_anonymous, language, category, category_key, faculty, dean, group_name, text, photo_path, telegram_photo_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          trackingId,
          telegramId,
          username,
          user?.first_name || ctx.from.first_name || '',
          fullName,
          user?.phone_number || '',
          0,
          'uz',
          session.data.faculty || '',
          session.data.faculty_key || 'system',
          session.data.faculty || '',
          session.data.dean || '',
          user?.group_name || '',
          session.data.text || '',
          photoPath,
          telegramPhotoId
        ]
      );

      const summary =
        `✅ <b>Murojaatingiz qabul qilindi!</b>\n\n` +
        `🆔 Murojaat raqami: <code>${trackingId}</code>\n` +
        `Fakultet: ${escapeHtml(session.data.faculty)}\n` +
        `👨‍💼 Dekan: ${escapeHtml(session.data.dean)}\n` +
        `👤 F.I.Sh: ${escapeHtml(fullName)}\n` +
        `🎓 Guruh: ${escapeHtml(user?.group_name || '-')}\n` +
        `📞 Telefon: ${escapeHtml(user?.phone_number || '-')}\n` +
        `✍️ Murojaat: ${escapeHtml(session.data.text)}`;

      session.step = 'MAIN_MENU';
      session.data = {};

      await ctx.reply(summary, {
        parse_mode: 'HTML',
        ...mainMenuKeyboard(),
      });
    } catch (err) {
      console.error('Failed to save appeal:', err);
      await ctx.reply("❌ Murojaatni saqlashda xatolik yuz berdi. Qayta urinib ko'ring.", mainMenuKeyboard());
    }
  };

  const completeRegistration = async (ctx, session, phoneNumber) => {
    try {
      await saveRegisteredUser({
        telegramId: ctx.from.id,
        username: ctx.from.username || '',
        firstName: session.data.first_name,
        lastName: session.data.last_name,
        groupName: session.data.group_name,
        phoneNumber,
      });

      const successPrefix = session.data.isUpdating
        ? '✅ Profil ma’lumotlaringiz yangilandi!'
        : '✅ Ro‘yxatdan muvaffaqiyatli o‘tdingiz!';

      return sendMainMenu(ctx, successPrefix);
    } catch (err) {
      console.error('Failed to save registered user:', err);
      return ctx.reply("❌ Ro‘yxatdan o‘tishda xatolik yuz berdi. /start bosib qayta urinib ko'ring.");
    }
  };

  // Command /start & /restart
  bot.command(['start', 'restart'], async (ctx) => {
    const user = await getRegisteredUser(ctx.from.id);
    if (!user) {
      return startRegistration(ctx, false);
    }
    return sendMainMenu(ctx);
  });

  // Command /register & /profile to update registration info
  bot.command(['register', 'profile'], async (ctx) => {
    const user = await getRegisteredUser(ctx.from.id);
    return startRegistration(ctx, Boolean(user));
  });

  // Handle Text & Keyboard buttons
  bot.on('text', async (ctx) => {
    const text = ctx.message.text.trim();
    const session = getSession(ctx);
    const user = await getRegisteredUser(ctx.from.id);

    // Back button returns registered users to the main menu
    if (isButtonMatch(text, BTN.BACK) && user) {
      return sendMainMenu(ctx);
    }

    // Registration steps
    if (session.step === 'REG_LAST_NAME') {
      session.data.last_name = text;
      session.step = 'REG_FIRST_NAME';
      return ctx.reply(
        '👤 Ismingizni kiriting:',
        session.data.isUpdating ? backKeyboard() : Markup.removeKeyboard()
      );
    }

    if (session.step === 'REG_FIRST_NAME') {
      session.data.first_name = text;
      session.step = 'REG_GROUP';
      return ctx.reply(
        '🎓 Guruhingizni kiriting (masalan: 111-guruh):',
        session.data.isUpdating ? backKeyboard() : Markup.removeKeyboard()
      );
    }

    if (session.step === 'REG_GROUP') {
      session.data.group_name = text;
      session.step = 'REG_PHONE';
      return askPhoneStep(ctx, session.data.isUpdating);
    }

    if (session.step === 'REG_PHONE') {
      const rows = [[Markup.button.contactRequest('📱 Telefon raqamni ulashish')]];
      if (session.data.isUpdating) {
        rows.push([BTN.BACK]);
      }
      return ctx.reply(
        '❗ Iltimos, telefon raqamingizni qo‘lda yozmang — pastdagi «📱 Telefon raqamni ulashish» tugmasini bosing:',
        Markup.keyboard(rows).resize()
      );
    }

    // Require registration before accessing main menu or actions
    if (!user) {
      return startRegistration(ctx, false);
    }

    // Appeal text step (allow any text except back/change faculty buttons)
    if (session.step === 'AWAITING_TEXT') {
      if (isButtonMatch(text, BTN.CHANGE_FACULTY)) {
        return sendFacultyMenu(ctx);
      }
      session.data.text = text;
      session.data.telegramPhotoId = null;
      return promptAppealConfirmation(ctx, session, user);
    }

    // Appeal confirmation step fallback if user types instead of clicking inline buttons
    if (session.step === 'AWAITING_CONFIRMATION') {
      const normalized = normalizeButtonText(text);
      if (normalized === 'ha' || normalized === "ha, to'g'ri" || normalized === "to'g'ri") {
        session.step = 'SUBMITTING';
        return submitConfirmedAppeal(ctx, session, user);
      }
      if (normalized === "yo'q" || normalized === "yo'q, tahrirlash" || normalized === 'tahrirlash') {
        return promptEditAppeal(ctx, session);
      }
    }

    // Main Menu buttons (accessible from MAIN_MENU or other menu states)
    if (isButtonMatch(text, BTN.SEND_APPEAL) || text === '📝 Yangi murojaat yuborish') {
      return sendFacultyMenu(ctx);
    }

    if (isButtonMatch(text, BTN.CHECK_STATUS)) {
      session.step = 'AWAITING_TRACKING_ID';
      session.data = {};
      return ctx.reply(
        '🔍 Murojaat raqamini kiriting (masalan: <code>#APP-123456</code> yoki <code>123456</code>):',
        {
          parse_mode: 'HTML',
          ...backKeyboard(),
        }
      );
    }

    if (isButtonMatch(text, BTN.MY_APPEALS)) {
      session.step = 'MAIN_MENU';
      return handleMyAppeals(ctx);
    }

    if (isButtonMatch(text, BTN.CONTACT)) {
      session.step = 'MAIN_MENU';
      return handleContact(ctx);
    }

    if (isButtonMatch(text, BTN.ABOUT)) {
      session.step = 'MAIN_MENU';
      return handleAbout(ctx, user);
    }

    // Tracking ID lookup step
    if (session.step === 'AWAITING_TRACKING_ID') {
      return handleCheckStatusLookup(ctx, text);
    }

    // Faculty selection step (fallback if user types faculty name manually)
    if (session.step === 'AWAITING_FACULTY') {
      const faculties = await getLiveFaculties(query);
      const faculty = findFacultyByText(text, faculties);
      if (!faculty) {
        return sendFacultyMenu(ctx);
      }
      return selectFacultyAndPromptText(ctx, faculty);
    }

    // Keep confirmation prompt if user sends unrecognized text during confirmation
    if (session.step === 'AWAITING_CONFIRMATION') {
      return promptAppealConfirmation(ctx, session, user);
    }

    // Default fallback: show main menu
    return sendMainMenu(ctx);
  });

  // Handle Inline Keyboard faculty selection
  bot.action(/^faculty:(.+)$/, async (ctx) => {
    const facultyKey = ctx.match[1];
    await ctx.answerCbQuery();

    const user = await getRegisteredUser(ctx.from.id);
    if (!user) {
      return startRegistration(ctx, false);
    }

    const faculties = await getLiveFaculties(query);
    const faculty = faculties.find((f) => f.key === facultyKey);
    if (!faculty) {
      return sendFacultyMenu(ctx);
    }

    try {
      await ctx.editMessageText(
        `✅ Tanlangan fakultet: <b>${escapeHtml(faculty.name)}</b>`,
        { parse_mode: 'HTML' }
      );
    } catch (err) {
      // Ignore if message cannot be edited
    }

    return selectFacultyAndPromptText(ctx, faculty);
  });

  // Handle Inline Keyboard appeal confirmation
  bot.action('appeal_confirm:yes', async (ctx) => {
    await ctx.answerCbQuery();
    const session = getSession(ctx);

    if (session.step !== 'AWAITING_CONFIRMATION') {
      return;
    }

    const user = await getRegisteredUser(ctx.from.id);
    if (!user) {
      return startRegistration(ctx, false);
    }

    session.step = 'SUBMITTING';
    try {
      await ctx.editMessageReplyMarkup(undefined);
    } catch (err) {
      // Ignore if message cannot be edited
    }

    return submitConfirmedAppeal(ctx, session, user);
  });

  bot.action('appeal_confirm:no', async (ctx) => {
    await ctx.answerCbQuery();
    const session = getSession(ctx);

    if (session.step !== 'AWAITING_CONFIRMATION') {
      return;
    }

    try {
      await ctx.editMessageReplyMarkup(undefined);
    } catch (err) {
      // Ignore if message cannot be edited
    }

    return promptEditAppeal(ctx, session);
  });

  // Handle Contact button share
  bot.on('contact', async (ctx) => {
    const session = getSession(ctx);

    if (session.step === 'REG_PHONE') {
      if (ctx.message.contact.user_id && ctx.message.contact.user_id !== ctx.from.id) {
        const rows = [[Markup.button.contactRequest('📱 Telefon raqamni ulashish')]];
        if (session.data.isUpdating) {
          rows.push([BTN.BACK]);
        }
        return ctx.reply(
          '❗ Iltimos, o‘zingizning telefon raqamingizni pastdagi «📱 Telefon raqamni ulashish» tugmasi orqali ulashing:',
          Markup.keyboard(rows).resize()
        );
      }

      const rawPhone = ctx.message.contact.phone_number || '';
      const phoneNumber = rawPhone.startsWith('+') ? rawPhone : `+${rawPhone}`;
      return completeRegistration(ctx, session, phoneNumber);
    }
  });

  // Handle Photo upload during appeal text step
  bot.on('photo', async (ctx) => {
    const session = getSession(ctx);

    if (session.step === 'AWAITING_TEXT') {
      const user = await getRegisteredUser(ctx.from.id);
      if (!user) {
        return startRegistration(ctx, false);
      }

      const photos = ctx.message.photo;
      const largestPhoto = photos[photos.length - 1];
      session.data.text = (ctx.message.caption || '').trim() || '[Rasm biriktirilgan]';
      session.data.telegramPhotoId = largestPhoto.file_id;

      return promptAppealConfirmation(ctx, session, user);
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
