/* ============================================================
 *  MaroArabic - مكتبة عرض النص العربي على شاشات LCD
 *  الإصدار: 1.0.0
 * ============================================================ */

#ifndef MARO_ARABIC_H
#define MARO_ARABIC_H

#include <Arduino.h>
#include <LiquidCrystal.h>
#include <stdint.h>

/* ============================================================
 *  القسم 1: رموز ASCII اللاتينية (بايت واحد)
 * ============================================================ */
#define UTF_SPACE                 32
#define UTF_EXCLAMATION_MARK      33
#define UTF_DOUBLE_QUOTE          34
#define UTF_NUMBER_SIGN           35
#define UTF_DOLLAR_SIGN           36
#define UTF_PERCENT_SIGN          37
#define UTF_AMPERSAND             38
#define UTF_SINGLE_QUOTE          39
#define UTF_LEFT_PARENTHESIS      40
#define UTF_RIGHT_PARENTHESIS     41
#define UTF_ASTERISK              42
#define UTF_PLUS_SIGN             43
#define UTF_COMMA                 44
#define UTF_HYPHEN_MINUS          45
#define UTF_DOT                   46
#define UTF_SLASH                 47
#define UTF_DIGIT_0               48
#define UTF_DIGIT_1               49
#define UTF_DIGIT_2               50
#define UTF_DIGIT_3               51
#define UTF_DIGIT_4               52
#define UTF_DIGIT_5               53
#define UTF_DIGIT_6               54
#define UTF_DIGIT_7               55
#define UTF_DIGIT_8               56
#define UTF_DIGIT_9               57
#define UTF_COLON                 58
#define UTF_SEMICOLON             59
#define UTF_LESS_THAN_SIGN        60
#define UTF_EQUAL_SIGN            61
#define UTF_GREATER_THAN_SIGN     62
#define UTF_QUESTION_MARK         63
#define UTF_AT_SIGN               64
#define UTF_LEFT_SQUARE_BRACKET   91
#define UTF_BACKSLASH             92
#define UTF_RIGHT_SQUARE_BRACKET  93
#define UTF_CIRCUMFLEX_ACCENT     94
#define UTF_UNDERSCORE            95
#define UTF_GRAVE_ACCENT          96
#define UTF_LEFT_CURLY_BRACKET    123
#define UTF_VERTICAL_BAR          124
#define UTF_RIGHT_CURLY_BRACKET   125
#define UTF_TILDE                 126
#define UTF_DELETE                127

/* ============================================================
 *  القسم 2: بادئات الحروف العربية في UTF-8
 * ============================================================ */
#define UTF_ARABIC_PREFIX_1       216   /* 0xD8 */
#define UTF_ARABIC_PREFIX_2       217   /* 0xD9 */

/* ============================================================
 *  القسم 3: البايت الثاني للحروف العربية الأساسية (بادئة 0xD8)
 * ============================================================ */
#define UTF_ALEF                  167   /* ا */
#define UTF_BAA                   168   /* ب */
#define UTF_TAA                   170   /* ت */
#define UTF_THAA                  171   /* ث */
#define UTF_JEEM                  172   /* ج */
#define UTF_7AA                   173   /* ح */
#define UTF_KHAA                  174   /* خ */
#define UTF_DAL                   175   /* د */
#define UTF_THAL                  176   /* ذ */
#define UTF_RAA                   177   /* ر */
#define UTF_ZAIN                  178   /* ز */
#define UTF_SEEN                  179   /* س */
#define UTF_SHEEN                 180   /* ش */
#define UTF_SAAD                  181   /* ص */
#define UTF_DAAD                  182   /* ض */
#define UTF_6AA                   183   /* ط */
#define UTF_DAA                   184   /* ظ */
#define UTF_AYN                   185   /* ع */
#define UTF_GHAYN                 186   /* غ */

/* ============================================================
 *  القسم 4: البايت الثاني للحروف العربية (بادئة 0xD9)
 * ============================================================ */
#define UTF_FAA                   129   /* ف */
#define UTF_QAF                   130   /* ق */
#define UTF_KAF                   131   /* ك */
#define UTF_LAM                   132   /* ل */
#define UTF_MEEM                  133   /* م */
#define UTF_NOON                  134   /* ن */
#define UTF_HAA                   135   /* ه */
#define UTF_WAW                   136   /* و */
#define UTF_YAA                   138   /* ي */

/* ============================================================
 *  القسم 5: أشكال الهمزة (بادئة 0xD8)
 * ============================================================ */
#define UTF_HAMZA                 161   /* ء */
#define UTF_HAMZA_ON_ALEF         163   /* أ */
#define UTF_HAMZA_ON_WAW          164   /* ؤ */
#define UTF_HAMZA_UNDER_ALEF      165   /* إ */
#define UTF_HAMZA_ON_YAA          166   /* ئ */

/* ============================================================
 *  القسم 6: أشكال الألف والتاء المربوطة والكشيدة
 * ============================================================ */
#define UTF_ALEF_MAMDODA          162   /* آ */
#define UTF_TAA_MARBOTA           169   /* ة */
#define UTF_ALEF_MAQSORA          137   /* ى */
#define UTF_KASHIDA               128   /* ـ */
#define UTF_TATWEEL               UTF_KASHIDA

