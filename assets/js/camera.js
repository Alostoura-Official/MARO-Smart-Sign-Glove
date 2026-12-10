
import {
  FilesetResolver,
  HandLandmarker,
  DrawingUtils
} from "@mediapipe/tasks-vision";

/* ================================================================
   MARO SMART SIGN GLOVE
   الكاميرا + تتبع اليد + تدريب الإشارات + التعرف عليها
   ================================================================ */


/* ======================= 1) عناصر الصفحة ======================= */

const video = document.getElementById("webcam");
const canvas = document.getElementById("overlay");
const ctx = canvas ? canvas.getContext("2d") : null;

const oledText = document.getElementById("oledText");
const oledSub = document.getElementById("oledSub");
const statusBox = document.getElementById("statusBox");

const trainedList = document.getElementById("trainedList");
const placeholder = document.getElementById("videoPlaceholder");

const trainBtn = document.getElementById("trainBtn");
const trainingPanel = document.getElementById("trainingPanel");

const startCameraBtn = document.getElementById("startCameraBtn");
const stopCameraBtn = document.getElementById("stopCameraBtn");
const clearAllBtn = document.getElementById("clearAllBtn");

const gestureNameInput = document.getElementById("gestureName");
const voiceGenderSelect = document.getElementById("voiceGender");


/* ======================= 2) الإعدادات والثوابت ================= */

// مفتاح تخزين الإشارات المدربة
const STORAGE_KEY = "maro-trained-gestures-v3-world-only";

// ----- إعدادات التدريب -----
const REQUIRED_SAMPLES = 30;
const MIN_TRAINING_SAMPLES = REQUIRED_SAMPLES;
const SAMPLE_INTERVAL_MS = 100;
const MAX_TRAINING_STDDEV = 15;

// ----- فحص استقرار التدريب المباشر -----
const LIVE_STABILITY_CHECK_EVERY = 5;
const LIVE_STABILITY_FACTOR = 1.2;
const MAX_UNSTABLE_WINDOWS = 2;

// ----- إعدادات التعرف -----
const MATCH_THRESHOLD = 12;
const PER_FINGER_THRESHOLD = 25;
const MIN_MATCH_MARGIN = 5;

// مدة ثبات الإشارة قبل اعتماد التعرف
const REQUIRED_STABLE_DURATION_MS = 400;

// ----- إعدادات النطق -----
const SPEAK_COOLDOWN_MS = 3000;
const HAND_LOST_RESET_MS = 500;
const HAND_LOST_SPEECH_RESET_MS = 2000;

// ----- منع تكرار الإشارات -----
const DUPLICATE_GESTURE_THRESHOLD = 8;

// ----- إعدادات الكاميرا -----
const CAMERA_WIDTH = 640;
const CAMERA_HEIGHT = 480;

// ----- الثوابت الهندسية -----
const FINGER_COUNT = 5;
const MAX_ANGLE_VALUE = 180;

// ----- روابط MediaPipe -----
const MEDIAPIPE_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.2/wasm";

const HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";


/* ======================= 3) متغيرات حالة النظام ================= */

// ----- نموذج الذكاء الاصطناعي -----
let handLandmarker = null;
let drawingUtils = null;
let mediaPipeInitPromise = null;

// ----- الكاميرا -----
let cameraStream = null;
let cameraStartToken = 0;
let isStartingCamera = false;

// ----- تجهيز الفيديو -----
let isPreparingVideo = false;
let videoPreparationToken = 0;

// ----- حلقة معالجة الفيديو -----
let frameRequestId = null;
let isProcessing = false;
let frameLoopStarted = false;
let lastVideoTime = -1;

// ----- توقيتات النظام -----
let lastSeenTime = 0;
let lastDetectionErrorTime = 0;
let lastSampleTime = 0;

// ----- البيانات المدربة -----
let trainedGestures = loadTrainedGestures();

// ----- حالة التدريب -----
let isTrainingMode = false;
let editingGestureId = null;
let trainingSamples = [];
let trainingName = "";
let unstableTrainingWindows = 0;

// ----- حالة التعرف -----
let currentFingerAngles = [];
let currentRecognizedGesture = null;
let recognitionCandidateSince = 0;

// ----- حالة النطق -----
let lastSpokenGesture = null;
let lastSpokenTime = 0;
let speechRequestToken = 0;
let pendingVoicesChangedHandler = null;
let speechFallbackTimer = null;

// ----- أعلام النظام -----
let hasWarnedAboutWorldLandmarks = false;
let isPageUnloading = false;


/* ======================= 4) الدوال المساعدة ===================== */

// عرض حالة النظام
function setStatus(message, isError = false) {
  if (!statusBox) return;

  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
}


// عرض إشعار للمستخدم
function showMessage(message, type = "info") {
  if (typeof window.showToast === "function") {
    window.showToast(message, type);
  } else {
    console.info(`[MARO ${type}] ${message}`);
  }
}


// إنشاء معرف فريد للإشارة
function makeGestureId() {
  return (
    "g-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 8)
  );
}


// إنشاء نسخة مستقلة من الإشارات
function cloneGestures(gestures) {
  return gestures.map((gesture) => ({
    ...gesture,
    angles: [...gesture.angles]
  }));
}


// تنظيف اسم الإشارة
function normalizeGestureName(name) {
  return String(name || "").trim().replace(/\s+/g, " ");
}


// التحقق من صحة مصفوفة زوايا الأصابع
function isValidAngleArray(angles) {
  return (
    Array.isArray(angles) &&
    angles.length === FINGER_COUNT &&
    angles.every(
      (angle) =>
        Number.isFinite(angle) &&
        angle >= 0 &&
        angle <= MAX_ANGLE_VALUE
    )
  );
}


