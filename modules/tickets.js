// Central de Suporte SDY: tickets do servidor de Minecraft SDY Survival Mode.
// Estado salvo em db/tickets.json, então botões e menus continuam funcionando depois de reiniciar.
import fs from 'fs';
import path from 'path';
import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder,
} from 'discord.js';

// ─────────────────────────────── Constantes ───────────────────────────────

const COLOR = { red: 0xE01B1B, dark: 0x7A0000, gray: 0x3A3A3A, green: 0x2ECC71 };
const DB_FILE = path.resolve('./db/tickets.json');
const TARGET_GUILD_ID = process.env.GUILD_ID;
const WARN_BEFORE_CLOSE_HOURS = 12;
const DELETE_DELAY_MS = 8000;
const CHECK_INTERVAL_MS = 15 * 60 * 1000;

const NICK_HINT = 'Bedrock usa um ponto antes do nick, ex.: .Onerbzada';

export const CATEGORIES = {
  suporte: {
    label: 'Suporte geral', emoji: '🛡️', slug: 'suporte',
    desc: 'Dúvida, problema pra entrar, bug de comando',
    descLabel: 'Descreva o problema',
    extras: [],
  },
  denuncia: {
    label: 'Denúncia', emoji: '⚔️', slug: 'denuncia',
    desc: 'Hack, grief, roubo, ofensa',
    descLabel: 'O que aconteceu?',
    extras: [
      { id: 'alvo', label: 'Nick do denunciado', style: TextInputStyle.Short, required: true, max: 40 },
      { id: 'local', label: 'Coordenadas ou local, e tem print/vídeo?', style: TextInputStyle.Paragraph, required: false, max: 500,
        description: 'Ex.: X 120 Y 64 Z -300, perto do spawn. Pode colar link do print ou mandar no canal depois.' },
    ],
  },
  bug: {
    label: 'Bug no servidor', emoji: '🐛', slug: 'bug',
    desc: 'Algo quebrado no mapa, loja ou NPC',
    descLabel: 'Qual é o bug?',
    extras: [
      { id: 'onde', label: 'Onde aconteceu (coordenadas)', style: TextInputStyle.Short, required: false, max: 100 },
      { id: 'reproduzir', label: 'Como reproduzir', style: TextInputStyle.Paragraph, required: false, max: 600,
        description: 'O passo a passo pra staff ver o bug acontecer.' },
    ],
  },
  conta: {
    label: 'Recuperar conta', emoji: '🔑', slug: 'conta',
    desc: 'Esqueceu a senha do /login',
    descLabel: 'Conta o que aconteceu',
    extras: [
      { id: 'acesso', label: 'Último acesso aproximado', style: TextInputStyle.Short, required: false, max: 100,
        description: 'Ex.: semana passada, dia 20/11. Nunca mande tua senha aqui.' },
    ],
  },
  ban: {
    label: 'Revisão de ban', emoji: '📜', slug: 'revisao-ban',
    desc: 'Foi banido e quer recorrer',
    descLabel: 'Por que o ban deve ser revisto?',
    extras: [
      { id: 'motivo_ban', label: 'Motivo informado no ban', style: TextInputStyle.Short, required: true, max: 200 },
    ],
  },
  outros: {
    label: 'Parceria / outros', emoji: '✉️', slug: 'outros',
    desc: 'Assuntos diversos',
    descLabel: 'Sobre o que tu quer falar?',
    extras: [],
    platformOptional: true,
  },
};

// FAQ usado na resposta automática do Suporte geral (por palavra-chave, sem IA).
function buildFaq(cfg) {
  const ip = cfg.serverAddress || '(IP no canal de informações)';
  const bedrockPort = cfg.bedrockPort || '19132';
  return [
    { keys: ['entrar', 'ip', 'conectar', 'endereco', 'porta', 'bedrock', 'java', 'versao', 'servidor', 'conecta'],
      q: 'Como eu entro?', a: `Java: \`${ip}\`. Bedrock: \`${ip}\` na porta \`${bedrockPort}\`. Aceita conta pirata.` },
    { keys: ['register', 'registr', 'login', 'senha', 'logar', 'autentic'],
      q: 'Login e registro', a: 'Primeira vez: `/register senha senha`. Depois: `/login senha`. Esqueceu a senha? Abre um ticket de 🔑 Recuperar conta.' },
    { keys: ['home', 'casa', 'sethome', 'delhome'],
      q: 'Casa', a: '`/sethome` marca, `/home` volta e `/delhome` apaga.' },
    { keys: ['tpa', 'teleport', 'tp ', 'amigo', 'tpaccept'],
      q: 'Teleporte pra amigo', a: '`/tpa nick` pede e o amigo aceita com `/tpaccept`.' },
    { keys: ['spawn', 'castelo', 'voltar', 'perdido'],
      q: 'Voltar pro castelo', a: '`/spawn` te leva de volta.' },
    { keys: ['money', 'dinheiro', 'pay', 'baltop', 'grana', 'saldo', 'moeda'],
      q: 'Dinheiro', a: '`/money` mostra o saldo, `/pay nick valor` transfere e `/baltop` mostra o ranking. Jogador novo começa com $100.' },
    { keys: ['comprar', 'vender', 'loja', 'npc', 'bruxa', 'ferreiro', 'acougueiro', 'minerador', 'pocao', 'encanta'],
      q: 'Comprar e vender', a: 'Só nos NPCs do spawn: Bruxa (poções e feitiços), Ferreiro (armas, armaduras, ferramentas e mesa de encantamento), Açougueiro (comidas) e Minerador (minérios e pedras).' },
    { keys: ['proteg', 'claim', 'terreno', 'base', 'pa de ouro', 'roubar'],
      q: 'Proteger a base', a: 'Pega uma pá de ouro e clica com o botão direito em dois cantos opostos do terreno.' },
    { keys: ['morri', 'morte', 'morreu', 'tumulo', 'itens', 'perdi', 'item'],
      q: 'Morri, e meus itens?', a: 'Ficam num túmulo no lugar onde tu morreu. Só o dono abre.' },
    { keys: ['chat', 'global', 'msg', 'privado', 'local', 'falar'],
      q: 'Chat', a: 'O chat normal é local (100 blocos). Começa a mensagem com `!` pra falar no global. Privado: `/msg nick` e responde com `/r`.' },
    { keys: ['placar', 'scoreboard', ' sb', 'lateral'],
      q: 'Placar lateral', a: 'Esconde com `/sb`.' },
  ];
}

