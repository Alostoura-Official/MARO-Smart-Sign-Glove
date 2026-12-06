import { FilesetResolver, HandLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";

const video = document.getElementById('webcam');
const canvas = document.getElementById('overlay');
const ctx = canvas.getContext('2d');
const oledText = document.getElementById('oledText');
const oledSub = document.getElementById('oledSub');
const statusBox = document.getElementById('statusBox');
const trainedList = document.getElementById('trainedList');
const placeholder = document.getElementById('videoPlaceholder');
const trainBtn = document.getElementById('trainBtn');
const trainingPanel = document.getElementById('trainingPanel');
const cameraToggleBtn = document.getElementById('cameraToggleBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const gestureNameInput = document.getElementById('gestureName');

let handLandmarker = null;
let lastVideoTime = -1;
const STORAGE_KEY = 'maro-trained-gestures-v1';
let trainedGestures = loadTrainedGestures();
let editingGestureId = null;
let isTrainingMode = false;
let trainingSamples = [];
let trainingName = '';
let currentFingerAngles = [];
let cameraStream = null;
let isProcessing = false;
let cameraActive = false;

/* =========================================================
   تحميل / حفظ الإشارات
   ========================================================= */
function loadTrainedGestures() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved)
      ? saved.filter(g => g && typeof g.name === 'string' && Array.isArray(g.angles) && g.angles.length === 5)
      : [];
  } catch (_) { return []; }
}
trainedGestures.forEach(g => { if (!g.id) g.id = makeGestureId(); });

function persistGestures() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trainedGestures)); }
  catch (_) { statusBox.innerText = '⚠️ تعذر حفظ الإشارات في ذاكرة الجهاز'; }
}

function makeGestureId() {
  return 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

updateTrainedList();

/* =========================================================
   إعدادات التعرف (State Machine)
   ========================================================= */
let currentRecognizedGesture = null;
let lastSpokenGesture = null;
let stableFrames = 0;
const REQUIRED_STABLE_FRAMES = 10;
let lastSeenTime = 0;

let lastSpokenTime = 0;
const SPEAK_COOLDOWN_MS = 3000;

/* =========================================================
   تهيئة MediaPipe
   ========================================================= */
async function initMediaPipe() {
  statusBox.innerText = '⏳ جاري تحميل نماذج الذكاء الاصطناعي...';
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.2/wasm"
    );
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      numHands: 1
    });
    statusBox.innerText = '✅ جاهز! اضغط تشغيل الكاميرا';
    updateToggleBtn();
  } catch (e) {
    statusBox.innerText = '⚠️ تعذّر تحميل النموذج. تحقق من الاتصال بالإنترنت.';
    statusBox.classList.add('error');
  }
}
initMediaPipe();

/* =========================================================
   تحديث مظهر زر التشغيل/الإيقاف
   ========================================================= */
function updateToggleBtn() {
  if (!cameraToggleBtn) return;
  if (cameraActive) {
    cameraToggleBtn.textContent = '⏹ إيقاف الكاميرا';
    cameraToggleBtn.classList.remove('cv-btn-primary');
    cameraToggleBtn.classList.add('cv-btn-danger');
  } else {
    cameraToggleBtn.textContent = '▶ تشغيل الكاميرا';
    cameraToggleBtn.classList.remove('cv-btn-danger');
    cameraToggleBtn.classList.add('cv-btn-primary');
  }
}

/* =========================================================
   تبديل الكاميرا (تشغيل/إيقاف)
   ========================================================= */
async function toggleCamera() {
  if (cameraActive) {
    stopCamera();
  } else {
    await startCamera();
  }
}

/* =========================================================
   تشغيل الكاميرا
   ========================================================= */
async function startCamera() {
  if (!handLandmarker) {
    if (typeof showToast === 'function') showToast('النموذج لا يزال يُحمّل، انتظر قليلاً.', 'warn');
    else alert('النموذج لا يزال يُحمّل، انتظر قليلاً.');
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = cameraStream;
    placeholder.style.display = 'none';
    cameraActive = true;
    updateToggleBtn();

    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      isProcessing = true;
      requestAnimationFrame(processFrame);
    };
    statusBox.innerText = '⚡ الكاميرا تعمل... ابدأ بعمل إشارة';
    statusBox.classList.remove('error');
  } catch (e) {
    statusBox.innerText = '⚠️ تعذّر الوصول للكاميرا. اسمح بالوصول من المتصفح.';
    statusBox.classList.add('error');
    cameraActive = false;
    updateToggleBtn();
  }
}

/* =========================================================
   إيقاف الكاميرا
   ========================================================= */
