
import { Client, GatewayIntentBits, Partials, Events, REST, Routes } from 'discord.js';
import { commands, handleCommand } from './src/commands.js';
import { registerEvents } from './src/events.js';

const token = (process.env.DISCORD_TOKEN || '').trim();

if (!token) {
  console.error('[บอท] ไม่พบรหัส DISCORD_TOKEN กรุณาตั้งค่าใน Environment ของ FadeHost');
  process.exit(1);
}

// ตั้งค่าสิทธิ์ที่บอทต้องใช้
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
    Partials.User
  ],
});

// เมื่อบอทออนไลน์
client.once(Events.ClientReady, async (c) => {
  console.log(`[บอท] ออนไลน์ในชื่อ ${c.user.tag}`);
  console.log(`[บอท] อยู่ใน ${c.guilds.cache.size} เซิร์ฟเวอร์`);

  c.user.setActivity('ดูแลเซิร์ฟเวอร์', { type: 3 });

  try {
    const rest = new REST().setToken(token);

    await rest.put(
      Routes.applicationCommands(c.user.id),
      { body: commands }
    );

    console.log('[บอท] ลงทะเบียนคำสั่งเรียบร้อยแล้ว');
  } catch (err) {
    console.error('[บอท] ลงทะเบียนคำสั่งไม่สำเร็จ:', err.message);
  }
});

// เมื่อมีการใช้งานคำสั่ง
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    await handleCommand(interaction);
  } catch (err) {
    console.error('[บอท] เกิดข้อผิดพลาด:', err);

    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: '⚠️ เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
        ephemeral: true
      }).catch(() => {});
    }
  }
});

// ลงทะเบียนระบบกิจกรรม
registerEvents(client, Events);

// เข้าสู่ระบบ Discord
client.login(token).catch((error) => {
  if (
    String(error.code) === 'TokenInvalid' ||
    String(error).includes('TOKEN_INVALID')
  ) {
    console.error('[บอท] รหัสบอทไม่ถูกต้อง กรุณาตรวจสอบ DISCORD_TOKEN');
  } else if (
    String(error.code) === 'DisallowedIntents' ||
    String(error).includes('disallowed intents')
  ) {
    console.error('[บอท] กรุณาเปิดสิทธิ์สมาชิกเซิร์ฟเวอร์และเนื้อหาข้อความใน Discord Developer Portal');
  } else {
    console.error('[บอท] เข้าสู่ระบบไม่สำเร็จ:', error.message);
  }

  process.exit(1);
});

// ปิดระบบเมื่อได้รับคำสั่งหยุด
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    console.log('[บอท] กำลังปิดระบบ');

    client.destroy();
    process.exit(0);
  });
}
