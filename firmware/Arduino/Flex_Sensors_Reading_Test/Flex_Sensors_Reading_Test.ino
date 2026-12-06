/*
  MARO Smart Sign Glove
  https://alostoura-official.github.io/MARO-Smart-Sign-Glove/
*/

#include <LiquidCrystal.h>

// تعريف منافذ الحساسات (حسب توصيلك، افترضنا 5 أصابع)
const int flexPin1 = A0; // الإبهام (كمثال)
const int flexPin2 = A1; // السبابة
const int flexPin3 = A2; // الوسطى
const int flexPin4 = A3; // البنصر
const int flexPin5 = A4; // الخنصر

void setup() {
  // بدء الاتصال التسلسلي لرؤية القراءات على الكمبيوتر
  Serial.begin(9600); 
  Serial.println("MARO Smart Glove - Flex Sensor Test");
}

void loop() {
  // قراءة القيم من الحساسات (القيمة تتراوح بين 0 و 1023)
  int flexValue1 = analogRead(flexPin1);
  int flexValue2 = analogRead(flexPin2);
  int flexValue3 = analogRead(flexPin3);
  int flexValue4 = analogRead(flexPin4);
  int flexValue5 = analogRead(flexPin5);

  // طباعة القيم على الشاشة
  Serial.print("Thumb: "); Serial.print(flexValue1);
  Serial.print(" | Index: "); Serial.print(flexValue2);
  Serial.print(" | Middle: "); Serial.print(flexValue3);
  Serial.print(" | Ring: "); Serial.print(flexValue4);
  Serial.print(" | Pinky: "); Serial.println(flexValue5);

  delay(200); // تأخير بسيط بين القراءات
}