function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
  if (video.srcObject) video.srcObject = null;

  isProcessing = false;
  lastVideoTime = -1;
  currentFingerAngles = [];
  cameraActive = false;

  if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (placeholder) placeholder.style.display = 'flex';
  updateToggleBtn();
  resetRecognitionState();

  if (statusBox) {
    statusBox.innerText = '⏹️ تم إيقاف الكاميرا';
    statusBox.classList.remove('error');
  }

  if (typeof showToast === 'function') {
    showToast('تم إيقاف الكاميرا', 'info', 2500);
  }
}
window.stopCamera = stopCamera;

/* =========================================================
   حلقة معالجة الفيديو
   ========================================================= */
function processFrame() {
  if (!isProcessing) return;

  if (!handLandmarker || video.readyState < 2) {
    requestAnimationFrame(processFrame);
    return;
  }

  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const results = handLandmarker.detectForVideo(video, performance.now());

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const drawingUtils = new DrawingUtils(ctx);

    if (results.landmarks && results.landmarks.length > 0) {
      const landmarks = results.landmarks[0];
      drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: '#00e5ff', lineWidth: 3 });
      drawingUtils.drawLandmarks(landmarks, { color: '#7c4dff', lineWidth: 1, radius: 3 });

      currentFingerAngles = calculateFingerAngles(landmarks);
      lastSeenTime = Date.now();

      if (isTrainingMode) {
        trainingSamples.push([...currentFingerAngles]);
        if (trainingSamples.length >= 30) {
          finishTraining();
        }
      } else if (trainedGestures.length > 0) {
        recognizeGesture();
      }
    } else {
      currentFingerAngles = [];
      if (Date.now() - lastSeenTime > 500) {
        resetRecognitionState();
      }
    }
  }
  requestAnimationFrame(processFrame);
}

/* =========================================================
   حساب زوايا الإصابع
   ========================================================= */
function calculateFingerAngles(landmarks) {
  const fingers = [
    [1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]
  ];
  let angles = [];
  fingers.forEach(finger => {
    const p1 = landmarks[finger[1]];
    const p2 = landmarks[finger[2]];
    const p3 = landmarks[finger[3]];
    const v1 = { x: p2.x - p1.x, y: p2.y - p1.y };
    const v2 = { x: p3.x - p2.x, y: p3.y - p2.y };
    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2);
    const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2);
    let angle = Math.acos(dot / (mag1 * mag2)) * (180 / Math.PI);
    angles.push(angle);
  });
  return angles;
}

function resetRecognitionState() {
  currentRecognizedGesture = null;
  stableFrames = 0;
  if (oledText) {
    oledText.innerText = 'WAITING';
    oledText.style.color = 'var(--cv-primary)';
  }
  if (oledSub) oledSub.innerText = 'No gesture detected';
}

/* =========================================================
   تبديل وضع التدريب
   ========================================================= */
function toggleTraining() {
  if (isTrainingMode) {
    isTrainingMode = false;
    trainingSamples = [];
    trainingName = '';
    editingGestureId = null;
    trainBtn.innerText = 'بدء التدريب';
    trainBtn.classList.remove('cv-btn-danger');
    trainBtn.classList.add('cv-btn-secondary');
    trainingPanel.classList.remove('training-active');
    statusBox.innerText = '⚡ تم إلغاء التدريب. جاهز للتعرف...';
    return;
  }

  const name = gestureNameInput.value.trim();
  if (!name) {
    if (typeof showToast === 'function') showToast('الرجاء إدخال اسم الإشارة', 'warn');
    else alert('الرجاء إدخال اسم الإشارة');
    return;
  }
  if (currentFingerAngles.length === 0) {
    if (typeof showToast === 'function') showToast('لم يتم اكتشاف يد. شغّل الكاميرا واجعل اليد ظاهرة أولاً.', 'warn');
    else alert('لم يتم اكتشاف يد. قف أمام الكاميرا أولاً.');
    return;
  }

  isTrainingMode = true;
  trainingSamples = [];
  trainingName = name;
  trainBtn.innerText = 'إلغاء التدريب';
  trainBtn.classList.remove('cv-btn-secondary');
  trainBtn.classList.add('cv-btn-danger');
  trainingPanel.classList.add('training-active');
  statusBox.innerText = '📸 جاري تسجيل الإشارة... (' + name + ')';

  resetRecognitionState();
}

/* =========================================================
   إنهاء التدريب وحفظ الإشارة
   ========================================================= */
