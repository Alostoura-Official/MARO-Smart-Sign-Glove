/*
  MARO Smart Sign Glove
  Sign Language Detection with Auto-Calibration
  https://alostoura-official.github.io/MARO-Smart-Sign-Glove/
*/

#include <LiquidCrystal.h>

// تعريف المنافذ
const int thumbPin = A0;
const int indexPin = A1;
const int middlePin = A2;
const int ringPin = A3;
const int pinkyPin = A4;

// المتغيرات لتخزين القيم القصوى والدنيا (للمعايرة)
int thumbMin = 1023, thumbMax = 0;
int indexMin = 1023, indexMax = 0;
int middleMin = 1023, middleMax = 0;
int ringMin = 1023, ringMax = 0;
int pinkyMin = 1023, pinkyMax = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("MARO Smart Glove - Calibration Started");
  Serial.println("Please FLEX and EXTEND all fingers for 3 seconds...");
  
  // مرحلة المعايرة: تستمر لمدة 3 ثوانٍ (3000 مللي ثانية)
  unsigned long startTime = millis();
  while (millis() - startTime < 3000) {
    int t = analogRead(thumbPin);
    int i = analogRead(indexPin);
    int m = analogRead(middlePin);
    int r = analogRead(ringPin);
    int p = analogRead(pinkyPin);
    
    // تحديث القيم القصوى والدنيا
    if (t > thumbMax) thumbMax = t;
    if (t < thumbMin) thumbMin = t;
    if (i > indexMax) indexMax = i;
    if (i < indexMin) indexMin = i;
    if (m > middleMax) middleMax = m;
    if (m < middleMin) middleMin = m;
    if (r > ringMax) ringMax = r;
    if (r < ringMin) ringMin = r;
    if (p > pinkyMax) pinkyMax = p;
    if (p < pinkyMin) pinkyMin = p;
    
    delay(10);
  }
  
  Serial.println("Calibration Done!");
  Serial.print("Thumb Range: "); Serial.print(thumbMin); Serial.print(" - "); Serial.println(thumbMax);
  Serial.print("Index Range: "); Serial.print(indexMin); Serial.print(" - "); Serial.println(indexMax);
  Serial.print("Middle Range: "); Serial.print(middleMin); Serial.print(" - "); Serial.println(middleMax);
  Serial.print("Ring Range: "); Serial.print(ringMin); Serial.print(" - "); Serial.println(ringMax);
  Serial.print("Pinky Range: "); Serial.print(pinkyMin); Serial.print(" - "); Serial.println(pinkyMax);
  Serial.println("Ready to detect signs!");
}

void loop() {
  // قراءة القيم الحالية
  int thumb = analogRead(thumbPin);
  int index = analogRead(indexPin);
  int middle = analogRead(middlePin);
  int ring = analogRead(ringPin);
  int pinky = analogRead(pinkyPin);
  
  // تحويل القراءة إلى نسبة مئوية (0% = مغلق، 100% = مفتوح)
  int thumbPct = map(thumb, thumbMin, thumbMax, 0, 100);
  int indexPct = map(index, indexMin, indexMax, 0, 100);
  int middlePct = map(middle, middleMin, middleMax, 0, 100);
  int ringPct = map(ring, ringMin, ringMax, 0, 100);
  int pinkyPct = map(pinky, pinkyMin, pinkyMax, 0, 100);
  
  // تحديد الإشارة بناءً على النسب المئوية
  // هذه القيم (50%) يمكن تعديلها حسب دقة الحساسات
  
  // حرف A: الإبهام مفتوح، الباقي مغلق
  if (thumbPct > 60 && indexPct < 40 && middlePct < 40 && ringPct < 40 && pinkyPct < 40) {
    Serial.println("Detected: A");
  }
  // حرف B: كل الأصابع مفتوحة ما عدا الإبهام
  else if (thumbPct < 40 && indexPct > 60 && middlePct > 60 && ringPct > 60 && pinkyPct > 60) {
    Serial.println("Detected: B");
  }
  // حرف C: كل الأصابع نصف مفتوحة (وضعية C)
  else if (thumbPct > 40 && thumbPct < 80 && indexPct > 30 && indexPct < 70 && middlePct > 30 && middlePct < 70 && ringPct > 30 && ringPct < 70 && pinkyPct > 30 && pinkyPct < 70) {
    Serial.println("Detected: C");
  }
  // حالة غير معروفة
  else {
    // يمكنك طباعة القيم للمساعدة في التعديل
    // Serial.print("T:"); Serial.print(thumbPct); 
    // Serial.print(" I:"); Serial.print(indexPct); 
    // Serial.print(" M:"); Serial.print(middlePct); 
    // Serial.print(" R:"); Serial.print(ringPct); 
    // Serial.print(" P:"); Serial.println(pinkyPct);
  }
  
  delay(300);
}