// ─────────────────────────────── Estado ───────────────────────────────

const defaultState = () => ({
  config: {
    logChannelId: process.env.TICKET_LOG_CHANNEL_ID || null,
    categoryId: process.env.TICKET_CATEGORY_ID || null,
    staffRoles: (process.env.TICKET_STAFF_ROLE_IDS || '').split(',').map(s => s.trim()).filter(Boolean),
    pingRoles: {},
    inactivityHours: 48,
    cooldownMinutes: 10,
    serverAddress: process.env.MC_SERVER_ADDRESS || null,
    bedrockPort: process.env.MC_BEDROCK_PORT || '19132',
  },
  counter: 0,
  open: {},
  cooldowns: {},
  closed: [],
});

let state = loadState();
let saveTimer = null;
const closing = new Set();

function loadState() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      const base = defaultState();
      // Valor vazio no arquivo (null, '' ou lista vazia) não apaga o que veio das variáveis de ambiente.
      const saved = Object.fromEntries(Object.entries(raw.config ?? {})
        .filter(([, v]) => v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)));
      return { ...base, ...raw, config: { ...base.config, ...saved } };
    }
  } catch (err) {
    console.error('[Tickets] Erro ao ler db/tickets.json, começando do zero:', err.message);
  }
  return defaultState();
}

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error('[Tickets] Erro ao salvar:', err.message);
  }
}

function saveSoon() {
  if (!saveTimer) saveTimer = setTimeout(saveNow, 3000);
}

// ─────────────────────────────── Utilidades ───────────────────────────────

const ticketByChannel = id => state.open[id] ?? null;
const ticketByAuthor = userId => Object.values(state.open).find(t => t.authorId === userId) ?? null;

function isStaff(member) {
  if (!member) return false;
  if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;
  if (member.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
  return state.config.staffRoles.some(id => member.roles?.cache?.has(id));
}

const isAdmin = member =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || member?.permissions?.has(PermissionFlagsBits.ManageGuild);

function pingRolesFor(categoryKey) {
  const custom = state.config.pingRoles[categoryKey];
  if (custom?.length) return custom;
  return state.config.staffRoles;
}

function slugify(text, max = 30) {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, max) || 'jogador';
}

function formatDuration(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  return [d && `${d}d`, h && `${h}h`, m && `${m}min`].filter(Boolean).join(' ');
}

const ts = (ms, style = 'f') => `<t:${Math.floor(ms / 1000)}:${style}>`;
const ephemeral = content => ({ content, flags: MessageFlags.Ephemeral });

function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const normalize = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ─────────────────────────────── Componentes ───────────────────────────────

export function panelPayload(guild) {
  const embed = new EmbedBuilder()
    .setColor(COLOR.red)
    .setTitle('🏰 Central de Suporte SDY')
    .setDescription([
      'Os portões do castelo estão abertos, guerreiro!',
      'Escolhe abaixo o motivo do chamado e preenche o formulário. Vai abrir um canal privado só pra ti e pra staff da Tropa.',
      '',
      Object.values(CATEGORIES).map(c => `${c.emoji} **${c.label}**: ${c.desc}`).join('\n'),
    ].join('\n'))
    .setFooter({ text: 'SDY Survival Mode • um ticket aberto por vez' });
  const icon = guild?.iconURL({ size: 256 });
  if (icon) embed.setThumbnail(icon);

  const menu = new StringSelectMenuBuilder()
    .setCustomId('ticket:open')
    .setPlaceholder('Escolhe o tipo de atendimento')
    .addOptions(Object.entries(CATEGORIES).map(([value, c]) => ({
      label: c.label, value, emoji: c.emoji, description: c.desc.slice(0, 100),
    })));

  return { embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] };
}