// إعادة ضبط مرشح التعرف
function resetRecognitionCandidate() {
  currentRecognizedGesture = null;
  recognitionCandidateSince = 0;
}


// إعادة ضبط واجهة التعرف
function resetRecognitionState(showWaiting = true) {
  resetRecognitionCandidate();

  if (showWaiting && oledText) {
    oledText.textContent = "WAITING";
    oledText.style.color = "var(--cv-primary)";
  }

  if (showWaiting && oledSub) {
    oledSub.textContent = "No gesture detected";
  }
}


// تحديث واجهة التدريب
function setTrainingUI(active, editMode = false) {
  if (trainBtn) {
    trainBtn.textContent = active
      ? editMode
        ? "إلغاء التعديل"
        : "إلغاء التدريب"
      : "بدء التدريب";

    trainBtn.classList.toggle("cv-btn-danger", active);
    trainBtn.classList.toggle("cv-btn-secondary", !active);
  }

  if (trainingPanel) {
    trainingPanel.classList.toggle("training-active", active);
  }
}


/* ======================= 5) حفظ واسترجاع البيانات ============== */

// تحميل الإشارات المحفوظة
function loadTrainedGestures() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

    if (!Array.isArray(saved)) return [];

    return saved
      .filter(
        (gesture) =>
          gesture &&
          typeof gesture.name === "string" &&
          normalizeGestureName(gesture.name).length > 0 &&
          isValidAngleArray(gesture.angles)
      )
      .map((gesture) => ({
        ...gesture,
        id:
          typeof gesture.id === "string" && gesture.id
            ? gesture.id
            : makeGestureId(),
        name: normalizeGestureName(gesture.name),
        angles: gesture.angles.map(Number)
      }));

  } catch (error) {
    console.error("MARO Storage Load Error:", error);
    return [];
  }
}


// حفظ الإشارات في ذاكرة الجهاز
function persistGestures() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trainedGestures));
    return true;

  } catch (error) {
    console.error("MARO Storage Save Error:", error);

    setStatus("⚠️ تعذر حفظ الإشارات في ذاكرة الجهاز", true);
    return false;
  }
}


// اكتشاف الإشارات المحفوظة من إصدار سابق
function checkLegacyGestures() {
  try {
    const legacyKey = "maro-trained-gestures-v2-3d";
    const legacyData = localStorage.getItem(legacyKey);
    const currentData = localStorage.getItem(STORAGE_KEY);

    if (legacyData && !currentData) {
      const parsedData = JSON.parse(legacyData);
      const count = Array.isArray(parsedData) ? parsedData.length : 0;

      if (count > 0) {
        setTimeout(() => {
          showMessage(
            `تم اكتشاف ${count} إشارة من إصدار سابق. يُرجى إعادة تدريبها للنظام الجديد.`,
            "info"
          );
        }, 3000);

        console.warn(
          `MARO: وجدت ${count} إشارة من v2-3d. يرجى إعادة التدريب.`
        );
      }
    }

  } catch (error) {
    console.warn("MARO Legacy Check Error:", error);
  }
}


/* ======================= 6) تهيئة الذكاء الاصطناعي ============== */

// تحميل نموذج MediaPipe
async function initMediaPipe() {
  if (handLandmarker) return true;

  if (mediaPipeInitPromise) {
    return mediaPipeInitPromise;
  }

  mediaPipeInitPromise = (async () => {
    setStatus("⏳ جاري تحميل نماذج الذكاء الاصطناعي...");

    let createdLandmarker = null;

    try {
      const vision = await FilesetResolver.forVisionTasks(
        MEDIAPIPE_WASM_URL
      );

      if (isPageUnloading) return false;

      const baseOptions = {
        modelAssetPath: HAND_MODEL_URL,
        delegate: "GPU"
      };

      const options = {
        baseOptions,
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.6
      };

      // محاولة استخدام GPU أولا
      try {
        createdLandmarker = await HandLandmarker.createFromOptions(
          vision,
          options
        );

      } catch (gpuError) {
        console.warn(
          "MARO GPU unavailable. Falling back to CPU:",
          gpuError
        );

        if (isPageUnloading) return false;

        // الانتقال إلى CPU عند فشل GPU
        options.baseOptions = {
          ...baseOptions,
          delegate: "CPU"
        };

        createdLandmarker = await HandLandmarker.createFromOptions(
          vision,
          options
        );
      }

      // منع اعتماد النموذج بعد مغادرة الصفحة
      if (isPageUnloading) {
        try {
          createdLandmarker?.close();
        } catch (_) {
          // تجاهل خطأ إغلاق النموذج
        }

        createdLandmarker = null;
        return false;
      }

      handLandmarker = createdLandmarker;

      // تهيئة أدوات الرسم
      if (ctx) {
        drawingUtils = new DrawingUtils(ctx);
      }

      setStatus("✅ جاهز! اضغط تشغيل الكاميرا");

      return true;

    } catch (error) {
      console.error("MARO MediaPipe Initialization Error:", error);

      try {
        createdLandmarker?.close();
      } catch (closeError) {
        console.warn("MARO Model Cleanup Error:", closeError);
      }

      handLandmarker = null;
      drawingUtils = null;

      setStatus(
        "⚠️ تعذر تحميل نموذج الذكاء الاصطناعي. تحقق من الاتصال أو ملفات النموذج.",
        true
      );

      return false;

    } finally {
      mediaPipeInitPromise = null;
    }
  })();

  return mediaPipeInitPromise;
}


/* ======================= 7) تشغيل وإيقاف الكاميرا =============== */

