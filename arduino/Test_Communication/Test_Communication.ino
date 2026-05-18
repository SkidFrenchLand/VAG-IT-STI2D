
unsigned long previousMillis = 0;
const long interval = 2000;
String receivedCommand = "";

void setup() {
  Serial.begin(9600);
  while (!Serial) {
    ;
  }
  Serial.println("✅ Arduino TEST prêt !");
  Serial.println("Commandes disponibles : PING");
}

void loop() {
  if (Serial.available() > 0) {
    receivedCommand = Serial.readStringUntil('\n');
    receivedCommand.trim();
    
    Serial.print("📥 Commande reçue: ");
    Serial.println(receivedCommand);
    
    if (receivedCommand == "PING") {
      Serial.println("PONG");
    } else {
      Serial.print("❌ Commande inconnue: ");
      Serial.println(receivedCommand);
    }
  }

  unsigned long currentMillis = millis();
  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;
    Serial.println("💓 Heartbeat Arduino");
  }
}