function ticketButtons(ticket) {
  const claimed = Boolean(ticket.claimedBy);
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket:claim').setEmoji('🙋')
      .setLabel(claimed ? 'Assumido' : 'Assumir').setStyle(ButtonStyle.Success).setDisabled(claimed),
    new ButtonBuilder().setCustomId('ticket:close').setEmoji('🔒').setLabel('Fechar').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('ticket:add').setEmoji('➕').setLabel('Adicionar membro').setStyle(ButtonStyle.Secondary),
  );
}

function buildModal(categoryKey) {
  const cat = CATEGORIES[categoryKey];
  const modal = new ModalBuilder()
    .setCustomId(`ticket:modal:${categoryKey}`)
    .setTitle(`${cat.emoji} ${cat.label}`.slice(0, 45));

  const textLabel = ({ id, label, style, required, max, description }) => {
    const input = new TextInputBuilder().setCustomId(id).setStyle(style).setRequired(required).setMaxLength(max);
    const lb = new LabelBuilder().setLabel(label).setTextInputComponent(input);
    if (description) lb.setDescription(description);
    return lb;
  };

  const platform = new StringSelectMenuBuilder()
    .setCustomId('plataforma')
    .setPlaceholder('Escolhe a plataforma')
    .setRequired(!cat.platformOptional)
    .addOptions(
      { label: 'Java (PC)', value: 'Java', emoji: '☕' },
      { label: 'Bedrock (celular, console, Windows)', value: 'Bedrock', emoji: '📱' },
    );

  modal.addLabelComponents(
    textLabel({ id: 'nick', label: 'Teu nick no Minecraft', style: TextInputStyle.Short, required: true, max: 32, description: NICK_HINT }),
    new LabelBuilder().setLabel('Joga no Java ou no Bedrock?').setStringSelectMenuComponent(platform),
    textLabel({ id: 'descricao', label: cat.descLabel, style: TextInputStyle.Paragraph, required: true, max: 1000 }),
    ...cat.extras.map(textLabel),
  );
  return modal;
}

function openingEmbed(ticket, user) {
  const cat = CATEGORIES[ticket.category];
  const embed = new EmbedBuilder()
    .setColor(COLOR.red)
    .setAuthor({ name: user.tag ?? user.username, iconURL: user.displayAvatarURL() })
    .setTitle(`${cat.emoji} ${cat.label} #${String(ticket.number).padStart(4, '0')}`)
    .addFields(ticket.answers.map(a => ({ name: a.label, value: a.value.slice(0, 1024) || '...', inline: a.inline ?? false })))
    .setFooter({ text: 'Assumir e adicionar membro são só pra staff' })
    .setTimestamp(ticket.openedAt);

  if (ticket.category === 'conta') {
    embed.setDescription('⚠️ **Nunca mande tua senha aqui.** A staff vai trocar a senha e te passar a nova.\nStaff: no console, `/authme password <nick> <senha>`.');
  }
  return embed;
}

// ─────────────────────────────── Abertura ───────────────────────────────

function canOpen(member) {
  const existing = ticketByAuthor(member.id);
  if (existing) return `Tu já tem um ticket aberto: <#${existing.channelId}>. Fecha ele antes de abrir outro.`;
  if (!isStaff(member)) {
    const until = (state.cooldowns[member.id] ?? 0) + state.config.cooldownMinutes * 60000;
    if (Date.now() < until) return `Calma aí, guerreiro! Tu pode abrir outro ticket ${ts(until, 'R')}.`;
  }
  return null;
}

async function getTicketCategory(guild) {
  let cat = state.config.categoryId && guild.channels.cache.get(state.config.categoryId);
  if (cat?.type === ChannelType.GuildCategory) return cat;

  cat = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.includes('Tickets'));
  if (!cat) {
    cat = await guild.channels.create({
      name: '🎫 Tickets',
      type: ChannelType.GuildCategory,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageChannels] },
        ...state.config.staffRoles.map(id => ({ id, allow: [PermissionFlagsBits.ViewChannel] })),
      ],
    });
  }
  state.config.categoryId = cat.id;
  saveSoon();
  return cat;
}

async function getLogChannel(guild) {
  let ch = state.config.logChannelId && guild.channels.cache.get(state.config.logChannelId);
  if (ch) return ch;
  const category = await getTicketCategory(guild);
  ch = await guild.channels.create({
    name: 'logs-tickets',
    type: ChannelType.GuildText,
    parent: category.id,
    topic: 'Transcrições dos tickets fechados',
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
      ...state.config.staffRoles.map(id => ({ id, allow: [PermissionFlagsBits.ViewChannel], deny: [PermissionFlagsBits.SendMessages] })),
    ],
  });
  state.config.logChannelId = ch.id;
  saveSoon();
  return ch;
}

const MEMBER_PERMS = [
  PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks,
];