// تشغيل الكاميرا
async function startCamera() {
  if (cameraStream || isStartingCamera) return;
  if (isPageUnloading) return;

  if (!video || !canvas) {
    setStatus("⚠️ لم يتم العثور على عناصر الفيديو أو Canvas", true);
    return;
  }

  const requestToken = ++cameraStartToken;
  isStartingCamera = true;

  try {
    // التحقق من دعم الكاميرا
    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setStatus("⚠️ المتصفح لا يدعم الوصول إلى الكاميرا", true);
      return;
    }

    // تحميل نموذج الذكاء الاصطناعي عند الحاجة
    if (!handLandmarker) {
      showMessage("جاري تجهيز نموذج الذكاء الاصطناعي", "info");

      const initialized = await initMediaPipe();

      if (requestToken !== cameraStartToken) return;
      if (!initialized || !handLandmarker) return;
    }

    if (requestToken !== cameraStartToken) return;

    // طلب إذن الوصول إلى الكاميرا
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "user" },
        width: { ideal: CAMERA_WIDTH },
        height: { ideal: CAMERA_HEIGHT }
      }
    });

    // إيقاف التدفق إذا أصبح الطلب قديما
    if (requestToken !== cameraStartToken || isPageUnloading) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    cameraStream = stream;

    // تحسين العرض على الهواتف
    video.playsInline = true;

    video.onloadedmetadata = () => {
      handleVideoReady();
    };

    video.srcObject = stream;

    if (placeholder) {
      placeholder.style.display = "none";
    }

    if (stopCameraBtn) {
      stopCameraBtn.style.display = "block";
    }

    setStatus("⚡ تم تشغيل الكاميرا... ضع يدك أمام الكاميرا");

    // معالجة حالة تحميل بيانات الفيديو مسبقا
    if (video.readyState >= 1) {
      handleVideoReady();
    }

  } catch (error) {
    console.error("MARO Camera Error:", error);

    if (requestToken === cameraStartToken) {
      setStatus(
        "⚠️ تعذر الوصول للكاميرا. تحقق من الأذونات وعدم استخدام الكاميرا في تطبيق آخر.",
        true
      );
    }

  } finally {
    if (requestToken === cameraStartToken) {
      isStartingCamera = false;
    }
  }
}


// تجهيز الفيديو وبدء حلقة المعالجة
async function handleVideoReady() {
  if (!cameraStream || !video || !canvas) return;

  // منع تشغيل أكثر من عملية تجهيز للفيديو
  if (frameLoopStarted || isPreparingVideo) return;

  isPreparingVideo = true;

  const activeStream = cameraStream;
  const preparationToken = ++videoPreparationToken;

  try {
    canvas.width = video.videoWidth || CAMERA_WIDTH;
    canvas.height = video.videoHeight || CAMERA_HEIGHT;

    await video.play();

    // التحقق من صلاحية عملية التجهيز بعد الانتظار
    if (preparationToken !== videoPreparationToken) return;
    if (cameraStream !== activeStream) return;
    if (isPageUnloading) return;

    // تفعيل حلقة المعالجة مرة واحدة فقط
    isProcessing = true;
    frameLoopStarted = true;
    lastVideoTime = -1;

    frameRequestId = requestAnimationFrame(processFrame);

  } catch (error) {
    console.error("MARO Video Playback Error:", error);

    if (
      preparationToken === videoPreparationToken &&
      cameraStream === activeStream
    ) {
      setStatus("⚠️ تعذر تشغيل عرض الكاميرا", true);
      stopCamera({ silent: true });
    }

  } finally {
    // عدم تحرير القفل لعملية تجهيز أحدث
    if (preparationToken === videoPreparationToken) {
      isPreparingVideo = false;
    }
  }
}


// إيقاف الكاميرا وتنظيف مواردها
function stopCamera(options = {}) {
  const { silent = false } = options;

  // إلغاء أي طلب تشغيل أو تجهيز سابق
  cameraStartToken++;
  videoPreparationToken++;

  isStartingCamera = false;
  isPreparingVideo = false;

  // إيقاف حلقة معالجة الفيديو
  isProcessing = false;
  frameLoopStarted = false;

  if (frameRequestId !== null) {
    cancelAnimationFrame(frameRequestId);
    frameRequestId = null;
  }

  // إيقاف جميع مسارات الكاميرا
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  // فصل الفيديو عن تدفق الكاميرا
  if (video) {
    video.pause();
    video.srcObject = null;
    video.onloadedmetadata = null;
  }

  // إعادة ضبط بيانات الفيديو
  lastVideoTime = -1;
  lastSeenTime = 0;
  currentFingerAngles = [];
  lastSampleTime = 0;

  // إلغاء النطق الجاري
  cancelSpeech();

  // إلغاء التدريب الجاري
  if (isTrainingMode) {
    cancelTraining();
  }

  // مسح طبقة الرسم
  if (ctx && canvas) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  if (placeholder) {
    placeholder.style.display = "flex";
  }

  if (stopCameraBtn) {
    stopCameraBtn.style.display = "none";
  }

  // إعادة ضبط حالة التعرف
  resetRecognitionState();

  lastSpokenGesture = null;
  lastSpokenTime = 0;

  if (!silent) {
    setStatus("⏹️ تم إيقاف الكاميرا");
    showMessage("تم إيقاف الكاميرا", "info");
  }
}


// إتاحة الإيقاف للاستدعاء الخارجي عند الحاجة
window.stopCamera = stopCamera;


/* ======================= 8) معالجة إطارات الفيديو =============== */

