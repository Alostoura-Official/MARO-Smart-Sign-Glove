/*
  MARO Smart Sign Glove
  https://alostoura-official.github.io/MARO-Smart-Sign-Glove/
*/

#include <LiquidCrystal.h>

const int rs = 12, en = 11, d4 = 5, d5 = 4, d6 = 3, d7 = 2;
LiquidCrystal lcd(rs, en, d4, d5, d6, d7);

byte heart[8] = {
  0b00000, 0b01010, 0b11111, 0b11111,
  0b11111, 0b01110, 0b00100, 0b00000
};

const int PIN_THUMB  = A0;
const int PIN_INDEX  = A1;
const int PIN_MIDDLE = A2;

const int TH_THUMB  = 280;
const int TH_INDEX  = 280;
const int TH_MIDDLE = 280;

const unsigned long READ_INTERVAL = 50;
const unsigned long CONFIRM_TIME  = 150;
const int           AVG_SAMPLES   = 5;

int  lastGesture      = -1;
int  candidateGesture = -1;
unsigned long candidateSince = 0;
unsigned long lastReadTime   = 0;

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


int readAverage(int pin) {
  long sum = 0;
  for (int i = 0; i < AVG_SAMPLES; i++) sum += analogRead(pin);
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
    if (gestures[g].thumb  == t &&
        gestures[g].index  == i &&
        gestures[g].middle == m) {
      return g;
    }
  }
  return -1;
}


void showProjectName() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("MARO Smart Sign");
  lcd.setCursor(0, 1);
  lcd.print("     Glove     ");
  lcd.setCursor(13, 1);
  lcd.write(byte(0));
}

void displayName(const char* name) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(name);
  lcd.setCursor(0, 1);
  lcd.print("     Glove     ");
  lcd.setCursor(13, 1);
  lcd.write(byte(0));
}

void displayWaiting() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Waiting...");
  lcd.setCursor(0, 1);
  lcd.print("     Glove     ");
  lcd.setCursor(13, 1);
  lcd.write(byte(0));
}

void setup() {
  pinMode(PIN_THUMB,  INPUT);
  pinMode(PIN_INDEX,  INPUT);
  pinMode(PIN_MIDDLE, INPUT);

  Serial.begin(9600);

  lcd.begin(16, 2);
  lcd.noCursor();
  lcd.createChar(0, heart);

  showProjectName();
  delay(2000);
  displayWaiting();
}

void loop() {
  unsigned long now = millis();

  if (now - lastReadTime < READ_INTERVAL) return;
  lastReadTime = now;

  int t = toState(PIN_THUMB,  readAverage(PIN_THUMB));
  int i = toState(PIN_INDEX,  readAverage(PIN_INDEX));
  int m = toState(PIN_MIDDLE, readAverage(PIN_MIDDLE));

  int detected = detectGesture(t, i, m);

  if (detected != candidateGesture) {
    candidateGesture = detected;
    candidateSince = now;
  }
  else if (detected != lastGesture &&
           (now - candidateSince) >= CONFIRM_TIME) {
    lastGesture = detected;

    if (lastGesture == -1) {
      displayWaiting();
      Serial.println("--");
    } else {
      displayName(gestures[lastGesture].name);
      Serial.println(gestures[lastGesture].name);
    }
  }
}