async function createTicket(interaction, categoryKey) {
  const { guild, member, user } = interaction;
  const cat = CATEGORIES[categoryKey];
  const f = interaction.fields;

  const nick = f.getTextInputValue('nick').trim();
  const platform = f.getStringSelectValues('plataforma')?.[0] ?? 'Não informado';
  const answers = [
    { label: '🎮 Nick', value: nick, inline: true },
    { label: '🖥️ Plataforma', value: platform, inline: true },
    { label: `📝 ${cat.descLabel}`, value: f.getTextInputValue('descricao').trim() },
    ...cat.extras.map(e => ({ label: e.label, value: (f.getTextInputValue(e.id) || '').trim() || 'Não informado' })),
  ];

  const category = await getTicketCategory(guild);
  const number = ++state.counter;
  const me = guild.members.me;

  const channel = await guild.channels.create({
    name: `${cat.slug}-${slugify(nick)}`,
    type: ChannelType.GuildText,
    parent: category.id,
    topic: `Ticket #${number} • ${cat.label} • ${user.tag} (${user.id})`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: me.id, allow: [...MEMBER_PERMS, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
      { id: user.id, allow: MEMBER_PERMS },
      ...state.config.staffRoles.map(id => ({ id, allow: [...MEMBER_PERMS, PermissionFlagsBits.ManageMessages] })),
    ],
  });

  const ticket = {
    number,
    channelId: channel.id,
    authorId: user.id,
    authorTag: user.tag ?? user.username,
    category: categoryKey,
    nick,
    platform,
    answers,
    openedAt: Date.now(),
    lastActivity: Date.now(),
    warnedAt: null,
    claimedBy: null,
    staffPinged: false,
    mainMessageId: null,
  };
  state.open[channel.id] = ticket;
  saveNow();

  // Suporte geral: a Sayuri tenta resolver pelo FAQ antes de chamar a staff.
  const holdPing = categoryKey === 'suporte';
  const roles = pingRolesFor(categoryKey);
  const mentionRoles = holdPing ? [] : roles;
  ticket.staffPinged = !holdPing;

  const main = await channel.send({
    content: [`<@${user.id}>`, ...mentionRoles.map(r => `<@&${r}>`)].join(' '),
    embeds: [openingEmbed(ticket, user)],
    components: [ticketButtons(ticket)],
    allowedMentions: { users: [user.id], roles: mentionRoles },
  });
  ticket.mainMessageId = main.id;
  await main.pin().catch(() => {});

  if (holdPing) await sendFaqSuggestion(channel, ticket);
  else {
    await channel.send({
      embeds: [new EmbedBuilder().setColor(COLOR.gray)
        .setDescription('Valeu por abrir o ticket! A staff já foi chamada. Enquanto isso, manda aqui prints, vídeos ou qualquer detalhe que ajude.')],
    });
  }

  saveNow();
  return channel;
}

