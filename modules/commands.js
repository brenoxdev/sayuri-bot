// Comandos slash da Sayuri. O bot registra sozinho ao ligar (registerCommands),
// então na ShardCloud não precisa rodar nada no terminal.
import { REST, Routes, SlashCommandBuilder, ChannelType } from 'discord.js';
import { CATEGORIES } from './tickets.js';

export const commands = [
  new SlashCommandBuilder()
    .setName('cargo')
    .setDescription('Gerencia cargos de um usuário')
    .addSubcommand(sub => sub
      .setName('adicionar')
      .setDescription('Adiciona um cargo a um usuário')
      .addUserOption(opt => opt.setName('usuario').setDescription('Usuário alvo').setRequired(true))
      .addRoleOption(opt => opt.setName('cargo').setDescription('Cargo a adicionar').setRequired(true))
    )
    .addSubcommand(sub => sub
      .setName('remover')
      .setDescription('Remove um cargo de um usuário')
      .addUserOption(opt => opt.setName('usuario').setDescription('Usuário alvo').setRequired(true))
      .addRoleOption(opt => opt.setName('cargo').setDescription('Cargo a remover').setRequired(true))
    ),

  new SlashCommandBuilder()
    .setName('falar')
    .setDescription('Bot fala um texto no canal de voz')
    .addStringOption(opt =>
      opt.setName('texto').setDescription('O que o bot vai falar').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Central de Suporte SDY (staff)')
    .addSubcommand(sub => sub.setName('painel').setDescription('Envia o painel de abertura de tickets neste canal'))
    .addSubcommand(sub => sub.setName('add').setDescription('Adiciona alguém a este ticket')
      .addUserOption(opt => opt.setName('usuario').setDescription('Quem entra').setRequired(true)))
    .addSubcommand(sub => sub.setName('remove').setDescription('Remove alguém deste ticket')
      .addUserOption(opt => opt.setName('usuario').setDescription('Quem sai').setRequired(true)))
    .addSubcommand(sub => sub.setName('fechar').setDescription('Fecha este ticket')
      .addStringOption(opt => opt.setName('motivo').setDescription('Motivo do fechamento').setMaxLength(300)))
    .addSubcommand(sub => sub.setName('renomear').setDescription('Renomeia o canal deste ticket')
      .addStringOption(opt => opt.setName('nome').setDescription('Novo nome').setRequired(true).setMaxLength(90)))
    .addSubcommand(sub => sub.setName('config').setDescription('Mostra ou muda a config (rode sem opções pra ver)')
      .addChannelOption(opt => opt.setName('logs').setDescription('Canal de logs da staff').addChannelTypes(ChannelType.GuildText))
      .addChannelOption(opt => opt.setName('categoria').setDescription('Categoria onde os tickets são criados').addChannelTypes(ChannelType.GuildCategory))
      .addRoleOption(opt => opt.setName('cargo_adm').setDescription('Cargo de ADM'))
      .addRoleOption(opt => opt.setName('cargo_mod').setDescription('Cargo de MOD'))
      .addIntegerOption(opt => opt.setName('inatividade_horas').setDescription('Horas sem mensagem até o aviso (padrão 48)').setMinValue(1).setMaxValue(336))
      .addIntegerOption(opt => opt.setName('cooldown_minutos').setDescription('Espera pra abrir outro ticket (padrão 10)').setMinValue(0).setMaxValue(1440))
      .addStringOption(opt => opt.setName('endereco').setDescription('IP do servidor de Minecraft'))
      .addStringOption(opt => opt.setName('porta_bedrock').setDescription('Porta Bedrock (padrão 19132)')))
    .addSubcommand(sub => sub.setName('ping').setDescription('Escolhe qual cargo é chamado em cada categoria')
      .addStringOption(opt => opt.setName('categoria').setDescription('Categoria do ticket').setRequired(true)
        .addChoices(...Object.entries(CATEGORIES).map(([value, c]) => ({ name: `${c.emoji} ${c.label}`, value }))))
      .addRoleOption(opt => opt.setName('cargo').setDescription('Cargo a chamar (vazio volta pro padrão da staff)'))),

].map(cmd => cmd.toJSON());

export async function registerCommands(clientId = process.env.CLIENT_ID) {
  const rest = new REST().setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationGuildCommands(clientId, process.env.GUILD_ID), { body: commands });
  console.log(`✅ ${commands.length} slash commands registrados`);
}
