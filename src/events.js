
import { EmbedBuilder, AuditLogEvent } from 'discord.js';
import { getGuild } from './store.js';

const COLORS = {
  add: 0x57f287,
  remove: 0xed4245,
  edit: 0xfee75c,
  neutral: 0x5865f2,
};

// ส่งข้อความไปยังห้องบันทึกเหตุการณ์
async function log(guild, eventKey, embed) {
  const cfg = await getGuild(guild.id);
  if (!cfg.channelId || !cfg.events[eventKey]) return;

  const channel =
    guild.channels.cache.get(cfg.channelId) ??
    (await guild.channels.fetch(cfg.channelId).catch(() => null));

  if (!channel || !channel.isTextBased()) return;

  embed.setTimestamp();
  await channel.send({ embeds: [embed] }).catch(() => {});
}

// สร้างข้อความ Embed
function base(color, author) {
  const embed = new EmbedBuilder().setColor(color);

  if (author) {
    embed.setAuthor({
      name: author.tag,
      iconURL: author.displayAvatarURL?.(),
    });
  }

  return embed;
}

export function registerEvents(client, Events) {

  // สมาชิกเข้าร่วมเซิร์ฟเวอร์
  client.on(Events.GuildMemberAdd, (member) => {
    const created = Math.floor(member.user.createdTimestamp / 1000);

    log(
      member.guild,
      'memberJoin',
      base(COLORS.add, member.user)
        .setTitle('📥 สมาชิกเข้าร่วมเซิร์ฟเวอร์')
        .setDescription(
          `${member} (${member.user.tag})\nสร้างบัญชีเมื่อ <t:${created}:R>`
        )
    );
  });

  // สมาชิกออกจากเซิร์ฟเวอร์
  client.on(Events.GuildMemberRemove, (member) => {
    const roles = member.roles?.cache
      ?.filter((r) => r.id !== member.guild.id)
      .map((r) => r.toString())
      .join(', ');

    log(
      member.guild,
      'memberLeave',
      base(COLORS.remove, member.user)
        .setTitle('📤 สมาชิกออกจากเซิร์ฟเวอร์')
        .setDescription(
          `${member.user.tag}${roles ? `\nยศที่มี: ${roles}` : ''}`
        )
    );
  });

  // ข้อความถูกลบ
  client.on(Events.MessageDelete, (message) => {
    if (!message.guild || message.author?.bot) return;

    const content = message.content
      ? message.content.slice(0, 1000)
      : '*ไม่มีเนื้อหาข้อความ*';

    log(
      message.guild,
      'messageDelete',
      base(COLORS.remove, message.author ?? undefined)
        .setTitle('🗑️ ข้อความถูกลบ')
        .setDescription(`ห้อง: ${message.channel}\n\n${content}`)
    );
  });

  // ข้อความถูกแก้ไข
  client.on(Events.MessageUpdate, (oldMessage, newMessage) => {
    if (!newMessage.guild || newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;

    log(
      newMessage.guild,
      'messageEdit',
      base(COLORS.edit, newMessage.author ?? undefined)
        .setTitle('✏️ ข้อความถูกแก้ไข')
        .setDescription(
          `ห้อง: ${newMessage.channel} · [ดูข้อความ](${newMessage.url})`
        )
        .addFields(
          {
            name: 'ข้อความก่อนแก้ไข',
            value: (oldMessage.content || '*ไม่ทราบข้อความเดิม*').slice(0, 1000),
          },
          {
            name: 'ข้อความหลังแก้ไข',
            value: (newMessage.content || '*ไม่มีข้อความ*').slice(0, 1000),
          }
        )
    );
  });

  // สมาชิกถูกแบน
  client.on(Events.GuildBanAdd, (ban) => {
    log(
      ban.guild,
      'memberBan',
      base(COLORS.remove, ban.user)
        .setTitle('🔨 สมาชิกถูกแบน')
        .setDescription(ban.user.tag)
    );
  });

  // สมาชิกถูกปลดแบน
  client.on(Events.GuildBanRemove, (ban) => {
    log(
      ban.guild,
      'memberUnban',
      base(COLORS.add, ban.user)
        .setTitle('♻️ สมาชิกถูกปลดแบน')
        .setDescription(ban.user.tag)
    );
  });

  // เปลี่ยนยศและชื่อเล่น
  client.on(Events.GuildMemberUpdate, (oldMember, newMember) => {

    // ตรวจสอบการเปลี่ยนยศ
    const before = oldMember.roles.cache;
    const after = newMember.roles.cache;

    const added = after
      .filter((r) => !before.has(r.id))
      .map((r) => r.toString());

    const removed = before
      .filter((r) => !after.has(r.id))
      .map((r) => r.toString());

    if (added.length || removed.length) {
      log(
        newMember.guild,
        'roleChange',
        base(COLORS.neutral, newMember.user)
          .setTitle('🎭 มีการเปลี่ยนแปลงยศ')
          .setDescription(
            `${newMember}\n${
              added.length ? `**เพิ่มยศ:** ${added.join(', ')}\n` : ''
            }${
              removed.length ? `**นำยศออก:** ${removed.join(', ')}` : ''
            }`
          )
      );
    }

    // ตรวจสอบการเปลี่ยนชื่อเล่น
    if (oldMember.nickname !== newMember.nickname) {
      log(
        newMember.guild,
        'nicknameChange',
        base(COLORS.edit, newMember.user)
          .setTitle('🏷️ มีการเปลี่ยนชื่อเล่น')
          .setDescription(
            `${newMember}\n\`${oldMember.nickname ?? 'ไม่มีชื่อเล่น'}\` → \`${newMember.nickname ?? 'ไม่มีชื่อเล่น'}\``
          )
      );
    }
  });

  // เข้าและออกจากห้องเสียง
  client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    const user = newState.member?.user;
    if (!user) return;

    if (!oldState.channel && newState.channel) {
      log(
        newState.guild,
        'voice',
        base(COLORS.add, user)
          .setTitle('🔊 เข้าห้องเสียง')
          .setDescription(`${newState.channel}`)
      );
    } else if (oldState.channel && !newState.channel) {
      log(
        oldState.guild,
        'voice',
        base(COLORS.remove, user)
          .setTitle('🔇 ออกจากห้องเสียง')
          .setDescription(`${oldState.channel}`)
      );
    } else if (oldState.channelId !== newState.channelId) {
      log(
        newState.guild,
        'voice',
        base(COLORS.neutral, user)
          .setTitle('🔀 ย้ายห้องเสียง')
          .setDescription(
            `${oldState.channel} → ${newState.channel}`
          )
      );
    }
  });
}

export { AuditLogEvent };