/* ============================================================
 *  القسم 7: الأكواد الداخلية للحروف العربية (0 - 38)
 * ============================================================ */
#define CODE_ALEF                  0
#define CODE_BAA                   1
#define CODE_TAA                   2
#define CODE_THAA                  3
#define CODE_JEEM                  4
#define CODE_7AA                   5
#define CODE_KHAA                  6
#define CODE_DAL                   7
#define CODE_THAL                  8
#define CODE_RAA                   9
#define CODE_ZAIN                  10
#define CODE_SEEN                  11
#define CODE_SHEEN                 12
#define CODE_SAAD                  13
#define CODE_DAAD                  14
#define CODE_6AA                   15
#define CODE_DAA                   16
#define CODE_AYN                   17
#define CODE_GHAYN                 18
#define CODE_FAA                   19
#define CODE_QAF                   20
#define CODE_KAF                   21
#define CODE_LAM                   22
#define CODE_MEEM                  23
#define CODE_NOON                  24
#define CODE_HAA                   25
#define CODE_WAW                   26
#define CODE_YAA                   27
#define CODE_HAMZA                 28
#define CODE_ALEF_MAMDODA          29
#define CODE_HAMZA_ON_YAA          30
#define CODE_HAMZA_ON_ALEF         31
#define CODE_HAMZA_ON_WAW          32
#define CODE_ALEF_MAQSORA          33
#define CODE_KASHIDA               34
#define CODE_TAA_MARBOTA           35
#define CODE_HAMZA_UNDER_ALEF      36
#define CODE_LAM_ALEF              37   /* لا */
#define CODE_ALEF_LAM              38   /* ال */

/* ============================================================
 *  القسم 8: الأكواد الداخلية للرموز اللاتينية (211 - 255)
 * ============================================================ */
#define CODE_TERMINATION           255
#define CODE_SPACE                 254
#define CODE_EXCLAMATION_MARK      253
#define CODE_DOUBLE_QUOTE          252
#define CODE_NUMBER_SIGN           251
#define CODE_DOLLAR_SIGN           250
#define CODE_PERCENT_SIGN          249
#define CODE_AMPERSAND             248
#define CODE_SINGLE_QUOTE          247
#define CODE_LEFT_PARENTHESIS      246
#define CODE_RIGHT_PARENTHESIS     245
#define CODE_ASTERISK              244
#define CODE_PLUS_SIGN             243
#define CODE_COMMA                 242
#define CODE_HYPHEN_MINUS          241
#define CODE_DOT                   240
#define CODE_SLASH                 239
#define CODE_DIGIT_0               238
#define CODE_DIGIT_1               237
#define CODE_DIGIT_2               236
#define CODE_DIGIT_3               235
#define CODE_DIGIT_4               234
#define CODE_DIGIT_5               233
#define CODE_DIGIT_6               232
#define CODE_DIGIT_7               231
#define CODE_DIGIT_8               230
#define CODE_DIGIT_9               229
#define CODE_COLON                 228
#define CODE_SEMICOLON             227
#define CODE_LESS_THAN_SIGN        226
#define CODE_EQUAL_SIGN            225
#define CODE_GREATER_THAN_SIGN     224
#define CODE_QUESTION_MARK         223
#define CODE_AT_SIGN               222
#define CODE_LEFT_SQUARE_BRACKET   221
#define CODE_BACKSLASH             220
#define CODE_RIGHT_SQUARE_BRACKET  219
#define CODE_CIRCUMFLEX_ACCENT     218
#define CODE_UNDERSCORE            217
#define CODE_GRAVE_ACCENT          216
#define CODE_LEFT_CURLY_BRACKET    215
#define CODE_VERTICAL_BAR          214
#define CODE_RIGHT_CURLY_BRACKET   213
#define CODE_TILDE                 212
#define CODE_DELETE                211

/* ============================================================
 *  القسم 9: أشكال الحرف العربي
 * ============================================================ */
#define FORM_ISOLATED              0   /* منفصل */
#define FORM_FINAL                 1   /* نهائي */
#define FORM_INITIAL               2   /* ابتدائي */
#define FORM_MEDIAL                3   /* وسطي */

/* ============================================================
 *  القسم 10: إعدادات المكتبة
 * ============================================================ */
#ifndef MARO_ARABIC_MAX_CUSTOM_CHARS
#define MARO_ARABIC_MAX_CUSTOM_CHARS 8
#endif

#ifndef MARO_ARABIC_USE_LIGATURES
#define MARO_ARABIC_USE_LIGATURES   1
#endif

/* ============================================================
 *  القسم 11: ماكرو مساعدة
 * ============================================================ */
#define IS_ARABIC_PREFIX(b)  ((b) == UTF_ARABIC_PREFIX_1 || (b) == UTF_ARABIC_PREFIX_2)
#define IS_ARABIC_LETTER(c)  ((c) <= 36)
#define IS_LIGATURE(c)       ((c) == CODE_LAM_ALEF || (c) == CODE_ALEF_LAM)
#define IS_SYMBOL_CODE(c)    ((c) >= 211 && (c) <= 254)

/* ============================================================
 *  جدول تحويل الحروف العربية إلى فهرس بداية صورها في البت ماب
 *  كل حرف له 4 مواضع متتالية (منفصل، نهائي، ابتدائي، وسطي)
 * ============================================================ */
