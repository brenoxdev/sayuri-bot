// Opcional: manda a despedida à mão, só pela API. O bot já manda sozinho ao ligar.
// Uso:  node scripts/despedida-ia.js [canalId]   |   node scripts/despedida-ia.js --ver
import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { buildFarewellEmbed } from '../modules/farewell.js';

const arg = process.argv[2];
const embed = buildFarewellEmbed().toJSON();
if (arg === '--ver') {
  console.log(JSON.stringify(embed, null, 2));
  process.exit(0);
}
const channelId = arg || process.env.FAREWELL_CHANNEL_ID || process.env.CHAT_CHANNEL_ID;
try {
  await new REST().setToken(process.env.DISCORD_TOKEN).post(Routes.channelMessages(channelId), { body: { embeds: [embed] } });
  console.log(`✅ Despedida enviada no canal ${channelId}`);
} catch (err) {
  console.error('❌ Erro ao enviar:', err.message);
  process.exit(1);
}