// تحليل إطار الفيديو
function processFrame() {
  if (!isProcessing) return;

  if (!video || !handLandmarker || video.readyState < 2) {
    scheduleNextFrame();
    return;
  }

  try {
    // تحليل الإطار الجديد فقط
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;

      const results = handLandmarker.detectForVideo(
        video,
        performance.now()
      );

      // مسح الرسم السابق
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      // التحقق من اكتشاف اليد
      if (results.landmarks && results.landmarks.length > 0) {
        const screenLandmarks = results.landmarks[0];

        // رسم اليد بإحداثيات الشاشة
        if (ctx && drawingUtils) {
          drawingUtils.drawConnectors(
            screenLandmarks,
            HandLandmarker.HAND_CONNECTIONS,
            {
              color: "#00e5ff",
              lineWidth: 3
            }
          );

          drawingUtils.drawLandmarks(
            screenLandmarks,
            {
              color: "#7c4dff",
              lineWidth: 1,
              radius: 3
            }
          );
        }

        // استخدام الإحداثيات ثلاثية الأبعاد فقط
        const worldLandmarks =
          results.worldLandmarks &&
          results.worldLandmarks.length > 0
            ? results.worldLandmarks[0]
            : null;

        if (!worldLandmarks) {
          if (!hasWarnedAboutWorldLandmarks) {
            console.warn(
              "MARO: worldLandmarks غير متوفرة. تم تجاهل الإطار."
            );

            setStatus(
              "⚠️ لم تتوفر بيانات تتبع اليد ثلاثية الأبعاد. تحقق من توافق النموذج والمتصفح.",
              true
            );

            hasWarnedAboutWorldLandmarks = true;
          }

          handleMissingHand();

        } else {
          currentFingerAngles = calculateFingerAngles(worldLandmarks);

          if (currentFingerAngles.length === FINGER_COUNT) {
            lastSeenTime = Date.now();

            if (isTrainingMode) {
              collectTrainingSample();

            } else if (trainedGestures.length > 0) {
              recognizeGesture();
            }

          } else {
            handleMissingHand();
          }
        }

      } else {
        handleMissingHand();
      }
    }

  } catch (error) {
    const now = Date.now();

    // تقليل تكرار رسائل أخطاء التحليل
    if (now - lastDetectionErrorTime > 3000) {
      console.error("MARO Frame Processing Error:", error);

      lastDetectionErrorTime = now;

      setStatus("⚠️ حدث خطأ أثناء تحليل صورة اليد", true);
    }
  }

  scheduleNextFrame();
}


// جدولة الإطار التالي
function scheduleNextFrame() {
  if (isProcessing) {
    frameRequestId = requestAnimationFrame(processFrame);
  }
}


/* ======================= 9) حساب زوايا الأصابع ================== */

// حساب زاوية كل إصبع من بيانات World Landmarks
function calculateFingerAngles(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) {
    return [];
  }

  // نقاط المفاصل المستخدمة لكل إصبع
  const fingers = [
    [1, 2, 3, 4],       // الإبهام
    [5, 6, 7, 8],       // السبابة
    [9, 10, 11, 12],    // الوسطى
    [13, 14, 15, 16],   // البنصر
    [17, 18, 19, 20]    // الخنصر
  ];

  const angles = [];

  for (const finger of fingers) {
    const p1 = landmarks[finger[1]];
    const p2 = landmarks[finger[2]];
    const p3 = landmarks[finger[3]];

    if (!p1 || !p2 || !p3) {
      return [];
    }

    const points = [p1, p2, p3];

    // التحقق من سلامة الإحداثيات
    for (const point of points) {
      if (
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        !Number.isFinite(point.z)
      ) {
        return [];
      }
    }

    // تكوين متجهي المفصل
    const v1 = {
      x: p2.x - p1.x,
      y: p2.y - p1.y,
      z: p2.z - p1.z
    };

    const v2 = {
      x: p3.x - p2.x,
      y: p3.y - p2.y,
      z: p3.z - p2.z
    };

    // حساب الضرب القياسي
    const dot =
      v1.x * v2.x +
      v1.y * v2.y +
      v1.z * v2.z;

    // حساب أطوال المتجهات
    const mag1 = Math.hypot(v1.x, v1.y, v1.z);
    const mag2 = Math.hypot(v2.x, v2.y, v2.z);

    const denominator = mag1 * mag2;

    if (denominator < 1e-8) {
      return [];
    }

    // حساب جيب تمام الزاوية
    const cosine = Math.max(
      -1,
      Math.min(1, dot / denominator)
    );

    const directionAngle =
      Math.acos(cosine) * (180 / Math.PI);

    if (!Number.isFinite(directionAngle)) {
      return [];
    }

    angles.push(
      Math.max(
        0,
        Math.min(MAX_ANGLE_VALUE, directionAngle)
      )
    );
  }

  return angles;
}


/* ======================= 10) اكتشاف اختفاء اليد ================= */

// التعامل مع اختفاء اليد من مجال الكاميرا
function handleMissingHand() {
  currentFingerAngles = [];

  resetRecognitionCandidate();

  const awayTime = lastSeenTime
    ? Date.now() - lastSeenTime
    : Infinity;

  // إعادة ضبط شاشة التعرف بعد اختفاء اليد
  if (awayTime > HAND_LOST_RESET_MS) {
    resetRecognitionState();
  }

  // السماح بإعادة نطق الإشارة بعد إبعاد اليد
  if (awayTime > HAND_LOST_SPEECH_RESET_MS) {
    lastSpokenGesture = null;
  }
}


/* ======================= 11) تدريب الإشارات ===================== */