const uint8_t arabicLetterToIndexMap[39] PROGMEM = {
    0, 2, 6, 10, 14, 18, 22, 26, 28, 30, 32, 34, 38, 42, 46, 50,
    54, 58, 62, 66, 70, 74, 78, 82, 86, 90, 94, 96, 100, 101, 103,
    107, 109, 111, 115, 116, 118, 120, 122
};

/* ============================================================
 *  صور الحروف العربية (126 شكلاً × 8 صفوف)
 *  كل شكل = 8 بايتات، كل بايت صف من 8 بكسلات.
 * ============================================================ */
const uint8_t arabicBitmap[126][8] PROGMEM = {
    {B00100, B00100, B00100, B00100, B00100, B00100, B00000, B00000},
    {B00100, B00100, B00100, B00100, B00100, B00111, B00000, B00000},
    {B00000, B00000, B00000, B10001, B10001, B01111, B00000, B00100},
    {B00000, B00000, B00000, B10001, B10001, B01111, B00000, B00100},
    {B00000, B00000, B00000, B00010, B00010, B11110, B00000, B00010},
    {B00000, B00000, B00000, B00100, B00100, B11111, B00000, B00100},
    {B00000, B01010, B00000, B10001, B10001, B01111, B00000, B00000},
    {B00000, B01010, B00000, B10001, B10001, B01111, B00000, B00000},
    {B00000, B00101, B00000, B00010, B00010, B11110, B00000, B00000},
    {B00000, B01010, B00000, B00100, B00100, B11111, B00000, B00000},
    {B00100, B01010, B00000, B10001, B10001, B01111, B00000, B00000},
    {B00100, B01010, B00000, B10001, B10001, B01111, B00000, B00000},
    {B00010, B00101, B00000, B00010, B00010, B11110, B00000, B00000},
    {B00100, B01010, B00000, B00100, B00100, B11111, B00000, B00000},
    {B00000, B00000, B01110, B00011, B00100, B01010, B01000, B00111},
    {B00000, B00000, B11100, B00110, B01001, B10100, B10000, B01110},
    {B00000, B00000, B00000, B01110, B00001, B11111, B00000, B00100},
    {B00000, B00000, B00000, B01100, B00010, B11111, B00000, B00100},
    {B00000, B00000, B01110, B00011, B00100, B01000, B01000, B00111},
    {B00000, B00000, B01100, B00010, B01101, B10000, B10000, B01110},
    {B00000, B00000, B00000, B01110, B00001, B11111, B00000, B00000},
    {B00000, B00000, B00000, B01100, B00010, B11111, B00000, B00000},
    {B00100, B00000, B01110, B00011, B00100, B01000, B01000, B00111},
    {B00100, B00000, B01100, B00010, B01101, B10000, B10000, B01110},
    {B00100, B00000, B00000, B01110, B00001, B11111, B00000, B00000},
    {B00100, B00000, B00000, B01100, B00010, B11111, B00000, B00000},
    {B00000, B00000, B00000, B01100, B00010, B01110, B00000, B00000},
    {B00000, B00000, B00000, B01100, B00010, B01111, B00000, B00000},
    {B00000, B00100, B00000, B01100, B00010, B01110, B00000, B00000},
    {B00000, B00100, B00000, B01100, B00010, B01111, B00000, B00000},
    {B00000, B00000, B00000, B00010, B00010, B00010, B00010, B01100},
    {B00000, B00000, B00000, B00100, B00100, B00111, B00100, B11000},
    {B00000, B00010, B00000, B00010, B00010, B00010, B00010, B01100},
    {B00000, B00100, B00000, B00100, B00100, B00111, B00100, B11000},
    {B00000, B00000, B00000, B00101, B10101, B10111, B10100, B01000},
    {B00000, B00000, B00000, B00101, B10101, B10111, B10100, B01000},
    {B00000, B00000, B00000, B10101, B10101, B11111, B00000, B00000},
    {B00000, B00000, B00000, B10101, B10101, B11111, B00000, B00000},
    {B00000, B00010, B00101, B00000, B10101, B10111, B10100, B01000},
    {B00000, B00010, B00101, B00000, B10101, B10111, B10100, B01000},
    {B00100, B01010, B00000, B10101, B10101, B11111, B00000, B00000},
    {B00100, B01010, B00000, B10101, B10101, B11111, B00000, B00000},
    {B00000, B00000, B00000, B00011, B10101, B10111, B11100, B00000},
    {B00000, B00000, B00000, B00011, B10101, B10111, B11100, B00000},
    {B00000, B00000, B00000, B00111, B01001, B11111, B00000, B00000},
    {B00000, B00000, B00000, B00111, B01001, B11111, B00000, B00000},
    {B00000, B00010, B00000, B00011, B10101, B10111, B11100, B00000},
    {B00000, B00010, B00000, B00011, B10101, B10111, B11100, B00000},
    {B00000, B00010, B00000, B00111, B01001, B11111, B00000, B00000},
    {B00000, B00010, B00000, B00111, B01001, B11111, B00000, B00000},
    {B00000, B01000, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01000, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01000, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01000, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01010, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01010, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01010, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B01010, B01000, B01110, B01001, B11111, B00000, B00000},
    {B00000, B00000, B00110, B01000, B01110, B10000, B10000, B01110},
    {B00000, B01100, B11100, B01000, B11100, B10111, B10000, B01100},
    {B00000, B00000, B00000, B00011, B00100, B11111, B00000, B00000},
    {B00000, B00000, B01110, B01010, B00100, B11111, B00000, B00000},
    {B00100, B00000, B00110, B01000, B01110, B10000, B10000, B01110},
    {B01000, B00000, B11100, B01100, B11000, B10111, B10000, B01100},
    {B00000, B00010, B00000, B00011, B00100, B11111, B00000, B00000},
    {B00100, B00000, B01110, B01010, B00100, B11111, B00000, B00000},
    {B00000, B00010, B00000, B10111, B10101, B01111, B00000, B00000},
    {B00000, B00010, B00000, B10111, B10101, B01111, B00000, B00000},
    {B00000, B00010, B00000, B00111, B00101, B11111, B00000, B00000},
    {B00000, B00100, B00000, B01110, B01010, B11111, B00000, B00000},
    {B00101, B00000, B00111, B10101, B10111, B10001, B01110, B00000},
    {B00101, B00000, B00111, B10101, B10111, B10001, B01110, B00000},
    {B01010, B00000, B00110, B01010, B00110, B11110, B00000, B00000},
    {B01010, B00000, B00110, B01010, B00110, B11111, B00000, B00000},
    {B00001, B00101, B01001, B00101, B10001, B11111, B00000, B00000},
    {B00001, B00101, B01001, B00101, B10001, B11111, B00000, B00000},
    {B00000, B01110, B10000, B11110, B00001, B11111, B00000, B00000},
    {B00000, B01110, B10000, B11110, B00001, B11111, B00000, B00000},
    {B00010, B00010, B00010, B00010, B10010, B10010, B01100, B00000},
    {B00010, B00010, B00010, B00010, B10010, B10011, B01100, B00000},
    {B00001, B00001, B00001, B00001, B00001, B11111, B00000, B00000},
    {B00100, B00100, B00100, B00100, B00100, B11111, B00000, B00000},
    {B00000, B00000, B00000, B00110, B01001, B01111, B10000, B10000},
    {B00000, B00000, B00000, B00110, B01010, B11111, B10000, B10000},
    {B00000, B00000, B00000, B00000, B00011, B11101, B00111, B00000},
    {B00000, B00000, B00000, B00000, B00110, B11011, B01110, B00000},
    {B00000, B00000, B00100, B10001, B10001, B10001, B01110, B00000},
    {B00000, B00000, B00000, B00100, B10001, B10001, B10001, B01110},
    {B00000, B00010, B00000, B00010, B00010, B11110, B00000, B00000},
    {B00000, B00100, B00000, B00100, B00100, B11111, B00000, B00000},
    {B00000, B00000, B00110, B01001, B01001, B00110, B00000, B00000},
    {B00000, B00000, B00110, B01010, B01110, B00011, B00000, B00000},
    {B00000, B00110, B01001, B01101, B10101, B11111, B00000, B00000},
    {B00000, B00000, B00000, B00110, B01010, B11101, B01010, B01100},
    {B00000, B00000, B00000, B00110, B01010, B01110, B00010, B01100},
    {B00000, B00000, B00000, B00110, B01010, B01111, B00010, B01100},
    {B00000, B00011, B00100, B10011, B10001, B01110, B00000, B01010},
    {B00000, B00000, B00000, B10110, B10101, B11101, B00000, B10100},
    {B00000, B00000, B00000, B00010, B00010, B11110, B00000, B00101},
    {B00000, B00000, B00000, B00100, B00100, B11111, B00000, B01010},
    {B00000, B00000, B00000, B00110, B01000, B01110, B00000, B00000},
    {B01100, B10011, B00000, B00100, B00100, B00100, B00000, B00000},
    {B01100, B10011, B00000, B00100, B00100, B00111, B00000, B00000},
    {B01000, B10000, B11011, B00100, B10011, B10001, B01110, B00000},
    {B01100, B10000, B11100, B00000, B10010, B10101, B10100, B01100},
    {B00011, B00100, B00111, B00000, B00010, B11110, B00000, B00000},
    {B00110, B01000, B01110, B00000, B00100, B11111, B00000, B00000},
    {B00110, B01000, B01110, B00000, B00100, B00100, B00100, B00000},
    {B00110, B01100, B00000, B00100, B00100, B00111, B00000, B00000},
    {B00110, B01100, B00000, B00110, B01010, B01110, B00010, B01100},
    {B00110, B01100, B00000, B00110, B01010, B01111, B00010, B01100},
    {B00000, B00011, B00100, B10011, B10001, B01110, B00000, B00000},
    {B00000, B00000, B00000, B10110, B10101, B11101, B00000, B00000},
    {B00000, B00000, B00000, B00010, B00010, B11110, B00000, B00000},
    {B00000, B00000, B00000, B00100, B00100, B11111, B00000, B00000},
    {B00000, B00000, B00000, B00000, B00000, B11111, B00000, B00000},
    {B00000, B01010, B00000, B01110, B01010, B01110, B00000, B00000},
    {B01010, B00000, B00110, B01010, B01110, B00011, B00000, B00000},
    {B00100, B00100, B00100, B00100, B00000, B00110, B01000, B01110},
    {B00000, B00100, B00100, B00100, B00100, B00111, B01000, B00110},
    {B10010, B10010, B10010, B01010, B00110, B11110, B00000, B00000},
    {B10010, B10010, B10010, B01010, B00110, B11011, B00000, B00000},
    {B00101, B00101, B00101, B10101, B10101, B10101, B01000, B00000},
    {B00101, B00101, B00101, B10101, B10101, B10101, B01000, B00000},
    {B01001, B01001, B01001, B01001, B01001, B11001, B00000, B00000},
    {B01010, B01010, B01010, B01010, B01010, B11011, B00000, B00000}
};

