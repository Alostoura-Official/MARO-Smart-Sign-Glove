/*
  MARO Smart Sign Glove
  Arduino UNO - Initial Hardware Test
  Test: Built-in LED
*/

#define LED_PIN LED_BUILTIN

void setup() {
  pinMode(LED_PIN, OUTPUT);

  Serial.begin(9600);
  Serial.println("MARO Smart Sign Glove");
  Serial.println("Arduino UNO initialized");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("SYSTEM STATUS: ON");
  delay(1000);

  digitalWrite(LED_PIN, LOW);
  Serial.println("SYSTEM STATUS: OFF");
  delay(1000);
}