// بدء أو إلغاء التدريب
function toggleTraining() {
  if (isTrainingMode) {
    cancelTraining();
    return;
  }

  if (!gestureNameInput) {
    showMessage("حقل اسم الإشارة غير موجود في الصفحة", "error");
    return;
  }

  const name = normalizeGestureName(gestureNameInput.value);

  if (!name) {
    showMessage("الرجاء إدخال اسم الإشارة", "warn");
    return;
  }

  if (!cameraStream || !isProcessing) {
    showMessage("شغل الكاميرا أولا قبل بدء التدريب", "warn");
    return;
  }

  if (currentFingerAngles.length !== FINGER_COUNT) {
    showMessage("لم يتم اكتشاف يد واضحة أمام الكاميرا", "warn");
    return;
  }

  // منع تكرار أسماء الإشارات
  const duplicateName = trainedGestures.some(
    (gesture) =>
      gesture.name.toLocaleLowerCase() === name.toLocaleLowerCase() &&
      gesture.id !== editingGestureId
  );

  if (duplicateName) {
    showMessage("يوجد بالفعل إشارة مسجلة بهذا الاسم", "warn");
    return;
  }

  isTrainingMode = true;
  trainingSamples = [];
  trainingName = name;
  lastSampleTime = 0;
  unstableTrainingWindows = 0;

  setTrainingUI(true, Boolean(editingGestureId));

  resetRecognitionState();

  setStatus(`📸 ثبت يدك... جاري تسجيل الإشارة "${name}"`);
}


// جمع عينات التدريب
function collectTrainingSample() {
  if (!isTrainingMode) return;
  if (!isValidAngleArray(currentFingerAngles)) return;

  const now = performance.now();

  // الالتزام بالفاصل الزمني بين العينات
  if (now - lastSampleTime < SAMPLE_INTERVAL_MS) {
    return;
  }

  lastSampleTime = now;

  trainingSamples.push([...currentFingerAngles]);

  // فحص الاستقرار على دفعات من العينات
  if (
    trainingSamples.length >= LIVE_STABILITY_CHECK_EVERY &&
    trainingSamples.length % LIVE_STABILITY_CHECK_EVERY === 0
  ) {
    const recentSamples = trainingSamples.slice(
      -LIVE_STABILITY_CHECK_EVERY
    );

    const stats = calculateTrainingStatistics(recentSamples);

    if (
      stats &&
      stats.maxDeviation >
        MAX_TRAINING_STDDEV * LIVE_STABILITY_FACTOR
    ) {
      unstableTrainingWindows++;

    } else {
      unstableTrainingWindows = 0;
    }

    // إلغاء التدريب بعد تكرار عدم الاستقرار
    if (unstableTrainingWindows >= MAX_UNSTABLE_WINDOWS) {
      cancelTraining();

      showMessage(
        "يدك تتحرك كثيرا. ثبت وضعية الإشارة وحاول مجددا.",
        "warn"
      );

      setStatus(
        "⚠️ تم إلغاء التدريب: وضعية اليد غير مستقرة",
        true
      );

      return;
    }
  }

  setStatus(
    `📸 جاري التدريب... ${trainingSamples.length} / ${REQUIRED_SAMPLES}`
  );

  // إنهاء التدريب بعد اكتمال العينات
  if (trainingSamples.length >= REQUIRED_SAMPLES) {
    finishTraining();
  }
}


// حساب المتوسط والانحراف المعياري لعينات التدريب
function calculateTrainingStatistics(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return null;
  }

  const averages = [];
  const deviations = [];

  for (let finger = 0; finger < FINGER_COUNT; finger++) {
    const values = samples.map((sample) => sample[finger]);

    if (!values.every(Number.isFinite)) {
      return null;
    }

    const mean =
      values.reduce((sum, value) => sum + value, 0) /
      values.length;

    const variance =
      values.reduce(
        (sum, value) => sum + Math.pow(value - mean, 2),
        0
      ) / values.length;

    averages.push(mean);
    deviations.push(Math.sqrt(variance));
  }

  return {
    averages,
    deviations,
    maxDeviation: Math.max(...deviations)
  };
}


/* ======================= 12) منع تكرار الإشارات ================= */

// البحث عن إشارة مشابهة قبل الحفظ
function findDuplicateGesture(newAngles) {
  let closestDuplicate = null;

  for (const gesture of trainedGestures) {
    if (
      editingGestureId &&
      gesture.id === editingGestureId
    ) {
      continue;
    }

    let sumDiff = 0;

    for (let i = 0; i < FINGER_COUNT; i++) {
      sumDiff += Math.abs(
        newAngles[i] - gesture.angles[i]
      );
    }

    const avgDiff = sumDiff / FINGER_COUNT;

    if (
      avgDiff < DUPLICATE_GESTURE_THRESHOLD &&
      (
        !closestDuplicate ||
        avgDiff < closestDuplicate.avgDiff
      )
    ) {
      closestDuplicate = {
        gesture,
        avgDiff
      };
    }
  }

  return closestDuplicate;
}


/* ======================= 13) إنهاء عملية التدريب ================ */

