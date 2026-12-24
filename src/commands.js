
import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder
} from 'discord.js';

import {
  EVENT_KEYS,
  getGuild,
  setChannel,
  setEvent
} from './store.js';

// ==============================
// ชื่อเหตุการณ์ภาษาไทย
// ==============================

const EVENT_LABELS = {
  memberJoin: 'สมาชิกเข้าร่วมเซิร์ฟเวอร์',
  memberLeave: 'สมาชิกออกจากเซิร์ฟเวอร์',
  messageDelete: 'ข้อความถูกลบ',
  messageEdit: 'ข้อความถูกแก้ไข',
  memberBan: 'สมาชิกถูกแบน',
  memberUnban: 'สมาชิกถูกปลดแบน',
  roleChange: 'มีการเปลี่ยนแปลงยศ',
  nicknameChange: 'มีการเปลี่ยนชื่อเล่น',
  voice: 'เข้าและออกห้องเสียง',
};

// ==============================
// คำสั่งบอทภาษาไทย
// ==============================

export const commands = [

  // ตั้งค่าห้องบันทึกเหตุการณ์
  new SlashCommandBuilder()
    .setName('setlog')
    .setDescription('ตั้งค่าห้องสำหรับบันทึกเหตุการณ์ในเซิร์ฟเวอร์')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('เลือกห้องสำหรับบันทึกเหตุการณ์')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .toJSON(),

  // เปิดหรือปิดระบบบันทึก
  new SlashCommandBuilder()
    .setName('logtoggle')
    .setDescription('เปิดหรือปิดหมวดหมู่การบันทึกเหตุการณ์')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addStringOption((o) =>
      o
        .setName('event')
        .setDescription('เลือกเหตุการณ์ที่ต้องการตั้งค่า')
        .setRequired(true)
        .addChoices(
          ...EVENT_KEYS.map((k) => ({
            name: EVENT_LABELS[k],
            value: k
          }))
        )
    )
    .addBooleanOption((o) =>
      o
        .setName('enabled')
        .setDescription('เลือกเปิดหรือปิดระบบบันทึก')
        .setRequired(true)
        .setChoices(
          { name: 'เปิดใช้งาน', value: true },
          { name: 'ปิดใช้งาน', value: false }
        )
    )
    .toJSON(),

  // ตรวจสอบสถานะระบบ
  new SlashCommandBuilder()
    .setName('logstatus')
    .setDescription('ตรวจสอบสถานะการตั้งค่าระบบบันทึกเหตุการณ์')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .toJSON(),

];

// ==============================
// ระบบทำงานคำสั่ง
// ==============================

export async function handleCommand(interaction) {

  const { commandName } = interaction;

  // ตั้งค่าห้องบันทึกเหตุการณ์
  if (commandName === 'setlog') {

    const channel = interaction.options.getChannel('channel');

    await setChannel(interaction.guildId, channel.id);

    return interaction.reply({
      content: `✅ ตั้งค่าห้องบันทึกเหตุการณ์เป็น ${channel} เรียบร้อยแล้ว`,
      ephemeral: true
    });

  }

  // เปิดหรือปิดระบบบันทึก
  if (commandName === 'logtoggle') {

    const event = interaction.options.getString('event');

    const enabled = interaction.options.getBoolean('enabled');

    await setEvent(interaction.guildId, event, enabled);

    return interaction.reply({
      content: `✅ ${EVENT_LABELS[event]}: ${enabled ? 'เปิดใช้งานแล้ว' : 'ปิดใช้งานแล้ว'}`,
      ephemeral: true
    });

  }

  // ตรวจสอบสถานะระบบ
  if (commandName === 'logstatus') {

    const g = await getGuild(interaction.guildId);

    const lines = EVENT_KEYS.map((k) =>
      `${g.events[k] ? '🟢 เปิดใช้งาน' : '⚪ ปิดใช้งาน'} ・ ${EVENT_LABELS[k]}`
    );

    const embed = new EmbedBuilder()
      .setTitle('📋 สถานะระบบบันทึกเหตุการณ์')
      .setColor(0x5865f2)
      .setDescription(
        `${g.channelId
          ? `📁 ห้องบันทึกเหตุการณ์: <#${g.channelId}>`
          : '⚠️ ยังไม่ได้ตั้งค่าห้องบันทึกเหตุการณ์ กรุณาใช้คำสั่ง /setlog'
        }\n\n${lines.join('\n')}`
      )
      .setFooter({
        text: 'ระบบบันทึกเหตุการณ์ส่วนตัว'
      })
      .setTimestamp();

    return interaction.reply({
      embeds: [embed],
      ephemeral: true
    });

  }

  return undefined;

}