/* ============================================================
 *  جدول ربط الرموز الجاهزة (UTF إلى كود داخلي)
 * ============================================================ */
struct AlreadyDefinedChar { uint8_t utf; uint8_t code; };

const AlreadyDefinedChar ALREADY_DEFINED_CHARS_MAPPING[] = {
    {UTF_SPACE, CODE_SPACE},
    {UTF_EXCLAMATION_MARK, CODE_EXCLAMATION_MARK},
    {UTF_DOUBLE_QUOTE, CODE_DOUBLE_QUOTE},
    {UTF_NUMBER_SIGN, CODE_NUMBER_SIGN},
    {UTF_DOLLAR_SIGN, CODE_DOLLAR_SIGN},
    {UTF_PERCENT_SIGN, CODE_PERCENT_SIGN},
    {UTF_AMPERSAND, CODE_AMPERSAND},
    {UTF_SINGLE_QUOTE, CODE_SINGLE_QUOTE},
    {UTF_LEFT_PARENTHESIS, CODE_LEFT_PARENTHESIS},
    {UTF_RIGHT_PARENTHESIS, CODE_RIGHT_PARENTHESIS},
    {UTF_ASTERISK, CODE_ASTERISK},
    {UTF_PLUS_SIGN, CODE_PLUS_SIGN},
    {UTF_COMMA, CODE_COMMA},
    {UTF_HYPHEN_MINUS, CODE_HYPHEN_MINUS},
    {UTF_DOT, CODE_DOT},
    {UTF_SLASH, CODE_SLASH},
    {UTF_DIGIT_0, CODE_DIGIT_0},
    {UTF_DIGIT_1, CODE_DIGIT_1},
    {UTF_DIGIT_2, CODE_DIGIT_2},
    {UTF_DIGIT_3, CODE_DIGIT_3},
    {UTF_DIGIT_4, CODE_DIGIT_4},
    {UTF_DIGIT_5, CODE_DIGIT_5},
    {UTF_DIGIT_6, CODE_DIGIT_6},
    {UTF_DIGIT_7, CODE_DIGIT_7},
    {UTF_DIGIT_8, CODE_DIGIT_8},
    {UTF_DIGIT_9, CODE_DIGIT_9},
    {UTF_COLON, CODE_COLON},
    {UTF_SEMICOLON, CODE_SEMICOLON},
    {UTF_LESS_THAN_SIGN, CODE_LESS_THAN_SIGN},
    {UTF_EQUAL_SIGN, CODE_EQUAL_SIGN},
    {UTF_GREATER_THAN_SIGN, CODE_GREATER_THAN_SIGN},
    {UTF_QUESTION_MARK, CODE_QUESTION_MARK},
    {UTF_AT_SIGN, CODE_AT_SIGN},
    {UTF_LEFT_SQUARE_BRACKET, CODE_LEFT_SQUARE_BRACKET},
    {UTF_BACKSLASH, CODE_BACKSLASH},
    {UTF_RIGHT_SQUARE_BRACKET, CODE_RIGHT_SQUARE_BRACKET},
    {UTF_CIRCUMFLEX_ACCENT, CODE_CIRCUMFLEX_ACCENT},
    {UTF_UNDERSCORE, CODE_UNDERSCORE},
    {UTF_GRAVE_ACCENT, CODE_GRAVE_ACCENT},
    {UTF_LEFT_CURLY_BRACKET, CODE_LEFT_CURLY_BRACKET},
    {UTF_VERTICAL_BAR, CODE_VERTICAL_BAR},
    {UTF_RIGHT_CURLY_BRACKET, CODE_RIGHT_CURLY_BRACKET},
    {UTF_TILDE, CODE_TILDE},
    {UTF_DELETE, CODE_DELETE},
};

