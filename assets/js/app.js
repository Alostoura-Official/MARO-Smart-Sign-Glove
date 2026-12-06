/* =========================================================
   MARO SMART SIGN GLOVE — Main App
   ========================================================= */
'use strict';

document.getElementById('year').textContent = new Date().getFullYear();

/* =========================================================
   🔔 نظام الإشعارات Toast (يُعرَّف أولاً ليكون متاحاً للجميع)
   ========================================================= */
function showToast(message, type = 'warn', duration = 3500) {
  const container = document.getElementById('toastContainer');
  if (!container) {
    console.warn('[Toast]', message);
    return;
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { warn: '⚠️', error: '❌', success: '✅', info: 'ℹ️' };
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}
window.showToast = showToast; // متاح لبقية السكربتات (camera.js مثلاً)

/* =========================================================
   القائمة الجانبية
   ========================================================= */
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  mainNav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    })
  );
}

/* =========================================================
   اختبار اتصال USB Serial — دعم Arduino UNO Rev3 + ESP32
   ========================================================= */
const connectBtn = document.getElementById('connectBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const serialOutput = document.getElementById('serialOutput');
const lineCount = document.getElementById('lineCount');
const connectionDot = document.getElementById('connectionDot');
const connectionText = document.getElementById('connectionText');
const serialSupport = document.getElementById('serialSupport');
const boardTypeSelect = document.getElementById('boardType');
const baudLabel = document.getElementById('baudLabel');
const baudHint = document.getElementById('baudHint');

let serialPort = null;
let reader = null;
let keepReading = false;
let serialLines = 0;

// إعدادات كل لوحة
const BOARD_CONFIG = {
  uno: {
    name: 'Arduino UNO Rev3',
    baudRate: 9600,
    hint: 'سرعة الاتصال: 9600 (Arduino UNO Rev3).'
  },
  esp32: {
    name: 'ESP32-WROOM-32',
    baudRate: 115200,
    hint: 'سرعة الاتصال: 115200 (ESP32).'
  }
};

function currentBoard() {
  const key = boardTypeSelect?.value || 'uno';
  return BOARD_CONFIG[key] || BOARD_CONFIG.uno;
}

function refreshBoardUI() {
  const cfg = currentBoard();
  if (baudLabel) baudLabel.textContent = `${cfg.baudRate} baud`;
  if (baudHint) baudHint.textContent = cfg.hint;
}
if (boardTypeSelect) {
  boardTypeSelect.addEventListener('change', refreshBoardUI);
  refreshBoardUI();
}

if (connectBtn && serialSupport) {
  if (!('serial' in navigator)) {
    serialSupport.textContent = 'متصفحك لا يدعم Web Serial. جرّب Chrome أو Edge على كمبيوتر عبر HTTPS.';
    connectBtn.disabled = true;
  } else {
    serialSupport.textContent = 'Web Serial متاح في هذا المتصفح. الاتصال يتطلب HTTPS أو localhost.';
  }
}

function addSerialLine(line) {
  if (!serialOutput) return;
  const empty = serialOutput.querySelector('.terminal-muted');
  if (empty) empty.remove();
  const p = document.createElement('p');
  p.className = 'terminal-line';
  p.textContent = line;
  serialOutput.appendChild(p);
  serialOutput.scrollTop = serialOutput.scrollHeight;
  serialLines++;
  if (lineCount) lineCount.textContent = serialLines + ' سطر';
}

if (connectBtn) {
  connectBtn.addEventListener('click', async () => {
    if (!('serial' in navigator)) return;
    const cfg = currentBoard();
    try {
      serialPort = await navigator.serial.requestPort();
      await serialPort.open({ baudRate: cfg.baudRate });

      if (connectionDot && connectionDot.parentElement) connectionDot.parentElement.classList.add('connected');
      if (connectionText) connectionText.textContent = `متصل بلوحة ${cfg.name}`;
      connectBtn.disabled = true;
      if (disconnectBtn) disconnectBtn.disabled = false;
      keepReading = true;

      addSerialLine(`🟢 متصل بـ ${cfg.name} @ ${cfg.baudRate} baud`);

      const decoder = new TextDecoderStream();
      const closed = serialPort.readable.pipeTo(decoder.writable);
      reader = decoder.readable.getReader();
      let buffer = '';

      while (keepReading) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const parts = buffer.split(/\r?\n/);
        buffer = parts.pop();
        parts.forEach(line => { if (line.trim()) addSerialLine(line.trim()); });
      }
      if (buffer.trim()) addSerialLine(buffer.trim());
      await closed.catch(() => {});
    } catch (err) {
      if (err.name !== 'NotFoundError') addSerialLine('Serial error: ' + err.message);
      await closeSerial();
    }
  });
}