// اعتماد الإشارة بعد اجتياز جميع الفحوص
function finishTraining() {
  if (trainingSamples.length < MIN_TRAINING_SAMPLES) {
    setStatus("⚠️ لم يتم تسجيل عدد كاف من العينات", true);
    cancelTraining();
    return;
  }

  const stats = calculateTrainingStatistics(trainingSamples);

  if (!stats || !isValidAngleArray(stats.averages)) {
    setStatus("⚠️ تعذر حساب بيانات التدريب", true);
    cancelTraining();
    return;
  }

  // التحقق النهائي من استقرار الإشارة
  if (stats.maxDeviation > MAX_TRAINING_STDDEV) {
    setStatus(
      "⚠️ الإشارة غير مستقرة. ثبت يدك وأعد التدريب.",
      true
    );

    showMessage(
      "حافظ على وضعية اليد ثابتة أثناء التدريب",
      "warn"
    );

    cancelTraining();
    return;
  }

  // منع حفظ إشارة قريبة من إشارة موجودة
  const duplicate = findDuplicateGesture(stats.averages);

  if (duplicate) {
    setStatus(
      `⚠️ الإشارة قريبة جدا من "${duplicate.gesture.name}"`,
      true
    );

    showMessage(
      `الإشارة قريبة من الإشارة المسجلة "${duplicate.gesture.name}"`,
      "warn"
    );

    cancelTraining();
    return;
  }

  // الاحتفاظ بنسخة احتياطية قبل التعديل
  const oldGestures = cloneGestures(trainedGestures);
  const wasEditing = Boolean(editingGestureId);

  if (wasEditing) {
    const target = trainedGestures.find(
      (gesture) => gesture.id === editingGestureId
    );

    if (!target) {
      setStatus(
        "⚠️ تعذر العثور على الإشارة المطلوب تعديلها",
        true
      );

      cancelTraining();
      return;
    }

    target.name = trainingName;
    target.angles = [...stats.averages];

  } else {
    trainedGestures.push({
      id: makeGestureId(),
      name: trainingName,
      angles: [...stats.averages]
    });
  }

  // التراجع عن التغيير عند فشل التخزين
  if (!persistGestures()) {
    trainedGestures = oldGestures;

    updateTrainedList();

    setStatus(
      "⚠️ فشل حفظ الإشارة. لم يتم اعتماد التغيير.",
      true
    );

    cancelTraining();
    return;
  }

  updateTrainedList();

  // إنهاء حالة التدريب
  isTrainingMode = false;
  trainingSamples = [];
  trainingName = "";
  editingGestureId = null;
  lastSampleTime = 0;
  unstableTrainingWindows = 0;

  setTrainingUI(false);

  if (gestureNameInput) {
    gestureNameInput.value = "";
  }

  resetRecognitionState();

  lastSpokenGesture = null;
  lastSpokenTime = 0;

  setStatus("✅ تم حفظ الإشارة وتدريبها بنجاح");

  speak(
    wasEditing
      ? "تم تعديل الإشارة بنجاح"
      : "تم تدريب الإشارة بنجاح"
  );

  showMessage(
    wasEditing
      ? "تم تعديل الإشارة بنجاح"
      : "تم تدريب الإشارة بنجاح",
    "success"
  );
}


// إلغاء التدريب وإعادة ضبط حالته
function cancelTraining() {
  isTrainingMode = false;

  trainingSamples = [];
  trainingName = "";
  editingGestureId = null;

  lastSampleTime = 0;
  unstableTrainingWindows = 0;

  setTrainingUI(false);

  resetRecognitionState();

  setStatus("⚡ تم إلغاء التدريب. جاهز للتعرف...");
}


/* ======================= 14) التعرف على الإشارات ================ */

// مقارنة الإشارة الحالية بالإشارات المسجلة
function recognizeGesture() {
  if (
    !isValidAngleArray(currentFingerAngles) ||
    trainedGestures.length === 0 ||
    isTrainingMode
  ) {
    return;
  }

  const candidates = [];

  // حساب الفروق بين الإشارة الحالية والإشارات المدربة
  for (const gesture of trainedGestures) {
    let sumDiff = 0;
    let maxDiff = 0;

    for (let i = 0; i < FINGER_COUNT; i++) {
      const diff = Math.abs(
        currentFingerAngles[i] - gesture.angles[i]
      );

      sumDiff += diff;
      maxDiff = Math.max(maxDiff, diff);
    }

    candidates.push({
      gesture,
      avgDiff: sumDiff / FINGER_COUNT,
      maxDiff
    });
  }

  // ترتيب النتائج من الأقرب إلى الأبعد
  candidates.sort((a, b) => {
    if (Math.abs(a.avgDiff - b.avgDiff) > 0.0001) {
      return a.avgDiff - b.avgDiff;
    }

    return a.maxDiff - b.maxDiff;
  });

  const best = candidates[0];
  const second = candidates[1];

  if (!best) return;

  // حساب نسبة التشابه الهندسي
  const similarity = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        100 - (best.avgDiff / MAX_ANGLE_VALUE) * 100
      )
    )
  );

  // التحقق من حدود التطابق
  const validMatch =
    best.avgDiff <= MATCH_THRESHOLD &&
    best.maxDiff <= PER_FINGER_THRESHOLD;

  // التأكد من أن أفضل نتيجة ليست قريبة من نتيجة أخرى
  const clearWinner =
    !second ||
    second.avgDiff - best.avgDiff >= MIN_MATCH_MARGIN;

  if (!validMatch || !clearWinner) {
    resetRecognitionCandidate();

    if (oledText) {
      oledText.textContent = "UNKNOWN";
      oledText.style.color = "var(--cv-danger)";
    }

    if (oledSub) {
      oledSub.textContent = !validMatch
        ? "No matching gesture"
        : "Ambiguous gesture";
    }

    return;
  }

  const now = performance.now();

  // بدء أو استمرار قياس ثبات الإشارة
  if (currentRecognizedGesture !== best.gesture.id) {
    currentRecognizedGesture = best.gesture.id;
    recognitionCandidateSince = now;
  }

  const stableDuration =
    now - recognitionCandidateSince;

  // انتظار اكتمال مدة الثبات
  if (stableDuration < REQUIRED_STABLE_DURATION_MS) {
    if (oledText) {
      oledText.textContent = "DETECTING...";
    }

    if (oledSub) {
      oledSub.textContent =
        `${Math.round(stableDuration)} ms`;
    }

    return;
  }

  // عرض الإشارة المعروفة
  if (oledText) {
    oledText.textContent = best.gesture.name;
    oledText.style.color = "var(--cv-primary)";
  }

  if (oledSub) {
    oledSub.textContent = `Similarity: ${similarity}%`;
  }

  const currentId = best.gesture.id;

  const isNewGesture =
    currentId !== lastSpokenGesture;

  const cooldownPassed =
    Date.now() - lastSpokenTime >= SPEAK_COOLDOWN_MS;

  // نطق الإشارة عند تحقق الشروط
  if (isNewGesture && cooldownPassed) {
    speak(best.gesture.name);

    lastSpokenGesture = currentId;
    lastSpokenTime = Date.now();
  }
}


