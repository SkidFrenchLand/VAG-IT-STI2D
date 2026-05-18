
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';
import readline from 'readline';

// Configuration
const SERIAL_PORT = '/dev/ttyACM0';
const BAUD_RATE = 9600;

// Interface pour taper des commandes dans le terminal
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('========================================');
console.log('🔧 Contrôle Arduino direct');
console.log('Port:', SERIAL_PORT);
console.log('========================================\n');

// Initialisation du port série
let port;
try {
  port = new SerialPort({ path: SERIAL_PORT, baudRate: BAUD_RATE });
  console.log(`✅ Connecté à l'Arduino !\n`);
} catch (err) {
  console.error('❌ Erreur connexion:', err.message);
  process.exit(1);
}

// Lire les réponses de l'Arduino
const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));
parser.on('data', (data) => {
  console.log(`📥 Arduino dit: ${data.trim()}`);
});

// Envoyer une commande à l'Arduino
function envoyerCommande(cmd) {
  const cmdComplete = `${cmd.trim()}\n`;
  port.write(cmdComplete, (err) => {
    if (err) console.error('❌ Erreur envoi:', err.message);
    else console.log(`📤 Tu as envoyé: ${cmd.trim()}`);
  });
}

// Invite de commande dans le terminal
console.log('💬 Tapes une commande (ex: START_AUTO_SIMPLE, STOP, MANUEL:AVANCER)');
console.log('   (CTRL+C pour quitter)\n');

rl.on('line', (input) => {
  if (input.trim()) envoyerCommande(input);
});

rl.on('close', () => {
  console.log('\n👋 Déconnexion...');
  port.close();
  process.exit(0);
});
