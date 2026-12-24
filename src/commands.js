
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } from 'discord.js';
import { EVENT_KEYS, getGuild, setChannel, setEvent } from './store.js';

const EVENT_LABELS = {
  memberJoin: 'สมาชิกเข้าร่วมเซิร์ฟเวอร์',
  memberLeave: 'สมาชิกออกจากเซิร์ฟเวอร์',
  messageDelete: 'ข้อความถูกลบ',
  messageEdit: 'ข้อความถูกแก้ไข',
  memberBan: 'สมาชิกถูกแบน',
  memberUnban: 'สมาชิกถูกปลดแบน',
  roleChange: 'สมาชิกเปลี่ยนยศ',
  nicknameChange: 'สมาชิกเปลี่ยนชื่อเล่น',
  voice: 'สมาชิกเข้า/ออกห้องเสียง',
};

export const commands = [
  new SlashCommandBuilder()
    .setName('setlog')
    .setDescription('เลือกห้องสำหรับบันทึกกิจกรรมเซิร์ฟเวอร์')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addChannelOption((o) =>
      o.setName('channel')
        .setDescription('เลือกห้องบันทึกกิจกรรม')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('logtoggle')
    .setDescription('เปิดหรือปิดการบันทึกกิจกรรม')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addStringOption((o) =>
      o.setName('event')
        .setDescription('เลือกประเภทกิจกรรม')
        .setRequired(true)
        .addChoices(...EVENT_KEYS.map((k) => ({
          name: EVENT_LABELS[k],
          value: k
        })))
    )
    .addBooleanOption((o) =>
      o.setName('enabled')
        .setDescription('เปิดหรือปิดการบันทึก')
        .setRequired(true)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('logstatus')
    .setDescription('แสดงสถานะระบบบันทึกกิจกรรม')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .toJSON(),
];

export async function handleCommand(interaction) {
  const { commandName } = interaction;

  if (commandName === 'setlog') {
    const channel = interaction.options.getChannel('channel');
    await setChannel(interaction.guildId, channel.id);
    return interaction.reply({
      content: `✅ ตั้งค่าห้องบันทึกกิจกรรมเป็น ${channel} เรียบร้อยแล้ว`,
      ephemeral: true
    });
  }

  if (commandName === 'logtoggle') {
    const event = interaction.options.getString('event');
    const enabled = interaction.options.getBoolean('enabled');
    await setEvent(interaction.guildId, event, enabled);
    return interaction.reply({
      content: `✅ ${EVENT_LABELS[event]}: ${enabled ? 'เปิดใช้งานแล้ว' : 'ปิดใช้งานแล้ว'}`,
      ephemeral: true
    });
  }

  if (commandName === 'logstatus') {
    const g = await getGuild(interaction.guildId);
    const lines = EVENT_KEYS.map((k) =>
      `${g.events[k] ? '🟢' : '⚪'} ${EVENT_LABELS[k]}`
    );

    const embed = new EmbedBuilder()
      .setTitle('สถานะระบบบันทึกกิจกรรม')
      .setColor(0x5865f2)
      .setDescription(
        `${g.channelId
          ? `บันทึกกิจกรรมที่ <#${g.channelId}>`
          : '⚠️ ยังไม่ได้ตั้งค่าห้องบันทึก ใช้คำสั่ง /setlog'
        }\n\n${lines.join('\n')}`
      );

    return interaction.reply({
      embeds: [embed],
      ephemeral: true
    });
  }

  return undefined;
}