async function sendFaqSuggestion(channel, ticket) {
  const faq = buildFaq(state.config);
  const text = ` ${normalize(ticket.answers.map(a => a.value).join(' '))} `;
  const scored = faq
    .map(item => ({ item, score: item.keys.filter(k => text.includes(k)).length }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(x => x.item);
  const picks = scored.length ? scored : faq.slice(0, 4);

  const embed = new EmbedBuilder()
    .setColor(COLOR.dark)
    .setTitle(scored.length ? '💡 Será que isso resolve?' : '💡 Dúvidas mais comuns')
    .setDescription('Antes de chamar a staff, dá uma olhada aqui. Se resolveu, é só clicar no botão.')
    .addFields(picks.map(p => ({ name: p.q, value: p.a })));

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket:faq-yes').setEmoji('✅').setLabel('Resolveu, pode fechar').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('ticket:faq-no').setEmoji('🙋').setLabel('Ainda preciso da staff').setStyle(ButtonStyle.Primary),
  );
  await channel.send({ embeds: [embed], components: [row] });
}

async function pingStaff(channel, ticket, reason) {
  if (ticket.staffPinged) return;
  ticket.staffPinged = true;
  saveSoon();
  const roles = pingRolesFor(ticket.category);
  await channel.send({
    content: `${roles.map(r => `<@&${r}>`).join(' ')} ${reason}`.trim(),
    allowedMentions: { roles },
  });
}

// ─────────────────────────────── Fechamento ───────────────────────────────

async function fetchAllMessages(channel) {
  const all = [];
  let before;
  for (let i = 0; i < 50; i++) {
    const batch = await channel.messages.fetch({ limit: 100, before });
    if (!batch.size) break;
    all.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return all.reverse();
}

function buildTranscript(ticket, messages, guild, info) {
  const cat = CATEGORIES[ticket.category];
  const rows = messages.map(m => {
    const embeds = m.embeds.map(e => `
      <div class="embed">
        ${e.title ? `<b>${escapeHtml(e.title)}</b><br>` : ''}
        ${e.description ? `${escapeHtml(e.description).replace(/\n/g, '<br>')}<br>` : ''}
        ${e.fields.map(fl => `<div><i>${escapeHtml(fl.name)}:</i> ${escapeHtml(fl.value).replace(/\n/g, '<br>')}</div>`).join('')}
      </div>`).join('');
    const files = [...m.attachments.values()]
      .map(a => `<div class="file">📎 <a href="${escapeHtml(a.url)}">${escapeHtml(a.name)}</a></div>`).join('');
    return `
    <div class="msg">
      <img src="${escapeHtml(m.author.displayAvatarURL({ size: 64 }))}" alt="">
      <div>
        <div class="head"><b class="${m.author.bot ? 'bot' : ''}">${escapeHtml(m.author.tag ?? m.author.username)}</b>
          <span>${new Date(m.createdTimestamp).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span></div>
        <div class="txt">${escapeHtml(m.content).replace(/\n/g, '<br>')}</div>
        ${embeds}${files}
      </div>
    </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>Ticket #${ticket.number} ${escapeHtml(cat.label)}</title>
<style>
  body{background:#141414;color:#ddd;font-family:system-ui,sans-serif;margin:0;padding:24px}
  header{border-left:4px solid #E01B1B;background:#1f1f1f;padding:16px 20px;margin-bottom:20px}
  header h1{margin:0 0 8px;color:#fff;font-size:20px}
  header p{margin:2px 0;color:#aaa;font-size:14px}
  .msg{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #262626}
  .msg img{width:40px;height:40px;border-radius:50%}
  .head span{color:#777;font-size:12px;margin-left:8px}
  .bot{color:#E01B1B}
  .txt{margin-top:4px;white-space:normal;word-break:break-word}
  .embed{border-left:3px solid #7A0000;background:#1c1c1c;padding:8px 12px;margin-top:6px;font-size:14px}
  .file a{color:#e57373}
</style></head><body>
<header>
  <h1>🏰 ${escapeHtml(guild.name)} • Ticket #${ticket.number}</h1>
  <p>Categoria: ${escapeHtml(cat.label)} | Autor: ${escapeHtml(ticket.authorTag)} (${ticket.authorId}) | Nick: ${escapeHtml(ticket.nick)}</p>
  <p>Assumido por: ${escapeHtml(info.claimedTag)} | Fechado por: ${escapeHtml(info.closedTag)} | Motivo: ${escapeHtml(info.reason)}</p>
  <p>Aberto: ${new Date(ticket.openedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} | Duração: ${info.duration}</p>
</header>
${rows}
</body></html>`;
}

function ratingRow(number, disabled = false) {
  return new ActionRowBuilder().addComponents(
    [1, 2, 3, 4, 5].map(n => new ButtonBuilder()
      .setCustomId(`ticket:rate:${number}:${n}`)
      .setLabel('⭐'.repeat(n))
      .setStyle(n >= 4 ? ButtonStyle.Success : ButtonStyle.Secondary)
      .setDisabled(disabled)),
  );
}

async function closeTicket(client, channel, closedByUser, reason = 'Sem motivo informado') {
  const ticket = ticketByChannel(channel.id);
  if (!ticket || closing.has(channel.id)) return false;
  closing.add(channel.id);

  try {
    const guild = channel.guild;
    const closedTag = closedByUser ? (closedByUser.tag ?? closedByUser.username) : 'Sayuri (automático)';
    const claimedTag = ticket.claimedBy
      ? (await client.users.fetch(ticket.claimedBy).catch(() => null))?.tag ?? ticket.claimedBy
      : 'Ninguém';
    const duration = formatDuration(Date.now() - ticket.openedAt);
    const cat = CATEGORIES[ticket.category];

    await channel.send({
      embeds: [new EmbedBuilder().setColor(COLOR.dark)
        .setDescription(`🔒 Ticket fechado por **${closedTag}**. Motivo: ${reason}\nO canal some em ${DELETE_DELAY_MS / 1000} segundos.`)],
    }).catch(() => {});

    const messages = await fetchAllMessages(channel).catch(() => []);
    const html = buildTranscript(ticket, messages, guild, { claimedTag, closedTag, reason, duration });
    const fileName = `ticket-${ticket.number}-${cat.slug}.html`;
    const file = () => new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: fileName });

    const summary = new EmbedBuilder()
      .setColor(COLOR.gray)
      .setTitle(`${cat.emoji} Ticket #${String(ticket.number).padStart(4, '0')} fechado`)
      .addFields(
        { name: 'Autor', value: `<@${ticket.authorId}> (${ticket.authorTag})`, inline: true },
        { name: 'Nick', value: `${ticket.nick} • ${ticket.platform}`, inline: true },
        { name: 'Categoria', value: cat.label, inline: true },
        { name: 'Assumido por', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'Ninguém', inline: true },
        { name: 'Fechado por', value: closedByUser ? `<@${closedByUser.id}>` : closedTag, inline: true },
        { name: 'Duração', value: duration, inline: true },
        { name: 'Motivo', value: reason.slice(0, 1024) },
        { name: 'Mensagens', value: String(messages.length), inline: true },
        { name: 'Nota', value: 'Aguardando', inline: true },
      )
      .setTimestamp();

    let logMessage = null;
    try {
      const logChannel = await getLogChannel(guild);
      logMessage = await logChannel.send({ embeds: [summary], files: [file()] });
    } catch (err) {
      console.error('[Tickets] Erro ao mandar log:', err.message);
    }

    const record = {
      number: ticket.number,
      authorId: ticket.authorId,
      category: ticket.category,
      openedAt: ticket.openedAt,
      closedAt: Date.now(),
      claimedBy: ticket.claimedBy,
      closedBy: closedByUser?.id ?? null,
      reason,
      rating: null,
      logChannelId: logMessage?.channelId ?? null,
      logMessageId: logMessage?.id ?? null,
    };

    try {
      const author = await client.users.fetch(ticket.authorId);
      await author.send({
        embeds: [new EmbedBuilder().setColor(COLOR.red)
          .setTitle('🏰 Teu ticket no SDY foi fechado')
          .setDescription(`**${cat.emoji} ${cat.label} #${ticket.number}**\nMotivo: ${reason}\n\nA conversa completa vai em anexo. Se puder, dá uma nota pro atendimento:`)],
        files: [file()],
        components: [ratingRow(ticket.number)],
      });
    } catch {
      // DM fechada: segue sem a cópia.
    }

    delete state.open[channel.id];
    state.cooldowns[ticket.authorId] = Date.now();
    state.closed.push(record);
    if (state.closed.length > 500) state.closed = state.closed.slice(-500);
    saveNow();

    setTimeout(() => channel.delete(`Ticket #${ticket.number} fechado`).catch(() => {}), DELETE_DELAY_MS);
    return true;
  } finally {
    closing.delete(channel.id);
  }
}

// ─────────────────────────────── Inatividade ───────────────────────────────

async function checkInactivity(client) {
  const now = Date.now();
  const limit = state.config.inactivityHours * 3600000;
  for (const ticket of Object.values(state.open)) {
    const channel = client.channels.cache.get(ticket.channelId)
      ?? await client.channels.fetch(ticket.channelId).catch(() => null);
    if (!channel) {
      delete state.open[ticket.channelId];
      saveSoon();
      continue;
    }

    if (!ticket.warnedAt && now - ticket.lastActivity >= limit) {
      ticket.warnedAt = now;
      saveSoon();
      await channel.send({
        content: `<@${ticket.authorId}>`,
        embeds: [new EmbedBuilder().setColor(COLOR.dark)
          .setDescription(`⏳ Esse ticket tá parado faz ${state.config.inactivityHours}h. Se ninguém mandar mensagem, ele fecha sozinho ${ts(now + WARN_BEFORE_CLOSE_HOURS * 3600000, 'R')}.`)],
      }).catch(() => {});
    } else if (ticket.warnedAt && now - ticket.warnedAt >= WARN_BEFORE_CLOSE_HOURS * 3600000) {
      await closeTicket(client, channel, null, 'Fechado por inatividade');
    }
  }
}

// ─────────────────────────────── Handlers ───────────────────────────────

async function handleCommand(interaction, client) {
  const sub = interaction.options.getSubcommand();
  const { member, channel } = interaction;

  if (sub === 'config' || sub === 'ping') {
    if (!isAdmin(member)) return interaction.reply(ephemeral('❌ Só administrador mexe na config dos tickets.'));
  } else if (sub !== 'fechar' && !isStaff(member)) {
    return interaction.reply(ephemeral('❌ Esse comando é só pra staff.'));
  }

  const ticket = ticketByChannel(channel.id);
  const needTicket = () => interaction.reply(ephemeral('❌ Usa esse comando dentro de um canal de ticket.'));

  switch (sub) {
    case 'painel': {
      await channel.send(panelPayload(interaction.guild));
      return interaction.reply(ephemeral('✅ Painel enviado.'));
    }

    case 'add': {
      if (!ticket) return needTicket();
      const user = interaction.options.getUser('usuario');
      await channel.permissionOverwrites.edit(user.id, Object.fromEntries(MEMBER_PERMS.map(p => [permName(p), true])));
      return interaction.reply({ content: `➕ <@${user.id}> foi adicionado ao ticket por <@${member.id}>.`, allowedMentions: { users: [user.id] } });
    }

    case 'remove': {
      if (!ticket) return needTicket();
      const user = interaction.options.getUser('usuario');
      if (user.id === ticket.authorId) return interaction.reply(ephemeral('❌ Não dá pra tirar o autor do próprio ticket. Fecha o ticket.'));
      await channel.permissionOverwrites.delete(user.id).catch(() => {});
      return interaction.reply(`➖ **${user.tag ?? user.username}** foi removido do ticket.`);
    }

    case 'fechar': {
      if (!ticket) return needTicket();
      if (!isStaff(member) && member.id !== ticket.authorId) return interaction.reply(ephemeral('❌ Só o autor ou a staff fecham esse ticket.'));
      const reason = interaction.options.getString('motivo') || 'Sem motivo informado';
      await interaction.reply(ephemeral('🔒 Fechando...'));
      return closeTicket(client, channel, interaction.user, reason);
    }

    case 'renomear': {
      if (!ticket) return needTicket();
      const name = slugify(interaction.options.getString('nome'), 90);
      await channel.setName(name);
      return interaction.reply(ephemeral(`✏️ Canal renomeado pra **${name}**.`));
    }

    case 'config': {
      const o = interaction.options;
      const cfg = state.config;
      const logs = o.getChannel('logs');
      const categoria = o.getChannel('categoria');
      const adm = o.getRole('cargo_adm');
      const mod = o.getRole('cargo_mod');
      const horas = o.getInteger('inatividade_horas');
      const cooldown = o.getInteger('cooldown_minutos');
      const endereco = o.getString('endereco');
      const porta = o.getString('porta_bedrock');

      if (logs) cfg.logChannelId = logs.id;
      if (categoria) cfg.categoryId = categoria.id;
      if (adm) cfg.admRoleId = adm.id;
      if (mod) cfg.modRoleId = mod.id;
      if (adm || mod) cfg.staffRoles = [...new Set([cfg.admRoleId, cfg.modRoleId].filter(Boolean))];
      if (horas) cfg.inactivityHours = horas;
      if (cooldown !== null) cfg.cooldownMinutes = cooldown;
      if (endereco) cfg.serverAddress = endereco;
      if (porta) cfg.bedrockPort = porta;
      saveNow();

      const pings = Object.entries(cfg.pingRoles)
        .filter(([, v]) => v?.length)
        .map(([k, v]) => `${CATEGORIES[k]?.emoji} ${CATEGORIES[k]?.label}: ${v.map(r => `<@&${r}>`).join(' ')}`)
        .join('\n') || 'Todas chamam os cargos de staff';

      const embed = new EmbedBuilder().setColor(COLOR.red).setTitle('⚙️ Config dos tickets')
        .addFields(
          { name: 'Canal de logs', value: cfg.logChannelId ? `<#${cfg.logChannelId}>` : 'Criado no primeiro fechamento', inline: true },
          { name: 'Categoria', value: cfg.categoryId ? `<#${cfg.categoryId}>` : 'Criada no primeiro ticket', inline: true },
          { name: 'Cargos de staff', value: cfg.staffRoles.map(r => `<@&${r}>`).join(' ') || '⚠️ Nenhum (só admins veem)' },
          { name: 'Ping por categoria', value: pings },
          { name: 'Inatividade', value: `${cfg.inactivityHours}h + ${WARN_BEFORE_CLOSE_HOURS}h de aviso`, inline: true },
          { name: 'Cooldown', value: `${cfg.cooldownMinutes} min`, inline: true },
          { name: 'Endereço do server', value: cfg.serverAddress ? `${cfg.serverAddress} (Bedrock ${cfg.bedrockPort})` : '⚠️ Não definido', inline: true },
        );
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    case 'ping': {
      const key = interaction.options.getString('categoria');
      const role = interaction.options.getRole('cargo');
      state.config.pingRoles[key] = role ? [role.id] : [];
      saveNow();
      const cat = CATEGORIES[key];
      return interaction.reply(ephemeral(role
        ? `✅ ${cat.emoji} ${cat.label} agora chama <@&${role.id}>.`
        : `✅ ${cat.emoji} ${cat.label} voltou a chamar os cargos de staff.`));
    }
  }
}

function permName(flag) {
  return Object.keys(PermissionFlagsBits).find(k => PermissionFlagsBits[k] === flag);
}

async function handleComponent(interaction, client) {
  const id = interaction.customId;

  // Nota enviada pela DM
  if (id.startsWith('ticket:rate:')) {
    const [, , num, n] = id.split(':');
    const record = state.closed.find(r => String(r.number) === num);
    if (!record) return interaction.reply(ephemeral('Não achei esse ticket, mas valeu mesmo assim!'));
    if (record.rating) return interaction.reply(ephemeral(`Tu já deu nota ${record.rating} pra esse atendimento. Valeu!`));
    record.rating = Number(n);
    saveNow();
    await interaction.update({ components: [ratingRow(record.number, true)] });
    await interaction.followUp({ content: `Valeu pela nota ${'⭐'.repeat(record.rating)}! A Tropa agradece 🏰` });
    if (record.logChannelId && record.logMessageId) {
      const ch = await client.channels.fetch(record.logChannelId).catch(() => null);
      const msg = await ch?.messages.fetch(record.logMessageId).catch(() => null);
      if (msg?.embeds[0]) {
        const e = EmbedBuilder.from(msg.embeds[0]);
        const fields = e.data.fields.map(f => (f.name === 'Nota' ? { ...f, value: '⭐'.repeat(record.rating) } : f));
        await msg.edit({ embeds: [e.setFields(fields)] }).catch(() => {});
      }
    }
    return;
  }

  if (!interaction.inGuild() || interaction.guildId !== TARGET_GUILD_ID) return;
  const { member, channel } = interaction;

  // Painel: escolheu categoria
  if (id === 'ticket:open') {
    const key = interaction.values[0];
    if (!CATEGORIES[key]) return interaction.reply(ephemeral('Categoria inválida.'));
    const block = canOpen(member);
    if (block) return interaction.reply(ephemeral(block));
    return interaction.showModal(buildModal(key));
  }

  // Formulário enviado
  if (id.startsWith('ticket:modal:')) {
    const key = id.split(':')[2];
    const block = canOpen(member);
    if (block) return interaction.reply(ephemeral(block));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const ch = await createTicket(interaction, key);
      return interaction.editReply(`✅ Ticket aberto: ${ch}. Te espero lá!`);
    } catch (err) {
      console.error('[Tickets] Erro ao criar ticket:', err);
      return interaction.editReply('❌ Deu ruim ao abrir o ticket. Avisa a staff, por favor.');
    }
  }

  const ticket = ticketByChannel(channel?.id);
  if (!ticket) return interaction.reply(ephemeral('Esse ticket não existe mais.'));
  const staff = isStaff(member);
  const isAuthor = member.id === ticket.authorId;

  switch (id) {
    case 'ticket:claim': {
      if (!staff) return interaction.reply(ephemeral('❌ Só a staff pode assumir.'));
      if (ticket.claimedBy) return interaction.reply(ephemeral(`Já foi assumido por <@${ticket.claimedBy}>.`));
      ticket.claimedBy = member.id;
      ticket.staffPinged = true;
      saveNow();
      await interaction.update({ components: [ticketButtons(ticket)] });
      return channel.send({ content: `🙋 <@${member.id}> assumiu o ticket e vai te atender, <@${ticket.authorId}>.`, allowedMentions: { users: [ticket.authorId] } });
    }

    case 'ticket:close': {
      if (!staff && !isAuthor) return interaction.reply(ephemeral('❌ Só o autor ou a staff fecham esse ticket.'));
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket:close-confirm').setLabel('Sim, fechar').setEmoji('🔒').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('ticket:close-cancel').setLabel('Cancelar').setStyle(ButtonStyle.Secondary),
      );
      return interaction.reply({ content: 'Tem certeza que quer fechar esse ticket?', components: [row], flags: MessageFlags.Ephemeral });
    }

    case 'ticket:close-confirm': {
      if (!staff && !isAuthor) return interaction.reply(ephemeral('❌ Sem permissão.'));
      await interaction.update({ content: '🔒 Fechando...', components: [] });
      return closeTicket(client, channel, interaction.user, isAuthor && !staff ? 'Fechado pelo autor' : 'Atendimento encerrado');
    }

    case 'ticket:close-cancel':
      return interaction.update({ content: 'Beleza, ticket continua aberto.', components: [] });

    case 'ticket:add': {
      if (!staff) return interaction.reply(ephemeral('❌ Só a staff adiciona membros.'));
      const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder().setCustomId('ticket:add-select').setPlaceholder('Quem entra no ticket?').setMinValues(1).setMaxValues(5),
      );
      return interaction.reply({ components: [row], flags: MessageFlags.Ephemeral });
    }

    case 'ticket:add-select': {
      if (!staff) return interaction.reply(ephemeral('❌ Sem permissão.'));
      const allow = Object.fromEntries(MEMBER_PERMS.map(p => [permName(p), true]));
      for (const userId of interaction.values) await channel.permissionOverwrites.edit(userId, allow);
      await interaction.update({ content: '✅ Adicionado.', components: [] });
      return channel.send({ content: `➕ ${interaction.values.map(u => `<@${u}>`).join(', ')} entrou no ticket.`, allowedMentions: { users: interaction.values } });
    }

    case 'ticket:faq-yes': {
      if (!staff && !isAuthor) return interaction.reply(ephemeral('Esse botão é do autor do ticket.'));
      await interaction.update({ components: [] });
      return closeTicket(client, channel, interaction.user, 'Resolvido pelas dúvidas comuns');
    }

    case 'ticket:faq-no': {
      if (!staff && !isAuthor) return interaction.reply(ephemeral('Esse botão é do autor do ticket.'));
      await interaction.update({ components: [] });
      return pingStaff(channel, ticket, 'o guerreiro ainda precisa de ajuda aqui.');
    }
  }
}

