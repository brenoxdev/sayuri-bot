// Ajuda da Sayuri, sem IA: responde "sayuri comandos/ajuda" com o painel de funções
// e, quando chamam ela pelo nome, explica com uma frase fixa que ela não conversa mais.
import { EmbedBuilder } from 'discord.js';

const TARGET_GUILD_ID = process.env.GUILD_ID;
const SAYURI_TRIGGERS = ['sayuri', 'sayori', 'sayore', 'saiuri', 'saiure', 'sauri', 'sayure'];
const HELP_TRIGGERS = ['comandos', 'comando', 'ajuda', 'help', 'como usar', 'o que voce faz', 'suas funcoes', 'funcionalidades'];
const REPLY_COOLDOWN_MS = 10 * 60 * 1000;

const CANNED = [
  'Opa! Agora eu não converso mais por IA, guri. Manda `sayuri comandos` que eu te mostro o que sei fazer 😉',
  'Bah, aposentei o papo, tchê. Precisa de ajuda com o server? Abre um ticket na 🏰 Central de Suporte SDY.',
  'Tô aqui ainda, só não falo mais com IA kkkk. `sayuri ajuda` mostra minhas funções.',
];

const lastReply = new Map();
const normalize = str => str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function getHelpEmbed() {
  return new EmbedBuilder()
    .setColor('#E01B1B')
    .setTitle('📋 Funções da Sayuri')
    .addFields(
      {
        name: '🏰 Suporte do SDY',
        value: 'Abre um ticket pelo painel da **Central de Suporte SDY**: dúvida, denúncia, bug, recuperar conta e revisão de ban.',
      },
      {
        name: '🎵 Música',
        value: '`!play <música ou URL>` `!skip` `!stop` `!pause` `!resume` `!queue` `!volume <0-200>`',
      },
      { name: '🔊 Voz', value: '`/falar <texto>` e eu leio no teu canal de voz.' },
      { name: '📊 Níveis', value: 'Ganha XP conversando. Cargos nos níveis 5, 10, 20 e 50.' },
      { name: '🔴 Live', value: `Aviso quando @${process.env.TIKTOK_USERNAME || 'Yu'} entra ao vivo no TikTok.` },
    )
    .setFooter({ text: 'Tropa do SDY' });
}

export function setupHelp(client) {
  client.on('messageCreate', async (msg) => {
    if (msg.author.bot || msg.guild?.id !== TARGET_GUILD_ID) return;

    const text = normalize(msg.content);
    const repliedToMe = msg.mentions.repliedUser?.id === client.user.id;
    const calledByName = SAYURI_TRIGGERS.some(t => text.includes(t)) || msg.mentions.users.has(client.user.id);
    if (!calledByName && !repliedToMe) return;

    try {
      if (HELP_TRIGGERS.some(t => text.includes(t))) {
        await msg.reply({ embeds: [getHelpEmbed()] });
        return;
      }
      const last = lastReply.get(msg.author.id) ?? 0;
      if (Date.now() - last < REPLY_COOLDOWN_MS) return;
      lastReply.set(msg.author.id, Date.now());
      await msg.reply(CANNED[Math.floor(Math.random() * CANNED.length)]);
    } catch (err) {
      console.error('[Help]', err.message);
    }
  });
}
