/*
  MARO Smart Sign Glove
  https://alostoura-official.github.io/MARO-Smart-Sign-Glove/
*/

#include <MaroArabic.h>

const int rs = 12, en = 11, d4 = 5, d5 = 4, d6 = 3, d7 = 2;
MaroArabic lcd(rs, en, d4, d5, d6, d7);

// ===== Heart Symbol =====
byte heart[8] = {
  0b00000, 0b01010, 0b11111, 0b11111,
  0b11111, 0b01110, 0b00100, 0b00000
};

// ===== Flex Sensors =====
const int PIN_THUMB  = A0;
const int PIN_INDEX  = A1;
const int PIN_MIDDLE = A2;

const int TH_THUMB  = 280;
const int TH_INDEX  = 280;
const int TH_MIDDLE = 280;

// ===== Timing =====
const unsigned long READ_INTERVAL = 50;
const unsigned long CONFIRM_TIME  = 150;
const int           AVG_SAMPLES   = 5;

// ===== State =====
int lastGesture = -1;
int candidateGesture = -1;
unsigned long candidateSince = 0;
unsigned long lastReadTime = 0;

// ===== Gesture Definition =====
struct Gesture {
  bool thumb;
  bool index;
  bool middle;
  const char* name;
};

Gesture gestures[] = {
  {1, 0, 0, "MARWAN"},
  {0, 1, 0, "EMAD"},
  {0, 0, 1, "OSAMA"},
  {1, 1, 0, "ISEF Project"},
};
const int GESTURE_COUNT = sizeof(gestures) / sizeof(gestures[0]);

// ===== Helpers =====
int readAverage(int pin) {
  long sum = 0;
  for (int i = 0; i < AVG_SAMPLES; i++) {
    sum += analogRead(pin);
    delay(2);
  }
  return sum / AVG_SAMPLES;
}

int toState(int pin, int value) {
  int th;
  if (pin == PIN_THUMB)       th = TH_THUMB;
  else if (pin == PIN_INDEX)  th = TH_INDEX;
  else                        th = TH_MIDDLE;
  return (value > th) ? 1 : 0;
}

int detectGesture(int t, int i, int m) {
  for (int g = 0; g < GESTURE_COUNT; g++) {
    if (gestures[g].thumb == t && gestures[g].index == i && gestures[g].middle == m)
      return g;
  }
  return -1;
}

// ===== Display =====
void showProjectName() {
  lcd.clear();
  lcd.setCursorArabic(0, 0);
  lcd.printArabic("مارو سمارت");
  lcd.setCursor(0, 1);
  lcd.print("MARO Smart");
}

void displayName(int gesture) {
  lcd.clear();
  lcd.setCursorArabic(0, 0);
  switch (gesture) {
    case 0: lcd.printArabic("مروان"); break;
    case 1: lcd.printArabic("عماد");  break;
    case 2: lcd.printArabic("اسامة"); break;
    case 3: lcd.printArabic("مارو سمارت");  break;
    default: lcd.printArabic("غير معروف"); break;
  }
  lcd.setCursor(0, 1);
  lcd.print(gestures[gesture].name);
}

void displayWaiting() {
  lcd.clear();

  // 1) إنشاء القلب في الفتحة 7
  lcd.createChar(7, heart);

  // 2) السطر الأول: عربي + قلب
  lcd.setCursorArabic(0, 0);
  lcd.printArabic("انتظار...");
  // بعد طباعة النص العربي، المؤشر تحرك. نحدد موقع القلب يدويًا
  lcd.setCursor(1, 0);          // الموضع التالي بعد "انتظار..."
  lcd.write(byte(7));           // ♥

  // 3) السطر الثاني: إنجليزي + قلب
  lcd.setCursor(0, 1);
  lcd.print("Waiting...   ");
  lcd.setCursor(14, 1);
  lcd.write(byte(7));           // ♥
}

// ===== Setup =====
void setup() {
  pinMode(PIN_THUMB,  INPUT);
  pinMode(PIN_INDEX,  INPUT);
  pinMode(PIN_MIDDLE, INPUT);

  Serial.begin(9600);
  lcd.begin(16, 2);
  lcd.noCursor();

  showProjectName();
  delay(2000);
  displayWaiting();
}

// ===== Loop =====
void loop() {
  unsigned long now = millis();
  if (now - lastReadTime < READ_INTERVAL) return;
  lastReadTime = now;

  int rawT = readAverage(PIN_THUMB);
  int rawI = readAverage(PIN_INDEX);
  int rawM = readAverage(PIN_MIDDLE);

  int t = toState(PIN_THUMB,  rawT);
  int i = toState(PIN_INDEX,  rawI);
  int m = toState(PIN_MIDDLE, rawM);

  Serial.print("T="); Serial.print(rawT);
  Serial.print(" I="); Serial.print(rawI);
  Serial.print(" M="); Serial.print(rawM);
  Serial.print(" [");
  Serial.print(t); Serial.print(i); Serial.print(m);
  Serial.print("] | ");

  int detected = detectGesture(t, i, m);

  if (detected != candidateGesture) {
    candidateGesture = detected;
    candidateSince = now;
  }
  else if (detected != lastGesture && (now - candidateSince) >= CONFIRM_TIME) {
    lastGesture = detected;

    if (lastGesture == -1) {
      displayWaiting();
      Serial.println("--");
    } else {
      displayName(lastGesture);
      Serial.println(gestures[lastGesture].name);
    }
  } else {
    Serial.println();
  }
}