async function closeSerial() {
  keepReading = false;
  try { if (reader) { await reader.cancel(); reader.releaseLock(); } } catch (e) {}
  reader = null;
  try { if (serialPort) { await serialPort.close(); } } catch (e) {}
  serialPort = null;
  if (connectionDot && connectionDot.parentElement) connectionDot.parentElement.classList.remove('connected');
  if (connectionText) connectionText.textContent = 'غير متصل';
  if (connectBtn) connectBtn.disabled = !('serial' in navigator);
  if (disconnectBtn) disconnectBtn.disabled = true;
}

if (disconnectBtn) disconnectBtn.addEventListener('click', closeSerial);
window.addEventListener('beforeunload', () => { if (reader) reader.cancel().catch(() => {}); });

/* =========================================================
   اختبار المعرفة (Quiz) — أسئلة حسب اللوحة المختارة
   ========================================================= */

// أسئلة Arduino UNO Rev3 (الافتراضية)
const questionsByBoard = {
  uno: [
    { q: 'ما المتحكم الرئيسي المستخدم في القفاز؟', a: ['Arduino UNO Rev3', 'ESP32-WROOM-32', 'Raspberry Pi', 'STM32'], c: 0, e: 'Arduino UNO Rev3 هو وحدة المعالجة والتحكم الرئيسية في التصميم الحالي.' },
    { q: 'كم عدد حساسات الانحناء Flex Sensors؟', a: ['حساس واحد', 'ثلاثة حساسات', 'خمسة حساسات', 'عشرة حساسات'], c: 2, e: 'يوجد حساس لكل إصبع من أصابع اليد الخمسة.' },
    { q: 'ما وظيفة وحدة MPU6050؟', a: ['تشغيل ملفات الصوت', 'قياس الحركة والتسارع والدوران', 'شحن البطارية', 'عرض النصوص'], c: 1, e: 'تقيس MPU6050 التسارع والدوران للمساعدة في تحديد اتجاه اليد وحركتها.' },
    { q: 'ما وظيفة شاشة LCD 16x2؟', a: ['عرض اسم الإشارة وحالة النظام', 'قياس انحناء الإصبع', 'تخزين ملفات MP3', 'شحن القفاز'], c: 0, e: 'شاشة LCD 16x2 تعرض حالة النظام واسم الإشارة المتعرف عليها.' },
    { q: 'ما وظيفة DFPlayer Mini؟', a: ['قراءة حركة اليد', 'تشغيل ملفات MP3', 'معايرة Flex', 'تخزين قوالب الإشارات'], c: 1, e: 'يشغل ملفات صوتية مسجلة مسبقا من بطاقة microSD.' },
    { q: 'كيف يتعرف النموذج الحالي على الإشارات؟', a: ['يفهم أي إشارة تلقائيا', 'يقارن القراءات بقوالب ثابتة تم تدريبها', 'يرسل الفيديو إلى الإنترنت', 'يستخدم ChatGPT مباشرة'], c: 1, e: 'النسخة الحالية تستخدم مطابقة رقمية لقوالب ثابتة؛ لا تستخدم نموذجا للذكاء الاصطناعي بعد.' },
    { q: 'ما الإجراء الصحيح قبل توصيل حساسات Flex بمداخل Arduino UNO؟', a: ['توصيل 5V مباشرة إلى GPIO', 'استخدام مقسم جهد وضمان ألا يتجاوز دخل Analog 5V', 'إزالة مقاومات الحماية', 'توصيل الحساس بالسماعة'], c: 1, e: 'يجب استخدام مقسم جهد لكل حساس وألا يتجاوز جهد دخل Analog 5V (Arduino UNO يتحمل 5V على Analog، لكن مقسم الجهد يحمي الحساس).' },
    { q: 'هل النموذج الحالي مترجم كامل ومعتمد للغة الإشارة المصرية؟', a: ['نعم، لكل الإشارات', 'نعم، مع فهم الجمل', 'لا، هو نموذج أولي لإشارات ثابتة مدربة', 'لا يحتاج إلى اختبار'], c: 2, e: 'يجب جمع بيانات حقيقية والتحقق من معاني الإشارات ودقتها بالتعاون مع مستخدمي لغة الإشارة المصرية.' }
  ],
  esp32: [
    { q: 'ما المتحكم الرئيسي المستخدم في القفاز؟', a: ['Arduino UNO', 'ESP32-WROOM-32', 'Raspberry Pi', 'STM32'], c: 1, e: 'ESP32 هو وحدة المعالجة والتحكم الرئيسية في التصميم.' },
    { q: 'كم عدد حساسات الانحناء Flex Sensors؟', a: ['حساس واحد', 'ثلاثة حساسات', 'خمسة حساسات', 'عشرة حساسات'], c: 2, e: 'يوجد حساس لكل إصبع من أصابع اليد الخمسة.' },
    { q: 'ما وظيفة وحدة MPU6050؟', a: ['تشغيل ملفات الصوت', 'قياس الحركة والتسارع والدوران', 'شحن البطارية', 'عرض النصوص'], c: 1, e: 'تقيس MPU6050 التسارع والدوران للمساعدة في تحديد اتجاه اليد وحركتها.' },
    { q: 'ما وظيفة شاشة OLED SSD1306؟', a: ['عرض اسم الإشارة وحالة النظام', 'قياس انحناء الإصبع', 'تخزين ملفات MP3', 'شحن القفاز'], c: 0, e: 'شاشة SSD1306 تعرض حالة النظام واسم الإشارة المتعرف عليها.' },
    { q: 'ما وظيفة DFPlayer Mini؟', a: ['قراءة حركة اليد', 'تشغيل ملفات MP3', 'معايرة Flex', 'تخزين قوالب الإشارات'], c: 1, e: 'يشغل ملفات صوتية مسجلة مسبقا من بطاقة microSD.' },
    { q: 'كيف يتعرف النموذج الحالي على الإشارات؟', a: ['يفهم أي إشارة تلقائيا', 'يقارن القراءات بقوالب ثابتة تم تدريبها', 'يرسل الفيديو إلى الإنترنت', 'يستخدم ChatGPT مباشرة'], c: 1, e: 'النسخة الحالية تستخدم مطابقة رقمية لقوالب ثابتة؛ لا تستخدم نموذجا للذكاء الاصطناعي بعد.' },
    { q: 'ما الإجراء الصحيح قبل توصيل حساسات Flex بمداخل ESP32؟', a: ['توصيل 5V مباشرة إلى GPIO', 'استخدام مقسم جهد وضمان ألا يتجاوز دخل GPIO 3.3V', 'إزالة مقاومات الحماية', 'توصيل الحساس بالسماعة'], c: 1, e: 'يجب استخدام مقسم جهد لكل حساس وألا يتجاوز جهد أي GPIO مستوى 3.3V.' },
    { q: 'هل النموذج الحالي مترجم كامل ومعتمد للغة الإشارة المصرية؟', a: ['نعم، لكل الإشارات', 'نعم، مع فهم الجمل', 'لا، هو نموذج أولي لإشارات ثابتة مدربة', 'لا يحتاج إلى اختبار'], c: 2, e: 'يجب جمع بيانات حقيقية والتحقق من معاني الإشارات ودقتها بالتعاون مع مستخدمي لغة الإشارة المصرية.' }
  ]
};

