// =====================================================
//  VAG_Control.ino - Sketch Arduino pour recevoir les commandes du site
//  + Suiveur de ligne + Mode Manuel
// =====================================================

#include <Servo.h>

// ---------- PINS DU ROBOT
const int CAPTEUR_GAUCHE = 2;
const int CAPTEUR_DROIT  = 4;
const int TRIG_PIN = 13;
const int ECHO_PIN = 12;
const int RELAIS_IN1 = 10;
const int RELAIS_IN2 = 11;
const int SERVO_PIN = 9;
const int BUZZER_PIN = 3;

// ---------- CONSTANTES
#define NOIR  HIGH
#define BLANC LOW
#define MOTEUR_MARCHE LOW
#define MOTEUR_ARRET  HIGH
#define SERVO_NEUTRE 90
#define SERVO_ACTION 45

// Notes pour la mélodie de démarrage
#define NOTE_C4  262
#define NOTE_D4  294
#define NOTE_E4  330
#define NOTE_F4  349
#define NOTE_G4  392
#define NOTE_A4  440
#define NOTE_B4  494
#define NOTE_C5  523

// ---------- OBJETS
Servo monServo;

// ---------- VARIABLES
String receivedCommand = "";
bool isRunning = false;
const int DISTANCE_SECURITE = 15;
unsigned long momentDebutBlanc = 0;

// Fonction pour jouer la mélodie de démarrage
void jouerMelodieDemarrage() {
  int melody[] = { NOTE_C4, NOTE_E4, NOTE_G4, NOTE_C5, NOTE_G4, NOTE_C5 };
  int noteDurations[] = { 4, 4, 4, 2, 4, 2 }; // 4 = noire, 2 = blanche
  
  for (int thisNote = 0; thisNote < 6; thisNote++) {
    int noteDuration = 1000 / noteDurations[thisNote];
    tone(BUZZER_PIN, melody[thisNote], noteDuration);
    
    int pauseBetweenNotes = noteDuration * 1.30;
    delay(pauseBetweenNotes);
    
    noTone(BUZZER_PIN);
  }
}

void setup() {
  // Initialisation des pins du robot
  pinMode(CAPTEUR_GAUCHE, INPUT);
  pinMode(CAPTEUR_DROIT, INPUT);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RELAIS_IN1, OUTPUT);
  pinMode(RELAIS_IN2, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  monServo.attach(SERVO_PIN);
  monServo.write(SERVO_NEUTRE);
  arreter();

  // Initialisation de la communication série (même baud rate que le backend !)
  Serial.begin(9600);
  while (!Serial) {
    ; // Attend que le port série soit prêt
  }
  Serial.println("✅ Arduino prêt !");
  Serial.println("Attente de commandes...");
  
  // Jouer la mélodie de démarrage
  jouerMelodieDemarrage();
}

unsigned long lastTelemetryTime = 0;
const long TELEMETRY_INTERVAL = 3000; // Envoie télémétrie toutes les 3 SECONDES (beaucoup moins souvent)

void loop() {
  // Lecture des données série
  if (Serial.available() > 0) {
    receivedCommand = Serial.readStringUntil('\n');
    receivedCommand.trim();
    traiterCommande(receivedCommand);
  }

  // Si isRunning est true, on exécute le suiveur de ligne
  if (isRunning) {
    executerSuiveurDeLigne();
  }

  // Envoie de la télémétrie périodiquement (seulement la distance)
  unsigned long currentMillis = millis();
  if (currentMillis - lastTelemetryTime >= TELEMETRY_INTERVAL) {
    lastTelemetryTime = currentMillis;
    
    long distance = mesurerDistance();
    
    // Format simplifié: TELEMETRIE|distance
    Serial.print("TELEMETRIE|");
    Serial.println(distance);
  }
}

