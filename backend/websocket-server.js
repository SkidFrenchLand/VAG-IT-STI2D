
import { WebSocketServer } from 'ws';
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';

const WEBSOCKET_PORT = 3002;
const SERIAL_PORT_PATH = '/dev/ttyACM0';
const BAUD_RATE = 9600;
const RECONNECT_INTERVAL = 2000;

let serialPort = null;
let reconnectTimer = null;

const wss = new WebSocketServer({ port: WEBSOCKET_PORT });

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
          wss.clients.forEach((client) => {
            if (client.readyState === 1) {
              client.send(JSON.stringify({ type: 'telemetry', data: telemetry }));
            }
          });
          return;
        }
      }
      
      wss.clients.forEach((client) => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({ type: 'arduino', message }));
        }
      });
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
  console.log('✅ Nouveau client WebSocket connecté');

  ws.on('message', (data) => {
    try {
      const parsed = JSON.parse(data.toString());
      if (parsed.type === 'command') {
        const command = parsed.command;
        console.log(`📤 Commande reçue: ${command}`);
        
        if (serialPort && serialPort.isOpen) {
          const commandToSend = `${command.trim()}\n`;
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
    console.log('👋 Client WebSocket déconnecté');
  });
});

connectSerial();
