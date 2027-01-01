
# ITEC VAG - Projet de Robot Suiveur de Ligne

Projet de robot VAG (Vehicle Autonome Guidé) avec interface web, contrôlable via un Raspberry Pi et un Arduino.

## Fonctionnalités

- 🚗 Suiveur de ligne automatique
- 🎮 Contrôle manuel (joystick + clavier)
- 📊 Télémétrie en temps réel (distance)
- 🔐 Connexion avec mot de passe
- 📱 Interface Desktop 
- 🔄 Reconnexion automatique Arduino
- 📶 Hotspot WiFi intégré (pour accéder au site sans internet)
- 🔧 Services systemd pour démarrage automatique

## Prérequis

### Matériel
- Arduino Uno (ou compatible)
- Raspberry Pi (tous modèles avec GPIO)
- Capteurs de ligne TCRT5000 (x2)
- Capteur ultrason HC-SR04
- Moteurs CC + relais
- Servomoteur
- Câble USB (Arduino ↔ Raspberry Pi)

### Logiciel
- Arduino IDE
- Node.js (v22+) sur Raspberry Pi
- npm
- nginx
- hostapd
- dnsmasq

## Structure du projet

```
ITEC/
├── arduino/
│   ├── VAG_Control/          # Sketch Arduino principal
│   └── Test_Communication/   # Sketch de test
├── backend/
│   ├── websocket-server.js   # Serveur WebSocket (Node.js)
│   └── package.json
├── src/
│   ├── App.jsx                # Frontend React
│   ├── main.jsx
│   └── styles.css
├── public/
│   └── img/                   # Images
├── index.html
└── package.json
```

## Installation & Configuration

### 1. Arduino

1. Ouvre `arduino/VAG_Control/VAG_Control.ino` dans l'Arduino IDE
2. Sélectionne ton modèle Arduino et le port
3. Téléverse le sketch

### 2. Raspberry Pi

#### Installation des dépendances Backend
```bash
cd backend
npm install
```

#### Installation des dépendances Frontend
```bash
cd ..
npm install
```

#### Jeton de pilotage (obligatoire)
Le backend refuse de démarrer sans jeton. Crée le fichier `backend/.env` :
```bash
cd backend
cp .env.example .env
openssl rand -hex 16   # copie le résultat dans WS_TOKEN
nano .env
chmod 600 .env
```
Ce jeton est demandé à l'ouverture du pannel, puis gardé jusqu'à la fermeture de l'onglet.

Par défaut, seules les pages servies par le Raspberry Pi lui-même peuvent se connecter. Pour autoriser d'autres adresses, renseigne `ALLOWED_ORIGINS` dans `backend/.env`.

## Utilisation

### Lancer le backend WebSocket
```bash
cd backend
npm start
```

### Lancer le frontend (développement)
```bash
npm run dev -- --host 0.0.0.0
```

Accès au site : `http://[IP_DU_RASPBERRY]:5173`

### Lancer le frontend (production)
```bash
# Construire le projet
npm run build

# Lancer le serveur preview
npm run preview -- --port 5173 --host 0.0.0.0
```

## Configuration nginx + Hotspot WiFi (production)

### 1. Installer les paquets nécessaires
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y hostapd dnsmasq nginx iptables
```

### 2. Configurer l'IP statique (systemd)
Créer un service systemd pour assigner l'IP statique `192.168.4.1` à `wlan0` :

```bash
sudo nano /etc/systemd/system/hotspot-ip.service
```

Contenu :
```ini
[Unit]
Description=Assigne IP statique à wlan0 pour le hotspot
After=network.target hostapd.service

[Service]
Type=oneshot
ExecStart=/sbin/ip addr add 192.168.4.1/24 dev wlan0
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

Activer le service :
```bash
sudo systemctl daemon-reload
sudo systemctl enable hotspot-ip.service
sudo systemctl start hotspot-ip.service
```

### 3. Configurer hostapd (point d'accès WiFi)
```bash
sudo nano /etc/hostapd/hostapd.conf
```

Contenu :
```ini
interface=wlan0
driver=nl80211
ssid=VAG-I2D
hw_mode=g
channel=6
country_code=FR
macaddr_acl=0
auth_algs=1
ignore_broadcast_ssid=0
```

Indiquer le chemin du fichier à hostapd :
```bash
sudo nano /etc/default/hostapd
```
Décommenter et modifier :
```
DAEMON_CONF="/etc/hostapd/hostapd.conf"
```

### 4. Configurer dnsmasq (DHCP + DNS)
```bash
sudo mv /etc/dnsmasq.conf /etc/dnsmasq.conf.bak
sudo nano /etc/dnsmasq.conf
```

Contenu :
```ini
interface=wlan0
dhcp-range=192.168.4.2,192.168.4.20,255.255.255.0,24h
address=/#/192.168.4.1
```

### 5. Configurer nginx
Builder le projet et copier les fichiers dans `/var/www/html` :
```bash
npm run build
sudo rm -rf /var/www/html/*
sudo cp -r dist/* /var/www/html/
sudo chown -R www-data:www-data /var/www/html/
```

Configurer nginx :
```bash
sudo nano /etc/nginx/sites-available/default
```

Modifier la ligne `root` :
```nginx
root /var/www/html;
```

Redémarrer nginx :
```bash
sudo systemctl restart nginx
```

### 6. Service systemd pour le backend
Créer un service pour que le backend démarre automatiquement :

```bash
sudo nano /etc/systemd/system/itec-backend.service
```

Contenu (adapte les chemins selon ta configuration) :
```ini
[Unit]
Description=Backend ITEC
After=network.target

[Service]
Type=simple
User=rom1
WorkingDirectory=/home/rom1/Desktop/ITEC/backend
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Activer le service :
```bash
sudo systemctl daemon-reload
sudo systemctl enable itec-backend.service
sudo systemctl start itec-backend.service
```

### 7. Activer et démarrer tous les services
```bash
sudo systemctl unmask hostapd
sudo systemctl enable hostapd
sudo systemctl enable dnsmasq
sudo systemctl enable nginx
sudo reboot
```

## Notes

- Le mot de passe par défaut est : `itec`. Il masque seulement l'interface : c'est le jeton `WS_TOKEN` qui protège le pilotage
- Pour modifier le mot de passe, édite la variable `expected` dans `src/App.jsx`
- Pour mettre à jour le site, rebuild le projet et recopier dans `/var/www/html`

## Auteurs

|[@Julien48003](https://github.com/Julien48003) | [@RoroTroBo](https://github.com/Rm-dn2021) |
| :----: | :----: |
|<img src="https://github.com/Julien48003.png?size=115" width=115> | <img src="https://github.com/Rm-dn2021.png?size=115" width=115> |