// ─────────────────────────────── Setup ───────────────────────────────

export function setupTickets(client) {
  client.on('interactionCreate', async (interaction) => {
    try {
      if (interaction.isChatInputCommand() && interaction.commandName === 'ticket') {
        if (interaction.guildId !== TARGET_GUILD_ID) return;
        return await handleCommand(interaction, client);
      }
      if ((interaction.isMessageComponent() || interaction.isModalSubmit()) && interaction.customId.startsWith('ticket:')) {
        return await handleComponent(interaction, client);
      }
    } catch (err) {
      console.error('[Tickets] Erro na interação:', err);
      const payload = ephemeral('❌ Deu um erro aqui. Tenta de novo ou chama a staff.');
      if (interaction.deferred || interaction.replied) interaction.followUp(payload).catch(() => {});
      else interaction.reply(payload).catch(() => {});
    }
  });

  client.on('messageCreate', async (msg) => {
    if (msg.author.bot) return;
    const ticket = ticketByChannel(msg.channelId);
    if (!ticket) return;
    ticket.lastActivity = Date.now();
    ticket.warnedAt = null;
    saveSoon();
    // Suporte geral: se o autor escreveu antes de clicar no FAQ, chama a staff.
    if (!ticket.staffPinged && msg.author.id === ticket.authorId) {
      await pingStaff(msg.channel, ticket, 'novo ticket de suporte esperando atendimento.').catch(() => {});
    }
  });

  client.on('channelDelete', (channel) => {
    if (state.open[channel.id] && !closing.has(channel.id)) {
      delete state.open[channel.id];
      saveNow();
    }
  });

  client.once('clientReady', () => {
    console.log(`[Tickets] ✅ Central de Suporte pronta (${Object.keys(state.open).length} tickets abertos)`);
    checkInactivity(client).catch(err => console.error('[Tickets] Inatividade:', err.message));
    setInterval(() => checkInactivity(client).catch(err => console.error('[Tickets] Inatividade:', err.message)), CHECK_INTERVAL_MS);
  });

  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.once(sig, () => { saveNow(); process.exit(0); });
  }
}
