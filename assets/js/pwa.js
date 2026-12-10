
"use strict";

/* =========================================================
   MARO SMART SIGN GLOVE
   PWA — CONNECTION + VERSION-BASED AUTO UPDATE

   المسؤوليات:
   - متابعة حالة الاتصال
   - تسجيل Service Worker
   - فحص التحديث عند فتح الصفحة
   - مقارنة CACHE_VERSION الفعلي
   - إظهار الإشعار عند اختلاف الإصدار فقط
   - الفحص عند عودة الإنترنت
   - الفحص عند الرجوع إلى التبويب
   - الفحص الدوري كل ساعة
   - تفعيل الإصدار الجديد بعد التحقق
   - إعادة التحميل بعد تغير الإصدار فقط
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

  let currentVersion = null;
  let pendingVersion = null;

  let updateNotificationShown = false;
  let updateDetected = false;

  let updateIntervalId = null;

  let controllerChangeInProgress = false;

  const UPDATE_INTERVAL = 60 * 60 * 1000;
  const RELOAD_DELAY = 2500;
  const VERSION_TIMEOUT = 5000;

  /* منع تكرار مراقبة العامل نفسه */
  const watchedWorkers = new WeakSet();

  /* منع تكرار فحص العامل نفسه */
  const inspectedWorkers = new WeakMap();

  /* منع إرسال SKIP_WAITING أكثر من مرة للعامل نفسه */
  const activatedWorkers = new WeakSet();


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
    if (document.getElementById("swUpdateBanner")) {
      return;
    }

    const banner = document.createElement("div");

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
    if (
      updateNotificationShown ||
      !updateDetected ||
      !pendingVersion
    ) {
      return;
    }

    updateNotificationShown = true;

    console.log(
      "[MARO PWA] New CACHE_VERSION detected:",
      pendingVersion
    );

    if (typeof window.showToast === "function") {

      window.showToast(
        "🔄 جاري تحديث الصفحة إلى الإصدار الجديد",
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


  /* =================== 6) GET WORKER VERSION ============== */

  /*
    قراءة CACHE_VERSION مباشرة من Service Worker
    باستخدام MessageChannel
  */

  function getWorkerVersion(worker) {

    return new Promise(resolve => {

      if (!worker) {
        resolve(null);
        return;
      }

      if (typeof MessageChannel === "undefined") {
        resolve(null);
        return;
      }

      const channel = new MessageChannel();

      let completed = false;
      let timeout = null;

      function finish(version) {

        if (completed) return;

        completed = true;

        if (timeout !== null) {
          clearTimeout(timeout);
        }

        channel.port1.close();
        channel.port2.close();

        resolve(
          typeof version === "string" && version.length
            ? version
            : null
        );
      }

      timeout = window.setTimeout(() => {

        console.warn(
          "[MARO PWA] Version request timed out"
        );

        finish(null);

      }, VERSION_TIMEOUT);


      channel.port1.onmessage = event => {

        const data = event.data;

        if (
          data &&
          data.type === "MARO_SW_VERSION"
        ) {

          finish(data.version);

        } else {

          finish(null);

        }

      };

      channel.port1.onmessageerror = () => {
        finish(null);
      };


      try {

        worker.postMessage(
          { type: "GET_VERSION" },
          [channel.port2]
        );

      } catch (error) {

        console.warn(
          "[MARO PWA] Cannot read worker version:",
          error
        );

        finish(null);

      }

    });

  }


  /* =================== 7) ACTIVE VERSION ================== */

  async function initializeCurrentVersion() {

    const activeWorker =
      navigator.serviceWorker.controller ||
      swRegistration?.active;

    if (!activeWorker) {
      return null;
    }

    const version = await getWorkerVersion(activeWorker);

    if (version) {

      currentVersion = version;

      console.log(
        "[MARO PWA] Current active version:",
        currentVersion
      );

    }

    return currentVersion;
  }


  /* =================== 8) VERSION COMPARISON ============== */

  async function inspectWorkerVersion(worker) {

    if (!worker) return false;

    /*
      منع تنفيذ فحص متكرر للعامل نفسه
    */

    if (inspectedWorkers.has(worker)) {
      return inspectedWorkers.get(worker);
    }

    const inspection = (async () => {

      const newVersion = await getWorkerVersion(worker);

      if (!newVersion) {

        console.warn(
          "[MARO PWA] Could not verify worker version"
        );

        return false;
      }


      console.log(
        "[MARO PWA] Active version:",
        currentVersion
      );

      console.log(
        "[MARO PWA] Candidate version:",
        newVersion
      );


      /* لا توجد نسخة نشطة للمقارنة */

      if (!currentVersion) {

        console.log(
          "[MARO PWA] No active version available"
        );

        return false;

      }


      /* نفس الإصدار */

      if (newVersion === currentVersion) {

        console.log(
          "[MARO PWA] Same CACHE_VERSION — no update required"
        );

        return false;

      }


      /* إصدار مختلف فعليا */

      pendingVersion = newVersion;
      updateDetected = true;

      console.log(
        "[MARO PWA] VERSION CHANGED:",
        currentVersion,
        "=>",
        newVersion
      );

      notifyUpdate();

      return true;

    })();

    inspectedWorkers.set(worker, inspection);

    return inspection;
  }


  /* =================== 9) ACTIVATE WAITING WORKER ========= */

  function activateWaitingWorker(worker) {

    if (!swRegistration) return;

    if (!navigator.serviceWorker.controller) {
      return;
    }

    const targetWorker =
      worker || swRegistration.waiting;

    if (!targetWorker) return;

    if (targetWorker.state !== "installed") {
      return;
    }

    /*
      التأكد أن العامل هو العامل المنتظر فعليا
    */

    if (
      swRegistration.waiting &&
      targetWorker !== swRegistration.waiting
    ) {
      return;
    }

    if (
      !updateDetected ||
      !pendingVersion
    ) {

      console.log(
        "[MARO PWA] Activation skipped — version not verified"
      );

      return;
    }

    if (activatedWorkers.has(targetWorker)) {
      return;
    }

    activatedWorkers.add(targetWorker);

    console.log(
      "[MARO PWA] Activating version:",
      pendingVersion
    );

    targetWorker.postMessage({
      type: "SKIP_WAITING"
    });

  }


  /* =================== 10) INSTALLED WORKER =============== */

  async function handleInstalledWorker(worker) {

    if (!worker || !swRegistration) return;

    /*
      أول تثبيت ليس تحديثا
    */

    if (!navigator.serviceWorker.controller) {

      console.log(
        "[MARO PWA] First installation — notification skipped"
      );

      return;

    }

    /*
      ضمان وجود إصدار نشط للمقارنة
    */

    if (!currentVersion) {
      await initializeCurrentVersion();
    }

    if (!currentVersion) {

      console.warn(
        "[MARO PWA] Cannot compare without active version"
      );

      return;

    }

    /*
      مقارنة إصدار العامل الجديد
    */

    const isNewVersion = await inspectWorkerVersion(worker);

    if (isNewVersion) {
      activateWaitingWorker(worker);
    }

  }


  /* =================== 11) WATCH INSTALLING WORKER ========= */

  function watchWorker(worker) {

    if (!worker || watchedWorkers.has(worker)) {
      return;
    }

    watchedWorkers.add(worker);

    console.log(
      "[MARO PWA] Watching worker:",
      worker.state
    );

    worker.addEventListener("statechange", () => {

      console.log(
        "[MARO PWA] Worker state:",
        worker.state
      );

      if (worker.state === "installed") {

        handleInstalledWorker(worker);

      }

      if (worker.state === "redundant") {

        console.warn(
          "[MARO PWA] Worker became redundant"
        );

      }

    });

  }


  function watchInstallingWorker() {

    if (!swRegistration) return;

    /*
      مراقبة العامل الموجود بالفعل إن وجد
    */

    if (swRegistration.installing) {
      watchWorker(swRegistration.installing);
    }

    /*
      مراقبة أي عامل جديد
    */

    swRegistration.addEventListener(
      "updatefound",
      () => {

        const newWorker = swRegistration.installing;

        if (!newWorker) return;

        console.log(
          "[MARO PWA] New worker detected"
        );

        watchWorker(newWorker);

      }
    );

  }


  /* =================== 12) CHECK FOR UPDATES ============== */

  async function checkForUpdates() {

    if (!swRegistration) return;

    if (!navigator.onLine) {

      console.log(
        "[MARO PWA] Offline — update check skipped"
      );

      return;

    }

    if (updateCheckInProgress) return;

    updateCheckInProgress = true;

    try {

      console.log(
        "[MARO PWA] Checking for updates..."
      );

      /*
        طلب فحص نسخة Service Worker
      */

      await swRegistration.update();

      console.log(
        "[MARO PWA] Update check completed"
      );


      /*
        إعادة ربط المراقبة بالعامل الجاري تثبيته
      */

      if (swRegistration.installing) {
        watchWorker(swRegistration.installing);
      }


      /*
        فحص العامل المنتظر إن وجد
      */

      const waitingWorker = swRegistration.waiting;

      if (
        waitingWorker &&
        navigator.serviceWorker.controller
      ) {

        const isNewVersion = await inspectWorkerVersion(
          waitingWorker
        );

        if (isNewVersion) {
          activateWaitingWorker(waitingWorker);
        }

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


  /* =================== 13) CONTROLLER CHANGE ============== */

  async function handleControllerChange() {

    /*
      أول تحكم للـ Service Worker
      لا يحتاج إلى إعادة تحميل
    */

    if (!hadController) {

      hadController = true;

      console.log(
        "[MARO PWA] Initial service worker control acquired"
      );

      return;

    }

    if (refreshing || controllerChangeInProgress) {
      return;
    }

    controllerChangeInProgress = true;

    try {

      /*
        قراءة إصدار العامل الذي أصبح نشطا
      */

      const activeWorker =
        navigator.serviceWorker.controller;

      const newVersion = await getWorkerVersion(activeWorker);

      if (!newVersion) {

        console.warn(
          "[MARO PWA] Cannot verify active version after controller change"
        );

        return;

      }

      console.log(
        "[MARO PWA] New active version:",
        newVersion
      );


      /*
        لا توجد نسخة سابقة موثوقة للمقارنة
      */

      if (!currentVersion) {

        currentVersion = newVersion;

        console.log(
          "[MARO PWA] Active version initialized"
        );

        return;

      }


      /*
        الإصدار لم يتغير
      */

      if (newVersion === currentVersion) {

        console.log(
          "[MARO PWA] Same version — reload skipped"
        );

        return;

      }


      /*
        تم التأكد من تغير الإصدار النشط
      */

      pendingVersion = newVersion;
      updateDetected = true;

      notifyUpdate();

      currentVersion = newVersion;

      if (refreshing) return;

      refreshing = true;

      console.log(
        "[MARO PWA] Confirmed version update — reloading"
      );

      window.setTimeout(() => {
        window.location.reload();
      }, RELOAD_DELAY);

    } finally {

      controllerChangeInProgress = false;

    }

  }


  /* =================== 14) SERVICE WORKER MESSAGES ========= */

  function listenToWorkerMessages() {

    navigator.serviceWorker.addEventListener(
      "message",
      event => {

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

        if (
          event.data.type === "MARO_SIMULATOR_CACHE_RESULT"
        ) {

          console.log(
            "[MARO PWA] Simulator cache result:",
            event.data
          );

        }

      }
    );

  }


  /* =================== 15) REGISTER SERVICE WORKER ========= */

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
      */

      hadController = Boolean(
        navigator.serviceWorker.controller
      );


      /*
        تسجيل Service Worker
      */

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


      /*
        تسجيل مستمعي الأحداث
      */

      listenToWorkerMessages();

      watchInstallingWorker();

      navigator.serviceWorker.addEventListener(
        "controllerchange",
        handleControllerChange
      );


      /*
        قراءة إصدار العامل النشط
        ليكون أساس المقارنة
      */

      await initializeCurrentVersion();


      /*
        فحص العامل المنتظر إن وجد
      */

      if (
        swRegistration.waiting &&
        navigator.serviceWorker.controller
      ) {

        const waitingWorker = swRegistration.waiting;

        const isNewVersion = await inspectWorkerVersion(
          waitingWorker
        );

        if (isNewVersion) {
          activateWaitingWorker(waitingWorker);
        }

      }


      /*
        الفحص الفوري عند فتح الصفحة
      */

      checkForUpdates();


      /*
        الفحص عند عودة الإنترنت
      */

      window.addEventListener(
        "online",
        checkForUpdates
      );


      /*
        الفحص عند الرجوع إلى التبويب
      */

      document.addEventListener(
        "visibilitychange",
        () => {

          if (document.visibilityState === "visible") {
            checkForUpdates();
          }

        }
      );


      /*
        الفحص الدوري كل ساعة
      */

      if (updateIntervalId !== null) {
        clearInterval(updateIntervalId);
      }

      updateIntervalId = window.setInterval(
        checkForUpdates,
        UPDATE_INTERVAL
      );


      console.log(
        "[MARO PWA] Version-based automatic update monitoring started"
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


  /* =================== 16) PUBLIC API ====================== */

  window.MARO_PWA = {

    checkUpdate: checkForUpdates,

    getRegistration() {
      return swRegistration;
    },

    getVersion() {
      return currentVersion;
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


  /* =================== 17) START =========================== */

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
