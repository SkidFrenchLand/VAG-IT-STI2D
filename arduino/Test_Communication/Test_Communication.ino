
// =====================================================
//  Test_Communication.ino - Sketch de test pour Arduino
//  Envoie un heartbeat et répond à la commande PING
// =====================================================

unsigned long previousMillis = 0;
const long interval = 2000; // Envoie un heartbeat toutes les 2 secondes
String receivedCommand = "";

void setup() {
  Serial.begin(9600);
  while (!Serial) {
    ; // Attend que le port série soit prêt
  }
  Serial.println("✅ Arduino TEST prêt !");
  Serial.println("Commandes disponibles : PING");
}

void loop() {
  // Lecture des données série
  if (Serial.available() > 0) {
    receivedCommand = Serial.readStringUntil('\n');
    receivedCommand.trim();
    
    Serial.print("📥 Commande reçue: ");
    Serial.println(receivedCommand);
    
    // Traitement des commandes
    if (receivedCommand == "PING") {
      Serial.println("PONG");
    } else {
      Serial.print("❌ Commande inconnue: ");
      Serial.println(receivedCommand);
    }
  }

  // Envoie un heartbeat périodiquement
  unsigned long currentMillis = millis();
  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;
    Serial.println("💓 Heartbeat Arduino");
  }
}

