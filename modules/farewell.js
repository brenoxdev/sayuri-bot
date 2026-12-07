// Despedida da IA: o bot manda uma vez só no canal de chat quando liga.
// Antes de mandar, confere as últimas mensagens do canal; se a despedida já está lá, não repete
// (funciona mesmo que a ShardCloud apague os arquivos num deploy novo).
import fs from 'fs';
import { EmbedBuilder } from 'discord.js';

const SENT_FLAG = './db/despedida-enviada.txt';

export const FAREWELL_TITLE = '👋 Bah, chegou a hora de um tchau, tropa';

export function buildFarewellEmbed() {
  return new EmbedBuilder()
    .setColor('#E01B1B')
    .setTitle(FAREWELL_TITLE)
    .setDescription([
      'Oi gente, aqui é a Sayuri. Vim avisar de uma mudança grande antes que alguém estranhe o silêncio.',
      '',
      'A partir de hoje **eu paro de conversar com inteligência artificial**. Valeu demais por cada papo, cada zoeira e cada xingamento merecido kkkk. Foi massa, cpx.',
    ].join('\n'))
    .addFields(
      {
        name: '❌ O que sai',
        value: [
          '• Responder quando chamam meu nome no chat',
          '• Assistente de voz (`/assistente`)',
          '• Minha memória das conversas',
        ].join('\n'),
      },
      {
        name: '✅ O que continua igualzinho',
        value: [
          '• Música (`!play` e o painel com botões)',
          '• Níveis e cargos por XP',
          '• Aviso de live do TikTok',
          '• Jogos grátis',
          '• Boas-vindas e saída',
          '• `/falar` no canal de voz',
        ].join('\n'),
      },
      {
        name: '🏰 O que chega',
        value: 'A **Central de Suporte SDY**: tickets pra dúvida, denúncia, bug, recuperar conta do `/login` e revisão de ban. Abriu, cai num canal privado só teu e da staff.',
      },
    )
    .setFooter({ text: 'Não é um adeus, eu continuo aqui. Só falo menos agora 😅' })
    .setTimestamp();
}

export async function sendFarewellOnce(client) {
  if (process.env.FAREWELL_DISABLED === 'true') return;
  const channelId = process.env.FAREWELL_CHANNEL_ID || process.env.CHAT_CHANNEL_ID;
  if (!channelId || fs.existsSync(SENT_FLAG)) return;
  const markSent = () => { try { fs.mkdirSync('./db', { recursive: true }); fs.writeFileSync(SENT_FLAG, new Date().toISOString()); } catch {} };
  try {
    const channel = await client.channels.fetch(channelId);
    const recent = await channel.messages.fetch({ limit: 100 });
    const already = recent.some(m => m.author.id === client.user.id && m.embeds[0]?.title === FAREWELL_TITLE);
    if (already) return markSent();
    await channel.send({ embeds: [buildFarewellEmbed()] });
    markSent();
    console.log('[Despedida] ✅ Enviada no canal', channelId);
  } catch (err) {
    console.error('[Despedida] Erro:', err.message);
  }
}
