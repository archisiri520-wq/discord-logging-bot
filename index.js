
import {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  REST,
  Routes
} from 'discord.js';

import { commands, handleCommand } from './src/commands.js';
import { registerEvents } from './src/events.js';

// ==============================
// ตั้งค่าบอทส่วนตัว
// ==============================

const token = (process.env.DISCORD_TOKEN || '').trim();

// ไอดีเจ้าของบอท
const OWNER_ID = '1532770497769767002';

// ไอดีเซิร์ฟเวอร์ที่อนุญาต
const ALLOWED_GUILD_ID = '1585263737374515264';

// ตรวจสอบโทเคน
if (!token) {
  console.error('❌ ไม่พบโทเคนบอท กรุณาตรวจสอบการตั้งค่า');
  process.exit(1);
}

// ==============================
// สร้างบอท Discord
// ==============================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildVoiceStates,
  ],

  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.GuildMember,
    Partials.User,
  ],
});

// ==============================
// ตรวจสอบเซิร์ฟเวอร์
// ==============================

client.on(Events.GuildCreate, async (guild) => {

  if (guild.id !== ALLOWED_GUILD_ID) {
    console.log('⛔ พบเซิร์ฟเวอร์ที่ไม่ได้รับอนุญาต');
    await guild.leave().catch(console.error);
  }

});

// ==============================
// เมื่อบอทออนไลน์
// ==============================

client.once(Events.ClientReady, async (c) => {

  console.log('================================');
  console.log('✅ บอทออนไลน์เรียบร้อยแล้ว');
  console.log(`🤖 ชื่อบอท: ${c.user.tag}`);
  console.log('🔒 โหมด: บอทส่วนตัว');
  console.log('👑 เจ้าของ: อนุญาตเฉพาะเจ้าของบอท');
  console.log('================================');

  // ตั้งสถานะบอท
  c.user.setActivity('เซิร์ฟเวอร์ส่วนตัว', {
    type: 3
  });

  // ออกจากเซิร์ฟเวอร์ที่ไม่ได้รับอนุญาต
  for (const guild of c.guilds.cache.values()) {

    if (guild.id !== ALLOWED_GUILD_ID) {
      console.log(`⛔ ออกจากเซิร์ฟเวอร์: ${guild.name}`);
      await guild.leave().catch(console.error);
    }

  }

  // ลงทะเบียนคำสั่งเฉพาะเซิร์ฟเวอร์ของเรา
  try {

    const rest = new REST().setToken(token);

    await rest.put(
      Routes.applicationGuildCommands(
        c.user.id,
        ALLOWED_GUILD_ID
      ),
      {
        body: commands
      }
    );

    console.log('✅ ลงทะเบียนคำสั่งภาษาไทยเรียบร้อย');

  } catch (error) {

    console.error('❌ ไม่สามารถลงทะเบียนคำสั่งได้:', error.message);

  }

});

// ==============================
// ระบบตรวจสอบผู้ใช้คำสั่ง
// ==============================

client.on(Events.InteractionCreate, async (interaction) => {

  if (!interaction.isChatInputCommand()) return;

  // ตรวจสอบเซิร์ฟเวอร์และเจ้าของบอท
  if (
    interaction.guildId !== ALLOWED_GUILD_ID ||
    interaction.user.id !== OWNER_ID
  ) {

    return interaction.reply({
      content: '⛔ ขออภัย คำสั่งนี้อนุญาตเฉพาะเจ้าของบอทเท่านั้น',
      ephemeral: true
    }).catch(() => {});

  }

  // เรียกใช้งานคำสั่ง
  try {

    await handleCommand(interaction);

  } catch (error) {

    console.error('❌ เกิดข้อผิดพลาดในการใช้คำสั่ง:', error);

    if (!interaction.replied && !interaction.deferred) {

      await interaction.reply({
        content: '⚠️ เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
        ephemeral: true
      }).catch(() => {});

    }

  }

});

// ==============================
// ลงทะเบียนระบบบันทึกเหตุการณ์
// ==============================

registerEvents(client, Events);

// ==============================
// เข้าสู่ระบบ Discord
// ==============================

client.login(token).catch((error) => {

  console.error('❌ ไม่สามารถเข้าสู่ระบบ Discord ได้:', error.message);

  process.exit(1);

});

// ==============================
// ระบบปิดบอทอย่างปลอดภัย
// ==============================

for (const signal of ['SIGTERM', 'SIGINT']) {

  process.on(signal, () => {

    console.log('🔴 กำลังปิดบอท...');

    client.destroy();

    process.exit(0);

  });

}
