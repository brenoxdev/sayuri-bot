// Mensagens da Sayuri nos canais da categoria Servidor SDY <Minecraft>.
// Uso:  node scripts/canais-sdy.js --ver            -> mostra tudo, não manda nada
//       node scripts/canais-sdy.js <chave> [...]     -> manda só os escolhidos (ex.: suporte taverna)
//       node scripts/canais-sdy.js --todos           -> manda todos
import 'dotenv/config';
import { REST, Routes, EmbedBuilder } from 'discord.js';

const RED = 0xE01B1B;
const DARK = 0x7A0000;
const CH = {
  abrirTicket: '1579539653759995954',
  conectar: '1579226214575509687',
  ideias: '1579225951307431978',
  logs: '1579539651813969964',
};
const IP = '38.92.41.95';

export const MENSAGENS = {
  suporte: {
    canal: '1579237981909417994', // 🚨como-receber-suporte
    embed: new EmbedBuilder()
      .setColor(RED)
      .setTitle('🆘 Enfermaria do Castelo, agora com tickets')
      .setDescription([
        'Congelou, bugou ou se perdeu? Agora tu abre um **ticket** e cai num canal privado só teu e da staff.',
        '',
        `**🎫 Como abrir**`,
        `1️⃣ Vai no <#${CH.abrirTicket}>`,
        '2️⃣ Escolhe o motivo no menu',
        '3️⃣ Preenche o formulário e pronto, a Sayuri abre teu canal',
      ].join('\n'))
      .addFields(
        {
          name: '📋 Tem ticket pra tudo',
          value: [
            '🛡️ **Suporte geral**: dúvida, problema pra entrar',
            '⚔️ **Denúncia**: hack, grief, roubo, ofensa',
            '🐛 **Bug**: algo quebrado no mapa, loja ou NPC',
            '🔑 **Recuperar conta**: esqueceu a senha do `/login`',
            '📜 **Revisão de ban**: quer recorrer',
            '✉️ **Parceria / outros**',
          ].join('\n'),
        },
        {
          name: '🧊 Antes de abrir, separa',
          value: 'Teu **nick**, se joga no **Java ou Bedrock** e **o que aconteceu**. Print ou vídeo ajudam muito, pode mandar no canal do ticket.',
        },
        {
          name: '⚠️ Regra de ouro',
          value: 'Ninguém da staff vai pedir tua senha. Nunca manda ela no ticket.',
        },
      )
      .setFooter({ text: 'Prefere falar? A sala ⬆️ Me puxe <suporte> continua aberta' }),
  },

  taverna: {
    canal: '1579225904222183496', // 💬conversas-gerais
    embed: new EmbedBuilder()
      .setColor(RED)
      .setTitle('🍻 Taverna do Castelo')
      .setDescription('Aqui é a resenha da Tropa: print de base, morte ridícula, zoeira e combinado de mineração. Puxa um banco e senta.')
      .addFields(
        {
          name: '📜 Lei da taverna',
          value: [
            '🧊 Respeito com todo mundo, zoeira sem ofensa',
            '🧊 Nada de spam nem divulgação de outro server',
            '🧊 Treta do jogo se resolve com a staff, não no grito',
          ].join('\n'),
        },
        {
          name: '🧭 Atalhos do reino',
          value: [
            `🌐 Como entrar: <#${CH.conectar}>`,
            `🎫 Precisa de ajuda: <#${CH.abrirTicket}>`,
            `💡 Teve ideia: <#${CH.ideias}>`,
          ].join('\n'),
        },
      )
      .setFooter({ text: 'Tropa do SDY • o server do Yuzy' }),
  },

  comandos: {
    canal: '1579491018896842752', // comandos
    embed: new EmbedBuilder()
      .setColor(RED)
      .setTitle('📖 Grimório de Comandos')
      .setDescription('Os feitiços básicos pra sobreviver no reino de gelo.')
      .addFields(
        { name: '🔐 Entrar', value: 'Primeira vez: `/register senha senha`\nDepois: `/login senha`', inline: true },
        { name: '🏠 Casa', value: '`/sethome` marca\n`/home` volta\n`/delhome` apaga', inline: true },
        { name: '🏰 Castelo', value: '`/spawn` te leva de volta', inline: true },
        { name: '🤝 Teleporte', value: '`/tpa nick` pede\n`/tpaccept` aceita', inline: true },
        { name: '💰 Dinheiro', value: '`/money` saldo\n`/pay nick valor`\n`/baltop` ranking\nNovato começa com $100', inline: true },
        { name: '💬 Chat', value: 'Normal é local (100 blocos)\n`!` na frente fala no global\n`/msg nick` e `/r`', inline: true },
        { name: '🏪 Lojas', value: 'Só nos NPCs do spawn: Bruxa (poções e feitiços), Ferreiro (armas, armaduras, ferramentas, mesa de encantamento), Açougueiro (comida) e Minerador (minérios e pedras).' },
        { name: '🛡️ Proteger a base', value: 'Pá de ouro na mão, botão direito em dois cantos opostos do terreno.' },
        { name: '🪦 Morreu?', value: 'Teus itens ficam num túmulo onde tu caiu. Só o dono abre.' },
        { name: '🎨 Extras', value: '`/skin NickDaConta` copia uma skin\n`/sb` esconde o placar lateral' },
        { name: '🚫 Proibido', value: 'Hack, xray, grief, roubo, spam e divulgação. O server tem anticheat e anti-xray ligados.' },
      )
      .setFooter({ text: 'Dúvida em algum comando? Abre um ticket de 🛡️ Suporte geral' }),
  },

  guarda: {
    canal: '1579226753593909318', // 🚨moderadores-chat
    embed: new EmbedBuilder()
      .setColor(DARK)
      .setTitle('🎫 Manual da Guarda: tickets')
      .setDescription(`Os tickets abrem na categoria **🎫 Tickets** e marcam a staff. Tudo que fecha vai com a conversa inteira pro <#${CH.logs}>.`)
      .addFields(
        {
          name: '🙋 Atender',
          value: [
            '**Assumir**: marca que tu tá cuidando, pra ninguém atender em dobro',
            '**Adicionar membro**: puxa testemunha ou outro guarda pro canal',
            '**Fechar**: pede confirmação, salva a conversa e manda cópia pro jogador',
          ].join('\n'),
        },
        {
          name: '⌨️ Comandos',
          value: [
            '`/ticket add @user` e `/ticket remove @user`',
            '`/ticket fechar motivo`',
            '`/ticket renomear nome`',
            '`/ticket config` mostra a configuração',
          ].join('\n'),
        },
        {
          name: '🔑 Recuperar conta',
          value: 'Confere se a pessoa é a dona do nick e reseta pelo console:\n`/authme password <nick> <senhanova>`\nPassa a senha nova no ticket e pede pra ela trocar depois.',
        },
        {
          name: '⏳ Ticket parado',
          value: 'Depois de 48h sem mensagem a Sayuri avisa. Se ninguém responder em 12h, fecha sozinho.',
        },
      )
      .setFooter({ text: 'Denúncia: confere com espectador e /invsee antes de punir' }),
  },

  anuncio: {
    canal: '1579226261400715455', // 📢novidades-e-avisos
    embed: new EmbedBuilder()
      .setColor(RED)
      .setTitle('🎫 Chegou a Central de Suporte')
      .setDescription([
        'A Sayuri agora cuida do atendimento do castelo. 🏰',
        '',
        'Deu problema, achou bug, viu alguém trapaceando ou esqueceu a senha do `/login`? Abre um **ticket** e cai num canal privado com a staff, sem expor nada no chat.',
        '',
        `👉 <#${CH.abrirTicket}>`,
      ].join('\n'))
      .setFooter({ text: 'Equipe SDY' }),
  },
};

const args = process.argv.slice(2);
if (args[0] === '--ver' || !args.length) {
  for (const [k, m] of Object.entries(MENSAGENS)) {
    console.log(`\n=== ${k} -> ${m.canal}`);
    console.log(JSON.stringify(m.embed.toJSON(), null, 2));
  }
  process.exit(0);
}

const keys = args[0] === '--todos' ? Object.keys(MENSAGENS) : args;
const rest = new REST().setToken(process.env.DISCORD_TOKEN);
for (const k of keys) {
  const m = MENSAGENS[k];
  if (!m) { console.error(`❌ Chave desconhecida: ${k}`); continue; }
  try {
    const msg = await rest.post(Routes.channelMessages(m.canal), { body: { embeds: [m.embed.toJSON()] } });
    console.log(`✅ ${k} enviado (${msg.id})`);
  } catch (err) {
    console.error(`❌ ${k}:`, err.message);
  }
}
