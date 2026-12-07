// Opcional: o bot já registra os comandos ao ligar. Use só se quiser registrar à mão.
import 'dotenv/config';
import { registerCommands } from './modules/commands.js';

try {
  await registerCommands();
} catch (err) {
  console.error('❌ Erro ao registrar commands:', err);
  process.exit(1);
}