function finishTraining() {
  if (trainingSamples.length < 10) {
    statusBox.innerText = '⚠️ لم يتم تسجيل عينات كافية. حاول مرة أخرى.';
    isTrainingMode = false;
    trainBtn.innerText = 'بدء التدريب';
    trainBtn.classList.remove('cv-btn-danger');
    trainBtn.classList.add('cv-btn-secondary');
    trainingPanel.classList.remove('training-active');
    return;
  }

  let avgAngles = [0, 0, 0, 0, 0];
  trainingSamples.forEach(s => {
    for (let i = 0; i < 5; i++) avgAngles[i] += s[i];
  });
  for (let i = 0; i < 5; i++) avgAngles[i] /= trainingSamples.length;

  if (editingGestureId) {
    const target = trainedGestures.find(g => g.id === editingGestureId);
    if (target) { target.name = trainingName; target.angles = avgAngles; }
    editingGestureId = null;
  } else {
    trainedGestures.push({ id: makeGestureId(), name: trainingName, angles: avgAngles });
  }
  persistGestures();
  updateTrainedList();

  isTrainingMode = false;
  trainingSamples = [];
  trainingName = '';
  trainBtn.innerText = 'بدء التدريب';
  trainBtn.classList.remove('cv-btn-danger');
  trainBtn.classList.add('cv-btn-secondary');
  trainingPanel.classList.remove('training-active');

  gestureNameInput.value = '';
  statusBox.innerText = '✅ تم تدريب الإشارة بنجاح! جاهز للتعرف التلقائي.';
  speak("تم التدريب بنجاح");

  resetRecognitionState();
  lastSpokenGesture = null;

  if (typeof showToast === 'function') {
    showToast('✅ تم تدريب الإشارة بنجاح', 'success', 3000);
  }
}

/* =========================================================
   التعرف التلقائي (State Machine + Cooldown)
   ========================================================= */
function recognizeGesture() {
  if (currentFingerAngles.length === 0) return;

  let bestMatch = null;
  let minDiff = Infinity;

  trainedGestures.forEach(g => {
    let diff = 0;
    for (let i = 0; i < 5; i++) {
      diff += Math.abs(currentFingerAngles[i] - g.angles[i]);
    }
    diff /= 5;
    if (diff < minDiff) {
      minDiff = diff;
      bestMatch = g;
    }
  });

  if (bestMatch && minDiff < 25) {
    if (currentRecognizedGesture !== bestMatch.name) {
      currentRecognizedGesture = bestMatch.name;
      stableFrames = 1;
    } else {
      stableFrames++;
    }

    if (stableFrames >= REQUIRED_STABLE_FRAMES) {
      const now = Date.now();
      const timeSinceLastSpoken = now - lastSpokenTime;
      const isNewGesture = currentRecognizedGesture !== lastSpokenGesture;
      const cooldownPassed = timeSinceLastSpoken >= SPEAK_COOLDOWN_MS;

      if (isNewGesture || cooldownPassed) {
        oledText.innerText = bestMatch.name;
        oledText.style.color = 'var(--cv-primary)';
        oledSub.innerText = 'Match: ' + (100 - minDiff).toFixed(1) + '%';
        speak(bestMatch.name);
        lastSpokenGesture = currentRecognizedGesture;
        lastSpokenTime = now;
      } else {
        oledText.innerText = bestMatch.name;
        oledText.style.color = 'var(--cv-primary)';
        oledSub.innerText = 'Match: ' + (100 - minDiff).toFixed(1) + '% (Narrated)';
      }
    }
  } else {
    if (currentRecognizedGesture !== null) {
      currentRecognizedGesture = null;
      stableFrames = 0;
      oledText.innerText = 'UNKNOWN';
      oledText.style.color = 'var(--cv-danger)';
      oledSub.innerText = 'No match found';
    }
  }
}

/* =========================================================
   عرض قائمة الإشارات المدربة
   ========================================================= */
function updateTrainedList() {
  trainedList.replaceChildren();
  if (trainedGestures.length === 0) {
    trainedList.textContent = 'لا توجد إشارات مدربة بعد.';
    return;
  }
  trainedGestures.forEach((g, i) => {
    const row = document.createElement('div');
    row.className = 'cv-trained-row';
    const info = document.createElement('div');
    info.className = 'cv-trained-info';
    const name = document.createElement('strong');
    name.textContent = `${i + 1}. ${g.name}`;
    const angles = document.createElement('small');
    angles.className = 'ang';
    angles.textContent = g.angles.map(a => Number(a).toFixed(0)).join(' | ');
    info.append(name, angles);
    const actions = document.createElement('div');
    actions.className = 'cv-gesture-actions';
    const edit = document.createElement('button');
    edit.type = 'button'; edit.className = 'cv-gesture-edit'; edit.textContent = 'تعديل';
    edit.dataset.action = 'edit'; edit.dataset.id = g.id;
    const remove = document.createElement('button');
    remove.type = 'button'; remove.className = 'cv-gesture-delete'; remove.textContent = 'حذف';
    remove.dataset.action = 'delete'; remove.dataset.id = g.id;
    actions.append(edit, remove);
    row.append(info, actions);
    trainedList.append(row);
  });
}