// =====================================================
//  Fonction pour traiter les commandes
// =====================================================
void traiterCommande(String cmd) {
  Serial.print("📥 Commande reçue: ");
  Serial.println(cmd);

  if (cmd == "START_AUTO_SIMPLE" || cmd.startsWith("START_AUTO:")) {
    if (cmd.startsWith("START_AUTO:")) {
      String ligne = cmd.substring(11);
      Serial.print("🔵 Lancement AUTO sur ");
      Serial.println(ligne);
    } else {
      Serial.println("🔵 Lancement AUTO Simple");
    }
    isRunning = true;
    momentDebutBlanc = 0;
    Serial.println("▶️ Suiveur de ligne activé");
  }
  else if (cmd == "STOP") {
    Serial.println("🔴 Arrêt du système");
    isRunning = false;
    arreter();
    monServo.write(SERVO_NEUTRE);
    digitalWrite(BUZZER_PIN, LOW);
  }
  // ------------------------------
  //  Commandes MANUELLES
  // ------------------------------
  else if (cmd == "MANUEL:AVANCER") {
    Serial.println("⬆️ Manuelle: Avancer");
    avancer();
  }
  else if (cmd == "MANUEL:RECULER") {
    Serial.println("⬇️ Manuelle: Reculer");
    reculer();
  }
  else if (cmd == "MANUEL:GAUCHE") {
    Serial.println("⬅️ Manuelle: Gauche");
    tournerGauche();
  }
  else if (cmd == "MANUEL:DROITE") {
    Serial.println("➡️ Manuelle: Droite");
    tournerDroit();
  }
  else if (cmd == "MANUEL:STOP") {
    Serial.println("⏹️ Manuelle: Stop");
    arreter();
  }
  else {
    Serial.print("❌ Commande inconnue: ");
    Serial.println(cmd);
  }
}

// =====================================================
//  Fonctions du suiveur de ligne
// =====================================================
void executerSuiveurDeLigne() {
  long distance = mesurerDistance();
  if (distance > 0 && distance <= DISTANCE_SECURITE) {
    arreter();
    delay(3000);
    while (mesurerDistance() <= DISTANCE_SECURITE) {
      for (int i=0; i<200; i++) {
        digitalWrite(BUZZER_PIN, HIGH); delay(1);
        digitalWrite(BUZZER_PIN, LOW); delay(1);
      }
      delay(1300);
    }
  }

  int etatGauche = digitalRead(CAPTEUR_GAUCHE);
  int etatDroit  = digitalRead(CAPTEUR_DROIT);

  if (etatGauche == NOIR || etatDroit == NOIR) {
    momentDebutBlanc = 0;

    if (etatGauche == NOIR && etatDroit == NOIR) {
      avancer();
    } else if (etatGauche == NOIR && etatDroit == BLANC) {
      tournerGauche();
    } else {
      tournerDroit();
    }
  } else {
    if (momentDebutBlanc == 0) {
      momentDebutBlanc = millis();
    }
    if (millis() - momentDebutBlanc > 300) {
      arreter();
      monServo.write(SERVO_ACTION);
      Serial.println("Fin de ligne confirmée.");
    }
  }
  delay(10);
}

// =====================================================
//  Fonctions de contrôle des moteurs
// =====================================================
void avancer() {
  monServo.write(SERVO_NEUTRE);
  digitalWrite(RELAIS_IN1, MOTEUR_MARCHE);
  digitalWrite(RELAIS_IN2, MOTEUR_MARCHE);
}

void reculer() {
  monServo.write(SERVO_NEUTRE);
  // Inversion des relais pour reculer
  digitalWrite(RELAIS_IN1, MOTEUR_ARRET);
  digitalWrite(RELAIS_IN2, MOTEUR_ARRET);
  // Note: Si ton relais est activé à l'état opposé, tu peux adapter ici !
  // Par exemple, si reculer = IN1=HIGH et IN2=LOW, remplace par:
  // digitalWrite(RELAIS_IN1, MOTEUR_ARRET);
  // digitalWrite(RELAIS_IN2, MOTEUR_MARCHE);
}

void tournerGauche() {
  monServo.write(SERVO_NEUTRE);
  digitalWrite(RELAIS_IN1, MOTEUR_ARRET);
  digitalWrite(RELAIS_IN2, MOTEUR_MARCHE);
}

void tournerDroit() {
  monServo.write(SERVO_NEUTRE);
  digitalWrite(RELAIS_IN1, MOTEUR_MARCHE);
  digitalWrite(RELAIS_IN2, MOTEUR_ARRET);
}

void arreter() {
  digitalWrite(RELAIS_IN1, MOTEUR_ARRET);
  digitalWrite(RELAIS_IN2, MOTEUR_ARRET);
}

long mesurerDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duree = pulseIn(ECHO_PIN, HIGH, 20000);
  if (duree == 0) return 400;
  return duree * 0.034 / 2;
}