/* ======================= 15) عرض قائمة الإشارات المدربة ========= */

// تحديث قائمة الإشارات
function updateTrainedList() {
  if (!trainedList) return;

  trainedList.replaceChildren();

  if (trainedGestures.length === 0) {
    trainedList.textContent = "لا توجد إشارات مدربة بعد.";
    return;
  }

  trainedGestures.forEach((gesture, index) => {
    const row = document.createElement("div");
    row.className = "cv-trained-row";

    const info = document.createElement("div");
    info.className = "cv-trained-info";

    const name = document.createElement("strong");
    name.textContent = `${index + 1}. ${gesture.name}`;

    const angles = document.createElement("small");
    angles.className = "ang";

    angles.textContent = gesture.angles
      .map((angle) => Number(angle).toFixed(1))
      .join(" | ");

    info.append(name, angles);

    const actions = document.createElement("div");
    actions.className = "cv-gesture-actions";

    // زر تعديل الإشارة
    const edit = document.createElement("button");

    edit.type = "button";
    edit.className = "cv-gesture-edit";
    edit.textContent = "تعديل";
    edit.dataset.action = "edit";
    edit.dataset.id = gesture.id;

    // زر حذف الإشارة
    const remove = document.createElement("button");

    remove.type = "button";
    remove.className = "cv-gesture-delete";
    remove.textContent = "حذف";
    remove.dataset.action = "delete";
    remove.dataset.id = gesture.id;

    actions.append(edit, remove);

    row.append(info, actions);

    trainedList.append(row);
  });
}


/* ======================= 16) تعديل الإشارات ===================== */

// تعديل اسم الإشارة وإعادة تدريبها
function editGesture(id) {
  if (isTrainingMode) {
    showMessage("ألغ التدريب الحالي أولا", "warn");
    return;
  }

  if (!cameraStream || !isProcessing) {
    showMessage(
      "شغل الكاميرا أولا قبل تعديل الإشارة",
      "warn"
    );

    return;
  }

  const gesture = trainedGestures.find(
    (item) => item.id === id
  );

  if (!gesture) return;

  const enteredName = window.prompt(
    "اكتب الاسم الجديد ثم أعد تسجيل الإشارة",
    gesture.name
  );

  if (enteredName === null) return;

  const cleanName = normalizeGestureName(enteredName);

  if (!cleanName) {
    showMessage(
      "اسم الإشارة لا يمكن أن يكون فارغا",
      "warn"
    );

    return;
  }

  // التأكد من عدم تكرار الاسم
  const nameExists = trainedGestures.some(
    (item) =>
      item.id !== id &&
      item.name.toLocaleLowerCase() ===
        cleanName.toLocaleLowerCase()
  );

  if (nameExists) {
    showMessage(
      "يوجد بالفعل إشارة أخرى بهذا الاسم",
      "warn"
    );

    return;
  }

  editingGestureId = id;
  trainingName = cleanName;

  trainingSamples = [];
  lastSampleTime = 0;
  unstableTrainingWindows = 0;

  isTrainingMode = true;

  setTrainingUI(true, true);

  resetRecognitionState();

  setStatus(
    `📸 أعد تشكيل "${cleanName}" وثبت يدك لإعادة التدريب`
  );
}


/* ======================= 17) حذف الإشارات ======================= */

// حذف إشارة محددة
function deleteGesture(id) {
  const gesture = trainedGestures.find(
    (item) => item.id === id
  );

  if (!gesture) return;

  if (
    !window.confirm(
      `هل تريد حذف إشارة "${gesture.name}"؟`
    )
  ) {
    return;
  }

  const oldGestures = cloneGestures(trainedGestures);

  trainedGestures = trainedGestures.filter(
    (item) => item.id !== id
  );

  // استعادة البيانات عند فشل الحفظ
  if (!persistGestures()) {
    trainedGestures = oldGestures;
    updateTrainedList();
    return;
  }

  if (editingGestureId === id) {
    cancelTraining();
  }

  updateTrainedList();

  if (currentRecognizedGesture === id) {
    resetRecognitionState();
  }

  if (lastSpokenGesture === id) {
    lastSpokenGesture = null;
  }

  setStatus("تم حذف الإشارة");

  showMessage(
    `تم حذف "${gesture.name}"`,
    "info"
  );
}


/* ======================= 18) معالجة أحداث القائمة =============== */

// استخدام تفويض الأحداث لأزرار القائمة
if (trainedList) {
  trainedList.addEventListener("click", (event) => {
    const button = event.target.closest(
      "button[data-action]"
    );

    if (!button || !trainedList.contains(button)) {
      return;
    }

    const id = button.dataset.id;

    if (button.dataset.action === "edit") {
      editGesture(id);

    } else if (button.dataset.action === "delete") {
      deleteGesture(id);
    }
  });
}


/* ======================= 19) مسح جميع الإشارات ================== */