let currentBoardKey = 'uno';  // اللوحة الحالية للاختبار
let questions = questionsByBoard[currentBoardKey];
let current = 0;
let answers = Array(questions.length).fill(null);

const quizContent = document.getElementById('quizContent');
const progressText = document.getElementById('quizProgressText');
const progressBar = document.getElementById('quizProgressBar');
const prevBtn = document.getElementById('prevQuestion');
const nextBtn = document.getElementById('nextQuestion');
const resultBox = document.getElementById('quizResult');
const quizBoardHint = document.getElementById('quizBoardHint');

// تحديث تلميح اللوحة في عنوان الاختبار
function updateQuizBoardHint() {
  if (!quizBoardHint) return;
  const label = currentBoardKey === 'uno' ? 'Arduino UNO Rev3' : 'ESP32-WROOM-32';
  quizBoardHint.textContent = `(الأسئلة حسب اللوحة المختارة: ${label})`;
}

// إعادة تحميل الاختبار عند تغيير اللوحة
function reloadQuizForBoard(boardKey) {
  if (!questionsByBoard[boardKey]) return;
  currentBoardKey = boardKey;
  questions = questionsByBoard[boardKey];
  current = 0;
  answers = Array(questions.length).fill(null);
  if (resultBox) resultBox.hidden = true;
  if (nextBtn) nextBtn.disabled = false;
  if (prevBtn) prevBtn.disabled = true;
  updateQuizBoardHint();
  renderQuestion();
  // إشعار للمستخدم
  if (typeof showToast === 'function') {
    const label = boardKey === 'uno' ? 'Arduino UNO Rev3' : 'ESP32-WROOM-32';
    showToast(`🔄 تم تحديث أسئلة الاختبار حسب لوحة ${label}`, 'info', 3000);
  }
}