/* ============================================================
 *  جدول التراكيب (Ligatures)
 *  right = الحرف الأول، left = الحرف التالي، ligature = الناتج
 *  halting_next = شرط الإيقاف (CODE_TERMINATION = بلا شرط)
 * ============================================================ */
struct LigatureDef { uint8_t right; uint8_t left; uint8_t ligature; uint8_t halting_next; };

const LigatureDef ligatures[] = {
    {CODE_LAM, CODE_ALEF, CODE_LAM_ALEF, CODE_TERMINATION},
    {CODE_ALEF, CODE_LAM, CODE_ALEF_LAM, CODE_ALEF},
};

/* ============================================================
 *  الكلاس الرئيسي
 * ============================================================ */
class MaroArabic : public LiquidCrystal {
private:
    uint8_t lcd_cols;
    uint8_t lcd_rows;
    uint8_t cursor_position;
    uint8_t *arabic_text;
    uint8_t *arabic_text_form;
    uint8_t arabic_text_size;

    /* فحص وجود تركيبة بين حرفين */
    uint8_t checkForLigature(uint8_t right, uint8_t left, uint8_t next) {
        const uint8_t ligaturesCount = sizeof(ligatures) / sizeof(ligatures[0]);
        for (uint8_t i = 0; i < ligaturesCount; i++) {
            if (ligatures[i].right == right && ligatures[i].left == left &&
                (ligatures[i].halting_next == CODE_TERMINATION || next != ligatures[i].halting_next)) {
                return ligatures[i].ligature;
            }
        }
        return CODE_TERMINATION;
    }