/* =========================================================
   تعديل / حذف إشارة
   ========================================================= */
function editGesture(id) {
  const gesture = trainedGestures.find(g => g.id === id);
  if (!gesture) return;
  const name = prompt('اكتب الاسم الجديد أو اتركه كما هو ثم اضغط موافق لإعادة تسجيل الإشارة', gesture.name);
  if (name === null) return;
  const cleanName = name.trim();
  if (!cleanName) {
    if (typeof showToast === 'function') showToast('اسم الإشارة لا يمكن أن يكون فارغاً', 'warn');
    else alert('اسم الإشارة لا يمكن أن يكون فارغا');
    return;
  }
  if (currentFingerAngles.length === 0) {
    if (typeof showToast === 'function') showToast('شغّل الكاميرا واجعل اليد ظاهرة أولاً', 'warn');
    else alert('شغل الكاميرا واجعل اليد ظاهرة أولا لإعادة تسجيل الإشارة');
    return;
  }
  trainingName = cleanName;
  editingGestureId = id;
  trainingSamples = [];
  isTrainingMode = true;
  trainBtn.innerText = 'إلغاء التعديل';
  trainBtn.classList.remove('cv-btn-secondary');
  trainBtn.classList.add('cv-btn-danger');
  trainingPanel.classList.add('training-active');
  statusBox.innerText = '📸 أعد تشكيل الإشارة لتسجيل 30 عينة وتحديثها';
}

function deleteGesture(id) {
  const gesture = trainedGestures.find(g => g.id === id);
  if (!gesture || !confirm(`هل تريد حذف إشارة "${gesture.name}"؟`)) return;
  trainedGestures = trainedGestures.filter(g => g.id !== id);
  persistGestures(); updateTrainedList();
  if (currentRecognizedGesture === gesture.name) resetRecognitionState();
  statusBox.innerText = 'تم حذف الإشارة';
  if (typeof showToast === 'function') {
    showToast(`تم حذف "${gesture.name}"`, 'info', 2500);
  }
}

trainedList.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  if (button.dataset.action === 'edit') editGesture(button.dataset.id);
  if (button.dataset.action === 'delete') deleteGesture(button.dataset.id);
});

function clearAll() {
  if (trainedGestures.length && !confirm('هل تريد مسح جميع الإشارات المدربة نهائيا من هذا الجهاز؟')) return;
  trainedGestures = [];
  editingGestureId = null;
  persistGestures();
  updateTrainedList();
  resetRecognitionState();
  lastSpokenGesture = null;
  lastSpokenTime = 0;
  statusBox.innerText = '⚡ تم مسح الإشارات';
  if (typeof showToast === 'function') {
    showToast('تم مسح جميع الإشارات', 'info', 2500);
  }
}

/* =========================================================
   دالة تشغيل الصوت — تدعم اختيار ذكر/أنثى
   ========================================================= */
function speak(text) {
  if (!('speechSynthesis' in window)) return;

  const genderSelector = document.getElementById('voiceGender');
  const gender = genderSelector ? genderSelector.value : 'female';

  const doSpeak = () => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';

    if (gender === 'female') {
      utterance.pitch = 1.4;
      utterance.rate = 1.0;
      const voices = speechSynthesis.getVoices();
      const femaleVoice = voices.find(v =>
        v.lang.startsWith('ar') && (
          v.name.toLowerCase().includes('female') ||
          v.name.includes('Hoda') || v.name.includes('Salma') ||
          v.name.includes('Zeina') || v.name.includes('Laila') || v.name.includes('Mariam')
        )
      );
      if (femaleVoice) utterance.voice = femaleVoice;
    } else {
      utterance.pitch = 0.7;
      utterance.rate = 1.0;
      const voices = speechSynthesis.getVoices();
      const maleVoice = voices.find(v =>
        v.lang.startsWith('ar') && (
          v.name.toLowerCase().includes('male') ||
          v.name.includes('Maged') || v.name.includes('Naayf') ||
          v.name.includes('Tarik') || v.name.includes('Hamza')
        )
      );
      if (maleVoice) utterance.voice = maleVoice;
    }
    window.speechSynthesis.speak(utterance);
  };

  if (speechSynthesis.getVoices().length === 0) {
    speechSynthesis.onvoiceschanged = () => {
      speechSynthesis.onvoiceschanged = null;
      doSpeak();
    };
  } else {
    doSpeak();
  }
}

/* =========================================================
   ربط الأحداث
   ========================================================= */
if (cameraToggleBtn) cameraToggleBtn.addEventListener('click', toggleCamera);
trainBtn.addEventListener('click', toggleTraining);
clearAllBtn.addEventListener('click', clearAll);

// إغلاق الكاميرا عند مغادرة الصفحة
window.addEventListener('beforeunload', () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
  }
});