// حذف جميع الإشارات المحفوظة
function clearAll() {
  if (
    trainedGestures.length > 0 &&
    !window.confirm(
      "هل تريد مسح جميع الإشارات المدربة من هذا الجهاز؟"
    )
  ) {
    return;
  }

  const oldGestures = cloneGestures(trainedGestures);

  trainedGestures = [];

  // التراجع عند فشل الحفظ
  if (!persistGestures()) {
    trainedGestures = oldGestures;
    updateTrainedList();
    return;
  }

  if (isTrainingMode) {
    cancelTraining();
  }

  updateTrainedList();

  resetRecognitionState();

  lastSpokenGesture = null;
  lastSpokenTime = 0;

  setStatus("⚡ تم مسح جميع الإشارات");

  showMessage(
    "تم مسح جميع الإشارات",
    "info"
  );
}


/* ======================= 20) النطق باللغة العربية =============== */

// إزالة مستمع انتظار الأصوات عند الحاجة
function removePendingVoiceWait() {
  if (
    pendingVoicesChangedHandler &&
    "speechSynthesis" in window
  ) {
    window.speechSynthesis.removeEventListener(
      "voiceschanged",
      pendingVoicesChangedHandler
    );

    pendingVoicesChangedHandler = null;
  }

  if (speechFallbackTimer !== null) {
    clearTimeout(speechFallbackTimer);
    speechFallbackTimer = null;
  }
}


// إلغاء النطق الحالي والطلبات المنتظرة
function cancelSpeech() {
  speechRequestToken++;

  removePendingVoiceWait();

  if (!("speechSynthesis" in window)) {
    return;
  }

  try {
    window.speechSynthesis.cancel();

  } catch (error) {
    console.warn("MARO Speech Cancel Error:", error);
  }
}


// نطق النص باللغة العربية
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  if (typeof SpeechSynthesisUtterance === "undefined") return;
  if (isPageUnloading) return;

  cancelSpeech();

  const requestToken = speechRequestToken;

  const gender = voiceGenderSelect
    ? voiceGenderSelect.value
    : "female";

  // تنفيذ النطق بعد تجهيز الأصوات
  const speakNow = () => {
    if (requestToken !== speechRequestToken) return;
    if (isPageUnloading) return;

    removePendingVoiceWait();

    const utterance = new SpeechSynthesisUtterance(
      String(text)
    );

    utterance.lang = "ar-EG";
    utterance.rate = 0.95;
    utterance.pitch = gender === "female" ? 1.15 : 0.9;

    const voices = window.speechSynthesis.getVoices();

    const arabicVoices = voices.filter((voice) =>
      voice.lang.toLowerCase().startsWith("ar")
    );

    const preferredNames =
      gender === "female"
        ? [
            "female",
            "hoda",
            "salma",
            "zeina",
            "laila",
            "mariam"
          ]
        : [
            "male",
            "maged",
            "naayf",
            "tarik",
            "hamza"
          ];

    // البحث عن الصوت المناسب
    const preferredVoice = arabicVoices.find((voice) => {
      const name = voice.name.toLowerCase();

      return preferredNames.some(
        (preferred) => name.includes(preferred)
      );
    });

    if (preferredVoice) {
      utterance.voice = preferredVoice;

    } else if (arabicVoices.length > 0) {
      utterance.voice = arabicVoices[0];
    }

    // التحقق مرة أخرى قبل تشغيل النطق
    if (requestToken !== speechRequestToken) return;

    window.speechSynthesis.speak(utterance);
  };

  // انتظار تحميل قائمة الأصوات عند عدم توفرها
  if (window.speechSynthesis.getVoices().length === 0) {
    pendingVoicesChangedHandler = () => {
      speakNow();
    };

    window.speechSynthesis.addEventListener(
      "voiceschanged",
      pendingVoicesChangedHandler
    );

    // محاولة احتياطية إذا لم يطلق المتصفح الحدث
    speechFallbackTimer = setTimeout(() => {
      speakNow();
    }, 1200);

  } else {
    speakNow();
  }
}


/* ======================= 21) أحداث واجهة المستخدم =============== */

// زر تشغيل الكاميرا
if (startCameraBtn) {
  startCameraBtn.addEventListener(
    "click",
    startCamera
  );
}

// زر إيقاف الكاميرا
if (stopCameraBtn) {
  stopCameraBtn.addEventListener(
    "click",
    () => stopCamera()
  );
}

// زر بدء أو إلغاء التدريب
if (trainBtn) {
  trainBtn.addEventListener(
    "click",
    toggleTraining
  );
}

// زر مسح جميع الإشارات
if (clearAllBtn) {
  clearAllBtn.addEventListener(
    "click",
    clearAll
  );
}


/* ======================= 22) تنظيف الموارد عند مغادرة الصفحة ==== */

// إيقاف جميع العمليات وتحرير الموارد
function cleanupPage() {
  isPageUnloading = true;

  stopCamera({ silent: true });

  if (handLandmarker) {
    try {
      handLandmarker.close();

    } catch (error) {
      console.warn(
        "MARO HandLandmarker Cleanup Error:",
        error
      );
    }

    handLandmarker = null;
  }

  drawingUtils = null;
}


// تنظيف الموارد عند مغادرة الصفحة
window.addEventListener(
  "pagehide",
  cleanupPage
);


// إعادة تهيئة النظام عند العودة من BFCache
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    isPageUnloading = false;
    initMediaPipe();
  }
});


/* ======================= 23) تهيئة النظام عند بدء التشغيل ======= */

// عرض الإشارات المحفوظة
updateTrainedList();

// فحص بيانات الإصدارات السابقة
checkLegacyGestures();

// تحميل نموذج الذكاء الاصطناعي
initMediaPipe();