    /* تحويل نص لاتيني مُعرّب إلى أكواد داخلية */
    void romanizedArabicStrToByteArray(String input, bool useLigatures) {
        const struct { char letter; uint8_t code; } charToCode[] = {
            {'a', CODE_ALEF}, {'b', CODE_BAA}, {'t', CODE_TAA}, {'T', CODE_THAA},
            {'j', CODE_JEEM}, {'H', CODE_7AA}, {'K', CODE_KHAA}, {'d', CODE_DAL},
            {'Z', CODE_THAL}, {'r', CODE_RAA}, {'z', CODE_ZAIN}, {'s', CODE_SEEN},
            {'V', CODE_SHEEN}, {'X', CODE_SAAD}, {'x', CODE_DAAD}, {'P', CODE_6AA},
            {'p', CODE_DAA}, {'A', CODE_AYN}, {'G', CODE_GHAYN}, {'f', CODE_FAA},
            {'q', CODE_QAF}, {'k', CODE_KAF}, {'l', CODE_LAM}, {'m', CODE_MEEM},
            {'n', CODE_NOON}, {'h', CODE_HAA}, {'w', CODE_WAW}, {'e', CODE_YAA},
            {'c', CODE_HAMZA}, {'W', CODE_ALEF_MAMDODA}, {'u', CODE_HAMZA_ON_YAA},
            {'U', CODE_HAMZA_ON_ALEF}, {'O', CODE_HAMZA_ON_WAW}, {'Y', CODE_ALEF_MAQSORA},
            {'M', CODE_KASHIDA}, {'o', CODE_TAA_MARBOTA}, {'i', CODE_HAMZA_UNDER_ALEF},
        };

        uint8_t outputIndex = 0, ligature;
        const uint16_t maxChars = (uint16_t)this->lcd_cols * this->lcd_rows;
        for (uint16_t i = 0; i < input.length() && outputIndex < maxChars; ++i) {
            uint8_t result = mapAlreadyDefinedUTFToCode(input[i]);
            if (result != CODE_TERMINATION) { this->arabic_text[outputIndex++] = result; continue; }
            for (uint8_t j = 0; j < sizeof(charToCode) / sizeof(charToCode[0]); ++j) {
                if (input[i] == charToCode[j].letter) {
                    if (outputIndex > 0 && useLigatures) {
                        ligature = checkForLigature(arabic_text[outputIndex - 1], charToCode[j].code, 3);
                        if (ligature != CODE_TERMINATION) { arabic_text[outputIndex - 1] = ligature; break; }
                    }
                    this->arabic_text[outputIndex++] = charToCode[j].code;
                    break;
                }
            }
        }
        this->arabic_text_size = outputIndex;
    }

    /* تحويل نص UTF-8 عربي إلى أكواد داخلية */
    void arabicStrToByteArray(String str, bool useLigatures) {
        uint8_t outputIndex = 0;
        const uint8_t maxChars = this->lcd_cols * this->lcd_rows;

        for (uint16_t i = 0; i < str.length() && outputIndex < maxChars; i++) {
            uint8_t currentByte = (uint8_t)str[i];

            /* الحروف العربية في UTF-8 تتكون من بايت بادئة وبايت للحرف */
            if (IS_ARABIC_PREFIX(currentByte)) {
                if (i + 1 >= str.length()) {
                    break; // تجاهل البادئة غير المكتملة في نهاية النص
                }

                uint8_t letterByte = (uint8_t)str[++i];
                uint8_t letterCode = mapArabicUTFToCode(letterByte);

                if (letterCode == CODE_TERMINATION) {
                    continue; // تخطي أي بايت غير معروف
                }

                if (useLigatures && outputIndex > 0) {
                    uint8_t nextCode = CODE_TERMINATION;

                    if (i + 2 < str.length()) {
                        uint8_t nextPrefix = (uint8_t)str[i + 1];
                        if (IS_ARABIC_PREFIX(nextPrefix)) {
                            nextCode = mapArabicUTFToCode((uint8_t)str[i + 2]);
                        }
                    }

                    uint8_t ligature = checkForLigature(
                        arabic_text[outputIndex - 1], letterCode, nextCode
                    );

                    if (ligature != CODE_TERMINATION) {
                        arabic_text[outputIndex - 1] = ligature;
                        continue;
                    }
                }

                arabic_text[outputIndex++] = letterCode;
                continue;
            }

            /* دعم المسافة وعلامات ASCII والأرقام داخل النص */
            uint8_t symbolCode = mapAlreadyDefinedUTFToCode(currentByte);
            if (symbolCode != CODE_TERMINATION) {
                arabic_text[outputIndex++] = symbolCode;
            }
        }

        this->arabic_text_size = outputIndex;
    }

