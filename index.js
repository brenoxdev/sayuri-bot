import 'dotenv/config';
import { Client, GatewayIntentBits, Partials } from 'discord.js';
import { setupLeveling } from './modules/leveling.js';
import { setupRoles } from './modules/roles.js';
import { setupReactionRoles } from './modules/reaction-roles.js';
import { setupMusic } from './modules/music.js';
import { setupTikTokLive } from './modules/tiktok-live.js';
import { setupTTS } from './modules/tts.js';
import { setupFreeGames } from './modules/free-games.js';
import { setupWelcome } from './modules/welcome.js';
import { setupHelp } from './modules/help.js';
import { setupTickets } from './modules/tickets.js';
import { registerCommands } from './modules/commands.js';
import { sendFarewellOnce } from './modules/farewell.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildPresences,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

client.once('clientReady', async () => {
  console.log(`✅ Bot online: ${client.user.tag}`);
  await registerCommands(client.user.id).catch(err => console.error('❌ Erro ao registrar commands:', err.message));
  await sendFarewellOnce(client);
});

setupLeveling(client);
setupRoles(client);
setupReactionRoles(client);
setupFreeGames(client);
setupMusic(client);
setupTikTokLive(client);
setupTTS(client);
setupWelcome(client);
setupHelp(client);
setupTickets(client);


client.login(process.env.DISCORD_TOKEN);