// ربط تغيير اللوحة في قسم الاتصال بالاختبار
if (boardTypeSelect) {
  boardTypeSelect.addEventListener('change', () => {
    reloadQuizForBoard(boardTypeSelect.value);
  });
}

function renderQuestion() {
  if (!quizContent) return;
  const item = questions[current];
  if (progressText) progressText.textContent = `السؤال ${current + 1} من ${questions.length}`;
  if (progressBar) progressBar.style.width = ((current + 1) / questions.length * 100) + '%';
  quizContent.innerHTML = '';
  const h = document.createElement('h3');
  h.className = 'question-title';
  h.textContent = item.q;
  quizContent.appendChild(h);
  const list = document.createElement('div');
  list.className = 'answers';
  item.a.forEach((answer, index) => {
    const label = document.createElement('label');
    label.className = 'answer-option' + (answers[current] === index ? ' selected' : '');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'quiz-answer';
    input.value = index;
    input.checked = answers[current] === index;
    input.addEventListener('change', () => { answers[current] = index; renderQuestion(); });
    const span = document.createElement('span');
    span.textContent = answer;
    label.append(input, span);
    list.appendChild(label);
  });
  quizContent.appendChild(list);
  if (prevBtn) prevBtn.disabled = current === 0;
  if (nextBtn) nextBtn.textContent = current === questions.length - 1 ? 'إنهاء الاختبار' : 'التالي';
}

if (prevBtn) prevBtn.addEventListener('click', () => { if (current > 0) { current--; renderQuestion(); } });

if (nextBtn) nextBtn.addEventListener('click', () => {
  if (answers[current] === null) { showToast('اختر إجابة قبل الانتقال للسؤال التالي', 'warn'); return; }
  if (current < questions.length - 1) { current++; renderQuestion(); }
  else showResult();
});

function showResult() {
  if (!resultBox) return;
  const score = questions.reduce((sum, q, i) => sum + (answers[i] === q.c ? 1 : 0), 0);
  const percent = Math.round(score / questions.length * 100);
  resultBox.hidden = false;
  const boardLabel = currentBoardKey === 'uno' ? 'Arduino UNO Rev3' : 'ESP32-WROOM-32';
  let html = `<h3>نتيجتك في الاختبار (${boardLabel})</h3><div class="score-number">${score} / ${questions.length}</div><b>${percent}% — ${percent >= 80 ? 'ممتاز!' : percent >= 60 ? 'جيد جدا، واصل التعلم' : 'راجع شرح المشروع وحاول مرة أخرى'}</b><div style="margin-top:14px">`;
  questions.forEach((q, i) => {
    const ok = answers[i] === q.c;
    html += `<div class="review-item"><strong class="${ok ? 'correct' : 'wrong'}">${i + 1}. ${ok ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}</strong><span>${q.q}</span><br><span>الإجابة الصحيحة: ${q.a[q.c]}</span><br><span style="color:#9eb4c7">${q.e}</span></div>`;
  });
  html += '</div><button class="btn primary" id="retryQuiz" style="margin-top:15px">إعادة الاختبار</button>';
  resultBox.innerHTML = html;
  resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const retry = document.getElementById('retryQuiz');
  if (retry) retry.addEventListener('click', () => {
    answers = Array(questions.length).fill(null);
    current = 0;
    resultBox.hidden = true;
    renderQuestion();
    document.getElementById('quiz')?.scrollIntoView({ behavior: 'smooth' });
  });
  if (nextBtn) nextBtn.disabled = true;
  if (prevBtn) prevBtn.disabled = true;

  // ✅ إشعار النتيجة
  if (percent >= 80) {
    showToast('🎉 ممتاز! اجتزت الاختبار بنجاح', 'success', 4000);
  } else if (percent >= 60) {
    showToast('👍 جيد جدا، يمكنك تحسين نتيجتك', 'info', 4000);
  } else {
    showToast('📚 راجع شرح المشروع وحاول مرة أخرى', 'warn', 4000);
  }
}

// التهيئة الأولى
if (quizContent) {
  updateQuizBoardHint();
  renderQuestion();
}
/* =========================================================
   📲 نظام تثبيت التطبيق PWA — المصدر الوحيد للتثبيت
   ========================================================= */