    /* تحويل رمز UTF إلى كود داخلي (للرموز الجاهزة) */
    uint8_t mapAlreadyDefinedUTFToCode(uint8_t utf) {
        const uint8_t length = sizeof(ALREADY_DEFINED_CHARS_MAPPING) / sizeof(ALREADY_DEFINED_CHARS_MAPPING[0]);
        for (uint8_t i = 0; i < length; i++)
            if (ALREADY_DEFINED_CHARS_MAPPING[i].utf == utf) return ALREADY_DEFINED_CHARS_MAPPING[i].code;
        return CODE_TERMINATION;
    }

    /* تحويل كود داخلي إلى رمز UTF (للرموز الجاهزة) */
    uint8_t mapAlreadyDefinedCodeToUTF(uint8_t code) {
        const uint8_t length = sizeof(ALREADY_DEFINED_CHARS_MAPPING) / sizeof(ALREADY_DEFINED_CHARS_MAPPING[0]);
        for (uint8_t i = 0; i < length; i++)
            if (ALREADY_DEFINED_CHARS_MAPPING[i].code == code) return ALREADY_DEFINED_CHARS_MAPPING[i].utf;
        return CODE_TERMINATION;
    }

    /* تحويل بايت عربي إلى كود داخلي */
    uint8_t mapArabicUTFToCode(uint8_t utf) {
        uint8_t result = mapAlreadyDefinedUTFToCode(utf);
        if (result != CODE_TERMINATION) return result;
        const uint8_t numbers[] = {
            UTF_ALEF, UTF_BAA, UTF_TAA, UTF_THAA, UTF_JEEM, UTF_7AA, UTF_KHAA, UTF_DAL,
            UTF_THAL, UTF_RAA, UTF_ZAIN, UTF_SEEN, UTF_SHEEN, UTF_SAAD, UTF_DAAD, UTF_6AA,
            UTF_DAA, UTF_AYN, UTF_GHAYN, UTF_FAA, UTF_QAF, UTF_KAF, UTF_LAM, UTF_MEEM,
            UTF_NOON, UTF_HAA, UTF_WAW, UTF_YAA, UTF_HAMZA, UTF_ALEF_MAMDODA,
            UTF_HAMZA_ON_YAA, UTF_HAMZA_ON_ALEF, UTF_HAMZA_ON_WAW,
            UTF_ALEF_MAQSORA, UTF_KASHIDA, UTF_TAA_MARBOTA, UTF_HAMZA_UNDER_ALEF
        };
        const uint8_t size = sizeof(numbers) / sizeof(numbers[0]);
        for (uint8_t i = 0; i < size; i++) if (numbers[i] == utf) return i;
        return CODE_TERMINATION;
    }

    /* إنشاء الحروف المخصصة وطباعتها
     * شاشة HD44780 تحتفظ بثمانية رموز مخصصة فقط (CGRAM 0..7).
     */
    void createAndPrintCustomChars() {
        uint8_t bitmap[8];
        uint8_t letterIndexToBitmap[this->lcd_cols * this->lcd_rows];
        bool found_duplicate;
        uint8_t num_created_chars = 0;

        for (uint8_t i = 0; i < this->arabic_text_size; i++) {
            letterIndexToBitmap[i] = 255; // قيمة تعني أن الحرف لم يحصل على خانة
        }

        for (uint8_t ptr = 0; ptr < this->arabic_text_size; ptr++) {
            if (printAlreadyDefined(this->arabic_text[ptr])) {
                continue;
            }

            found_duplicate = false;

            /* إعادة استخدام الرمز المخصص إذا تكرر الحرف بنفس الشكل */
            for (uint8_t j = 0; j < ptr; j++) {
                if (this->arabic_text[ptr] == this->arabic_text[j] &&
                    this->arabic_text_form[ptr] == this->arabic_text_form[j]) {
                    if (letterIndexToBitmap[j] < 8) {
                        writeChar(letterIndexToBitmap[j]);
                    } else {
                        writeChar((uint8_t)'?');
                    }
                    found_duplicate = true;
                    break;
                }
            }

            if (found_duplicate) {
                continue;
            }

            /* لا يمكن تجاوز ثمانية رموز مخصصة في شاشة LCD */
            if (num_created_chars >= MARO_ARABIC_MAX_CUSTOM_CHARS ||
                num_created_chars >= 8) {
                writeChar((uint8_t)'?');
                continue;
            }

            uint8_t letterCode = this->arabic_text[ptr];
            if (letterCode > CODE_ALEF_LAM) {
                writeChar((uint8_t)'?');
                continue;
            }

            uint8_t bitmapIndex =
                pgm_read_byte(&arabicLetterToIndexMap[letterCode]) +
                this->arabic_text_form[ptr];

            if (bitmapIndex >= 126) {
                writeChar((uint8_t)'?');
                continue;
            }

            /* كل صورة حرف تتكون من 8 صفوف، وليس 15 بايت */
            memcpy_P(bitmap, arabicBitmap[bitmapIndex], sizeof(bitmap));
            createChar(num_created_chars, bitmap);
            writeChar(num_created_chars);
            letterIndexToBitmap[ptr] = num_created_chars;
            num_created_chars++;
        }
    }

    /* طباعة رمز جاهز إن وُجد */
    bool printAlreadyDefined(uint8_t character) {
        uint8_t result = mapAlreadyDefinedCodeToUTF(character);
        if (result == CODE_TERMINATION) return false;
        writeChar(result, true);
        return true;
    }

