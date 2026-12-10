
/* =========================================================
   MARO SMART SIGN GLOVE
   PWA — CONNECTION + AUTO UPDATE

   المسؤوليات:
   - متابعة حالة الاتصال
   - تسجيل Service Worker
   - فحص التحديث عند فتح الصفحة
   - إظهار إشعار عند اكتشاف تحديث جديد
   - الفحص عند عودة الإنترنت
   - الفحص عند الرجوع إلى التبويب
   - الفحص الدوري كل ساعة
   - تفعيل الإصدار الجديد تلقائيا
   - إعادة التحميل بعد التحديث فقط

   ملاحظة:
   إدارة زر تثبيت التطبيق تظل داخل app.js
   ========================================================= */

(() => {
  "use strict";

  /* ======================= 1) DOM ========================= */

  const status = document.getElementById("pwaStatus");
  const statusText = document.getElementById("pwaStatusText");

  /* ====================== 2) STATE ======================== */

  let swRegistration = null;
  let refreshing = false;
  let updateCheckInProgress = false;

  let hadController = false;
  let updateNotificationShown = false;
  let updateDetected = false;

  let updateIntervalId = null;

  const UPDATE_INTERVAL = 60 * 60 * 1000;
  const RELOAD_DELAY = 2500;

  /* ================= 3) CONNECTION STATUS ================ */

  function updateConnection() {
    if (!status || !statusText) return;

    const online = navigator.onLine;

    status.classList.toggle("is-online", online);
    status.classList.toggle("is-offline", !online);

    statusText.textContent = online
      ? "متصل بالإنترنت"
      : "تعمل دون إنترنت";

    status.setAttribute(
      "aria-label",
      online ? "متصل بالإنترنت" : "تعمل دون إنترنت"
    );

    status.title = online
      ? "متصل بالإنترنت"
      : "تعمل دون إنترنت";
  }

  window.addEventListener("online", updateConnection);
  window.addEventListener("offline", updateConnection);

  updateConnection();

  /* =================== 4) UPDATE NOTIFICATION ============ */

  function showUpdateBanner() {
    let banner = document.getElementById("swUpdateBanner");

    if (banner) return;

    banner = document.createElement("div");

    banner.id = "swUpdateBanner";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");

    banner.innerHTML = `
      <span style="font-size:20px">🔄</span>
      <div>
        <b>جاري تحديث MARO</b>
        <br>
        <small>يتم تجهيز الإصدار الجديد تلقائيا</small>
      </div>
    `;

    banner.style.cssText = `
      position: fixed;
      top: 90px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      width: max-content;
      max-width: calc(100% - 30px);
      background: linear-gradient(135deg, #1e3a8a, #2563eb);
      color: #fff;
      padding: 14px 24px;
      border-radius: 12px;
      font-family: 'Tajawal', sans-serif;
      font-size: 14px;
      line-height: 1.8;
      text-align: right;
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.35);
      z-index: 300000;
      direction: rtl;
    `;

    document.body.appendChild(banner);
  }

  function notifyUpdate() {
    if (updateNotificationShown) return;

    updateNotificationShown = true;

    console.log("[MARO PWA] Showing update notification");

    if (typeof window.showToast === "function") {
      window.showToast(
        "🔄 جاري تحديث الصفحة إلى إصدار الجديد",
        "info",
        4000
      );
    } else {
      showUpdateBanner();
    }
  }

  /* =================== 5) HIDE NOTIFICATION =============== */

  function hideUpdateNotification() {
    const banner = document.getElementById("swUpdateBanner");

    if (banner) {
      banner.remove();
    }
  }

  /* =================== 6) CHECK FOR UPDATES =============== */

  async function checkForUpdates() {
    if (!swRegistration) return;

    if (!navigator.onLine) {
      console.log("[MARO PWA] Offline — update check skipped");
      return;
    }

    if (updateCheckInProgress) return;

    updateCheckInProgress = true;

    try {
      console.log("[MARO PWA] Checking for updates...");

      await swRegistration.update();

      console.log("[MARO PWA] Update check completed");

      /*
        إذا كان هناك إصدار منتظر بالفعل
        نعرض الإشعار ونفعله
      */
      if (
        swRegistration.waiting &&
        navigator.serviceWorker.controller
      ) {
        updateDetected = true;
        notifyUpdate();
        activateWaitingWorker();
      }

    } catch (error) {
      console.warn(
        "[MARO PWA] Update check failed:",
        error
      );

    } finally {
      updateCheckInProgress = false;
    }
  }

  /* =================== 7) WAITING WORKER ================== */

  function activateWaitingWorker() {
    if (!swRegistration || !swRegistration.waiting) return;

    if (!navigator.serviceWorker.controller) return;

    console.log("[MARO PWA] Activating waiting worker");

    swRegistration.waiting.postMessage({
      type: "SKIP_WAITING"
    });
  }

  /* =================== 8) UPDATE FOUND ==================== */

  function watchInstallingWorker() {
    if (!swRegistration) return;

    swRegistration.addEventListener("updatefound", () => {
      const newWorker = swRegistration.installing;

      if (!newWorker) return;

      console.log("[MARO PWA] New worker found");

      updateDetected = true;

      /*
        إظهار الإشعار فور اكتشاف الإصدار الجديد
        وليس بعد اكتمال التثبيت
      */
      notifyUpdate();

      newWorker.addEventListener("statechange", () => {
        console.log(
          "[MARO PWA] Worker state:",
          newWorker.state
        );

        if (
          newWorker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          console.log(
            "[MARO PWA] New version installed successfully"
          );

          activateWaitingWorker();
        }

        if (newWorker.state === "redundant") {
          console.warn(
            "[MARO PWA] New worker installation failed"
          );

          updateDetected = false;
          updateNotificationShown = false;
          hideUpdateNotification();
        }
      });
    });
  }

  /* =================== 9) CONTROLLER CHANGE =============== */

  function handleControllerChange() {
    /*
      أول تحكم للـ Service Worker بعد التثبيت الأول
      لا يحتاج إلى إعادة تحميل الصفحة
    */
    if (!hadController) {
      hadController = true;

      console.log(
        "[MARO PWA] Initial service worker control acquired"
      );

      return;
    }

    /* منع إعادة التحميل أكثر من مرة */
    if (refreshing) return;

    refreshing = true;

    console.log(
      "[MARO PWA] New service worker is controlling the page"
    );

    /*
      في حالة وصول التحديث دون updatefound
      نضمن ظهور الإشعار
    */
    notifyUpdate();

    window.setTimeout(() => {
      window.location.reload();
    }, RELOAD_DELAY);
  }

  /* =================== 10) SERVICE WORKER MESSAGES ========= */

  function listenToWorkerMessages() {
    navigator.serviceWorker.addEventListener("message", event => {
      if (!event.data) return;

      if (event.data.type === "MARO_SW_ACTIVATED") {
        console.log(
          "[MARO PWA] Service Worker activated:",
          event.data.version
        );
      }

      if (event.data.type === "MARO_SW_VERSION") {
        console.log(
          "[MARO PWA] Current version:",
          event.data.version
        );
      }

      if (event.data.type === "MARO_SIMULATOR_CACHE_RESULT") {
        console.log(
          "[MARO PWA] Simulator cache result:",
          event.data
        );
      }
    });
  }

  /* =================== 11) REGISTER SERVICE WORKER ========= */

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      if (statusText) {
        statusText.textContent =
          "المتصفح لا يدعم التخزين دون اتصال";
      }

      return;
    }

    if (
      location.protocol !== "https:" &&
      location.hostname !== "localhost"
    ) {
      if (statusText) {
        statusText.textContent =
          "التشغيل دون اتصال يتطلب HTTPS";
      }

      return;
    }

    try {
      /*
        التقاط حالة التحكم قبل التسجيل
        لمنع إعادة التحميل عند أول تثبيت
      */
      hadController = Boolean(
        navigator.serviceWorker.controller
      );

      swRegistration = await navigator.serviceWorker.register(
        "./service-worker.js",
        {
          scope: "./",
          updateViaCache: "none"
        }
      );

      console.log(
        "[MARO PWA] Service Worker registered:",
        swRegistration.scope
      );

      /* الاستماع إلى الأحداث */
      watchInstallingWorker();
      listenToWorkerMessages();

      navigator.serviceWorker.addEventListener(
        "controllerchange",
        handleControllerChange
      );

      /* تفعيل أي نسخة منتظرة */
      if (
        swRegistration.waiting &&
        navigator.serviceWorker.controller
      ) {
        updateDetected = true;
        notifyUpdate();
        activateWaitingWorker();
      }

      /*
        الفحص الفوري عند فتح الصفحة
      */
      checkForUpdates();

      /* الفحص عند عودة الإنترنت */
      window.addEventListener("online", () => {
        updateConnection();
        checkForUpdates();
      });

      /* الفحص عند الرجوع إلى التبويب */
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          checkForUpdates();
        }
      });

      /* الفحص الدوري كل ساعة */
      if (updateIntervalId) {
        clearInterval(updateIntervalId);
      }

      updateIntervalId = window.setInterval(() => {
        checkForUpdates();
      }, UPDATE_INTERVAL);

      /* طلب إصدار Service Worker الحالي */
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: "GET_VERSION"
        });
      }

      console.log(
        "[MARO PWA] Automatic update monitoring started"
      );

    } catch (error) {
      console.error(
        "[MARO PWA] Service Worker registration failed:",
        error
      );

      if (statusText) {
        statusText.textContent =
          "تعذر تفعيل التخزين دون اتصال";
      }
    }
  }

  /* =================== 12) PUBLIC API ====================== */

  window.MARO_PWA = {
    checkUpdate: checkForUpdates,

    getRegistration() {
      return swRegistration;
    },

    getVersion() {
      if (!navigator.serviceWorker.controller) return null;

      navigator.serviceWorker.controller.postMessage({
        type: "GET_VERSION"
      });
    },

    cacheSimulator() {
      if (!navigator.serviceWorker.controller) {
        console.warn(
          "[MARO PWA] No active Service Worker"
        );

        return false;
      }

      navigator.serviceWorker.controller.postMessage({
        type: "CACHE_SIMULATOR"
      });

      return true;
    }
  };

  /* =================== 13) START =========================== */

  if (document.readyState === "complete") {
    registerServiceWorker();
  } else {
    window.addEventListener(
      "load",
      registerServiceWorker,
      { once: true }
    );
  }

})();
