
# ITEC VAG - Projet de Robot Suiveur de Ligne

Projet de robot VAG (Vehicle Autonome Guidé) avec interface web, contrôlable via un Raspberry Pi et un Arduino.

## Fonctionnalités

- 🚗 Suiveur de ligne automatique
- 🎮 Contrôle manuel (joystick + clavier)
- 📊 Télémétrie en temps réel (distance)
- 🔐 Connexion avec mot de passe
- 📱 Interface responsive (mobile & desktop)
- 🔄 Reconnexion automatique Arduino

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
- Node.js (v16+) sur Raspberry Pi
- npm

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
├── package.json
└── README_ARDUINO.md          # Guide Arduino détaillé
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

## Configuration nginx (pour production)

Pour utiliser nginx avec un hotspot wifi (dnsmasq), servez le dossier `dist/` :

Exemple de configuration nginx (`/etc/nginx/sites-available/vag`) :
```nginx
server {
    listen 80;
    server_name _;

    root /home/pi/ITEC/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Active la configuration :
```bash
sudo ln -s /etc/nginx/sites-available/vag /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Notes

- Le mot de passe par défaut est : `itec`
- Pour modifier le mot de passe, édite la variable `expected` dans `src/App.jsx`
- Voir `README_ARDUINO.md` pour le guide de câblage Arduino ↔ Raspberry Pi

## Auteurs

|[@Julien48003](https://github.com/Julien48003) |                                                                    
| :----: |
|<img src="https://github.com/Julien48003.png?size=115" width=115> | 
|[@RoroTroBo](https://github.com/Rm-dn2021) |                                                                    
| :----: |
|<img src="https://github.com/Rm-dn2021.png?size=115" width=115> | 
