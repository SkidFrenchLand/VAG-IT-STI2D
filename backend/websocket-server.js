
import { createHash, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';

const WEBSOCKET_PORT = 3002;
const SERIAL_PORT_PATH = '/dev/ttyACM0';
const BAUD_RATE = 9600;
const RECONNECT_INTERVAL = 2000;

const AUTH_TIMEOUT = 5000;
const MAX_MESSAGE_SIZE = 1024;
const MIN_TOKEN_LENGTH = 16;
const CLOSE_UNAUTHORIZED = 4401;

// Seules ces commandes sont transmises à l'Arduino.
// Les lignes doivent correspondre aux options du <select> de src/App.jsx.
const ALLOWED_COMMANDS = new Set([
  'START_AUTO_SIMPLE',
  'START_AUTO:Ligne Noire ⚫️',
  'START_AUTO:Ligne Rouge 🟥',
  'START_AUTO:Ligne Bleue 🔵',
  'STOP',
  'MANUEL:AVANCER',
  'MANUEL:RECULER',
  'MANUEL:GAUCHE',
  'MANUEL:DROITE',
  'MANUEL:STOP',
]);

try {
  process.loadEnvFile(new URL('.env', import.meta.url));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const WS_TOKEN = process.env.WS_TOKEN || '';
if (WS_TOKEN.length < MIN_TOKEN_LENGTH) {
  console.error(`❌ WS_TOKEN absent ou trop court (${MIN_TOKEN_LENGTH} caractères minimum).`);
  console.error('   Copie backend/.env.example vers backend/.env et génère un jeton.');
  process.exit(1);
}

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const sha256 = (value) => createHash('sha256').update(value).digest();
const TOKEN_HASH = sha256(WS_TOKEN);

function isValidToken(token) {
  return typeof token === 'string' && timingSafeEqual(sha256(token), TOKEN_HASH);
}

// Par défaut, le site doit être servi par la même machine que ce serveur
// (le port peut différer). ALLOWED_ORIGINS remplace cette règle.
function isAllowedOrigin(origin, host) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.length > 0) return ALLOWED_ORIGINS.includes(origin);
  try {
    return new URL(origin).hostname === new URL(`http://${host}`).hostname;
  } catch {
    return false;
  }
}

let serialPort = null;
let reconnectTimer = null;

const wss = new WebSocketServer({
  port: WEBSOCKET_PORT,
  maxPayload: MAX_MESSAGE_SIZE,
  verifyClient: ({ origin, req }) => {
    const allowed = isAllowedOrigin(origin, req.headers.host);
    if (!allowed) console.warn(`⛔ Origine refusée: ${origin || '(absente)'}`);
    return allowed;
  },
});

const authenticatedClients = new Set();

function broadcast(payload) {
  const text = JSON.stringify(payload);
  authenticatedClients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(text);
    }
  });
}

console.log('\n========================================');
console.log(`🚀 Serveur WebSocket prêt !`);
console.log(`   Port: ${WEBSOCKET_PORT}`);
console.log(`   Local: ws://localhost:${WEBSOCKET_PORT}`);
console.log(`   Réseau: ws://[IP_DU_RASPBERRY]:${WEBSOCKET_PORT}`);
console.log(`========================================\n`);

function connectSerial() {
  if (serialPort && serialPort.isOpen) {
    return;
  }

  try {
    console.log(`🔍 Tentative de connexion à ${SERIAL_PORT_PATH}...`);
    serialPort = new SerialPort({
      path: SERIAL_PORT_PATH,
      baudRate: BAUD_RATE,
    });

    console.log(`✅ Port série ouvert sur ${SERIAL_PORT_PATH} à ${BAUD_RATE} bauds`);

    const parser = serialPort.pipe(new ReadlineParser({ delimiter: '\n' }));
    parser.on('data', (data) => {
      const message = data.toString().trim();
      console.log(`📥 Arduino: ${message}`);
      
      if (message.startsWith('TELEMETRIE|')) {
        const parts = message.split('|');
        if (parts.length === 2) {
          const telemetry = {
            distance: parseFloat(parts[1])
          };
          broadcast({ type: 'telemetry', data: telemetry });
          return;
        }
      }
      
      broadcast({ type: 'arduino', message });
    });

    serialPort.on('error', (err) => {
      console.error('❌ Erreur port série:', err.message);
      scheduleReconnect();
    });

    serialPort.on('close', () => {
      console.warn('⚠️ Port série fermé');
      scheduleReconnect();
    });

  } catch (err) {
    console.error(`❌ Erreur ouverture port série:`, err.message);
    scheduleReconnect();
  }
}

function scheduleReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
  }
  console.log(`⏳ Reconnexion dans ${RECONNECT_INTERVAL / 1000} secondes...`);
  reconnectTimer = setTimeout(connectSerial, RECONNECT_INTERVAL);
}

wss.on('connection', (ws) => {
  console.log('🔌 Nouveau client WebSocket, en attente du jeton');

  const authTimer = setTimeout(() => {
    ws.close(CLOSE_UNAUTHORIZED, 'Authentification requise');
  }, AUTH_TIMEOUT);

  // Sans ce gestionnaire, un message trop gros ou mal formé arrête le serveur.
  ws.on('error', (err) => {
    console.error('❌ Erreur client WebSocket:', err.message);
  });

  ws.on('message', (data) => {
    try {
      const parsed = JSON.parse(data.toString());

      if (!authenticatedClients.has(ws)) {
        // Des messages peuvent encore arriver pendant la fermeture.
        if (ws.readyState !== 1) return;
        clearTimeout(authTimer);
        if (parsed?.type === 'auth' && isValidToken(parsed.token)) {
          authenticatedClients.add(ws);
          console.log('✅ Client authentifié');
          ws.send(JSON.stringify({ type: 'auth_ok' }));
        } else {
          console.warn('⛔ Authentification refusée');
          ws.close(CLOSE_UNAUTHORIZED, 'Jeton invalide');
        }
        return;
      }

      if (parsed?.type === 'command') {
        const command = parsed.command;
        if (!ALLOWED_COMMANDS.has(command)) {
          console.warn('⛔ Commande refusée');
          ws.send(JSON.stringify({ type: 'error', message: 'Commande non autorisée' }));
          return;
        }
        console.log(`📤 Commande reçue: ${command}`);
        
        if (serialPort && serialPort.isOpen) {
          const commandToSend = `${command}\n`;
          serialPort.write(commandToSend, (err) => {
            if (err) {
              console.error('❌ Erreur envoi à Arduino:', err.message);
              ws.send(JSON.stringify({ type: 'error', message: err.message }));
            } else {
              ws.send(JSON.stringify({ type: 'success', command_sent: command }));
            }
          });
        } else {
          console.log(`📡 [SIMULATION] Commande: ${command}`);
          ws.send(JSON.stringify({ type: 'success', command_sent: command, simulated: true }));
        }
      }
    } catch (err) {
      console.error('❌ Erreur message WebSocket:', err.message);
    }
  });

  ws.on('close', () => {
    clearTimeout(authTimer);
    authenticatedClients.delete(ws);
    console.log('👋 Client WebSocket déconnecté');
  });
});

connectSerial();