    /* كتابة حرف على الشاشة */
    void writeChar(uint8_t character, bool alreadyDefinedstringToPrint = false) {
        setCursorArabic(cursor_position % lcd_cols, cursor_position / lcd_cols);
        if (alreadyDefinedstringToPrint) print((char)character);
        else write(character);
        moveCursorToLeft();
    }

    /* تحديد شكل كل حرف حسب اتصاله بجيرانه */
    void getLettersForm() {
        uint8_t next, isConnectedFromBehind, isConnectedFromAhead, previous = CODE_TERMINATION;
        for (uint8_t i = 0; i < this->arabic_text_size; i++) {
            next = (i + 1 < this->arabic_text_size) ? arabic_text[i + 1] : CODE_TERMINATION;
            isConnectedFromAhead = canConnectToNext(arabic_text[i]) && canConnectToPrevious(next);
            isConnectedFromBehind = canConnectToNext(previous) && canConnectToPrevious(arabic_text[i]);
            previous = arabic_text[i];
            if (arabic_text[i] == CODE_KASHIDA) { arabic_text_form[i] = FORM_ISOLATED; continue; }
            arabic_text_form[i] = (isConnectedFromBehind && isConnectedFromAhead) ? FORM_MEDIAL :
                                  isConnectedFromBehind ? FORM_FINAL :
                                  isConnectedFromAhead ? FORM_INITIAL : FORM_ISOLATED;
        }
    }

    /* هل الحرف يتصل بما بعده؟ */
    bool canConnectToNext(uint8_t c) {
        if (c == CODE_BAA || c == CODE_TAA || c == CODE_THAA || c == CODE_JEEM || c == CODE_7AA || c == CODE_KHAA ||
            c == CODE_SEEN || c == CODE_SHEEN || c == CODE_SAAD || c == CODE_DAAD || c == CODE_6AA || c == CODE_DAA ||
            c == CODE_AYN || c == CODE_GHAYN || c == CODE_FAA || c == CODE_QAF || c == CODE_KAF || c == CODE_LAM ||
            c == CODE_MEEM || c == CODE_NOON || c == CODE_HAA || c == CODE_KASHIDA || c == CODE_YAA ||
            c == CODE_HAMZA_ON_YAA || c == CODE_ALEF_MAQSORA || c == CODE_ALEF_LAM) return true;
        return false;
    }

    /* هل الحرف يتصل بما قبله؟ */
    bool canConnectToPrevious(uint8_t c) {
        if (canConnectToNext(c) || c == CODE_ALEF || c == CODE_DAL || c == CODE_THAL || c == CODE_RAA ||
            c == CODE_ZAIN || c == CODE_WAW || c == CODE_ALEF_MAMDODA || c == CODE_HAMZA_ON_ALEF ||
            c == CODE_HAMZA_ON_WAW || c == CODE_TAA_MARBOTA || c == CODE_HAMZA_UNDER_ALEF || c == CODE_LAM_ALEF) return true;
        return false;
    }

public:
    /* الباني */
    MaroArabic(uint8_t rs, uint8_t enable, uint8_t d0, uint8_t d1, uint8_t d2, uint8_t d3)
        : LiquidCrystal(rs, enable, d0, d1, d2, d3),
          lcd_cols(16), lcd_rows(2), cursor_position(0), arabic_text_size(0) {
        arabic_text = new uint8_t[16 * 2];
        arabic_text_form = new uint8_t[16 * 2];
    }

    /* تحرير الذاكرة المحجوزة ديناميكياً */
    ~MaroArabic() {
        delete[] arabic_text;
        delete[] arabic_text_form;
    }

    /* منع النسخ السطحي للمؤشرات الديناميكية */
    MaroArabic(const MaroArabic&) = delete;
    MaroArabic& operator=(const MaroArabic&) = delete;

    /* تهيئة الشاشة */
    void begin(uint8_t cols, uint8_t rows) {
        if (cols == 0 || rows == 0) {
            return;
        }

        LiquidCrystal::begin(cols, rows);
        lcd_cols = cols;
        lcd_rows = rows;
        cursor_position = 0;

        delete[] arabic_text;
        delete[] arabic_text_form;

        uint16_t bufferSize = (uint16_t)cols * rows;
        arabic_text = new uint8_t[bufferSize];
        arabic_text_form = new uint8_t[bufferSize];
    }

    /* تحريك المؤشر إلى موضع عربي (x من اليمين) */
    void setCursorArabic(uint8_t x, uint8_t y) {
        LiquidCrystal::setCursor(lcd_cols - 1 - x, y);
        cursor_position = x + y * lcd_cols;
    }

    /* تحريك المؤشر خطوة واحدة إلى اليسار */
    void moveCursorToLeft() {
        cursor_position = (cursor_position + 1) % (lcd_cols * lcd_rows);
    }

    /* الدالة الرئيسية: طباعة نص عربي */
    void printArabic(String text, bool isRomanized = false, bool useLigatures = MARO_ARABIC_USE_LIGATURES) {
        if (isRomanized) romanizedArabicStrToByteArray(text, useLigatures);
        else arabicStrToByteArray(text, useLigatures);
        getLettersForm();
        createAndPrintCustomChars();
    }
};

#endif /* MARO_ARABIC_H */