(function () {
  'use strict';

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true ||
    document.referrer.includes('android-app://');

  const installedFlag = localStorage.getItem('app-installed') === 'true';

  const banner = document.getElementById('installBanner');
  const installBtn = document.getElementById('installBtn');
  const closeBtn = document.getElementById('installClose');
  const headerBtn = document.getElementById('installHeaderBtn');
  const iosModal = document.getElementById('iosModal');
  const overlay = document.getElementById('installOverlay');

  if (isStandalone || installedFlag) {
    console.log('✅ التطبيق مثبت — لن يظهر بانر التثبيت');
    if (banner) banner.style.display = 'none';
    if (headerBtn) headerBtn.style.display = 'none';
    if (overlay) overlay.style.display = 'none';
    if (iosModal) iosModal.style.display = 'none';
    return;
  }

  let deferredPrompt = null;

  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isAndroid = /Android/.test(ua);
  const isDesktop = !isIOS && !isAndroid;

  // فحص فترة الرفض
  const dismissedTime = localStorage.getItem('install-dismissed');
  if (dismissedTime) {
    const daysSince = (Date.now() - +dismissedTime) / (1000 * 60 * 60 * 24);
    if (daysSince < 7) {
      console.log('⏸️ المستخدم رفض التثبيت قبل ' + Math.round(daysSince) + ' أيام');
      return;
    }
  }

  function showBanner() {
    if (localStorage.getItem('app-installed') === 'true') return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if (banner) banner.style.display = 'flex';
  }

  function hideBanner(permanent = false) {
    if (banner) banner.style.display = 'none';
    if (permanent) localStorage.setItem('install-dismissed', Date.now().toString());
  }

  function showHeaderBtn() {
    if (localStorage.getItem('app-installed') === 'true') return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if (headerBtn) headerBtn.style.display = 'inline-block';
  }

  function closeIosModal() {
    if (iosModal) iosModal.style.display = 'none';
    if (overlay) overlay.style.display = 'none';
    document.body.style.overflow = '';
  }
  window.closeIosModal = closeIosModal;

  window.openInstallModal = function () {
    if (localStorage.getItem('app-installed') === 'true' ||
        window.matchMedia('(display-mode: standalone)').matches) {
      showToast('التطبيق مثبت بالفعل على جهازك', 'info');
      return;
    }
    if (isIOS) {
      if (iosModal) iosModal.style.display = 'block';
      if (overlay) overlay.style.display = 'block';
      document.body.style.overflow = 'hidden';
    } else if (deferredPrompt) {
      showBanner();
    } else {
      showToast(
        isDesktop
          ? 'اضغط ⊕ في شريط العنوان، أو القائمة ⋮ → تثبيت'
          : 'القائمة ⋮ → "تثبيت التطبيق"',
        'warn',
        6000
      );
    }
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    console.log('📲 التطبيق قابل للتثبيت');
    showHeaderBtn();
    setTimeout(() => { if (window.scrollY < 300) showBanner(); }, 3000);
  });

  if (isIOS) {
    showHeaderBtn();
    if (banner) {
      const bannerSubtitle = banner.querySelector('.install-text span');
      if (bannerSubtitle) bannerSubtitle.textContent = 'اضغط زر المشاركة ⬆️ ثم "إضافة للشاشة"';
    }
    setTimeout(() => { if (window.scrollY < 300) showBanner(); }, 5000);
  }

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (isIOS) { window.openInstallModal(); return; }
      if (!deferredPrompt) { window.openInstallModal(); return; }
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        console.log('✅ المستخدم وافق على التثبيت');
        localStorage.setItem('app-installed', 'true');
        localStorage.setItem('app-installed-date', Date.now().toString());
        hideBanner();
        if (headerBtn) headerBtn.style.display = 'none';
        showToast('🎉 تم تثبيت التطبيق بنجاح!', 'success', 4000);
      } else {
        console.log('❌ المستخدم رفض التثبيت');
        hideBanner(true);
      }
      deferredPrompt = null;
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => hideBanner(true));
  }

  window.addEventListener('appinstalled', () => {
    console.log('🎉 التطبيق اتثبت بنجاح');
    localStorage.setItem('app-installed', 'true');
    localStorage.setItem('app-installed-date', Date.now().toString());
    localStorage.removeItem('install-dismissed');
    hideBanner();
    if (headerBtn) headerBtn.style.display = 'none';
    deferredPrompt = null;
    showToast('🎉 تم تثبيت التطبيق بنجاح!', 'success', 4000);
  });

  let scrollTriggered = false;
  window.addEventListener('scroll', () => {
    if (localStorage.getItem('app-installed') === 'true') return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if (scrollTriggered) return;
    if (window.scrollY > 500) {
      scrollTriggered = true;
      if (!localStorage.getItem('install-dismissed')) showBanner();
    }
  }, { passive: true });
})();
