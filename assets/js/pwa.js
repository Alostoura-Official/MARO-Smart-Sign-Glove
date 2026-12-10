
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
   - تفعيل الإصدار الجديد تلقائيا
   - إعادة التحميل بعد تغيير الإصدار فقط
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
  let controllerChangePending = false;

  const UPDATE_INTERVAL = 60 * 60 * 1000;
  const RELOAD_DELAY = 2500;
  const VERSION_TIMEOUT = 5000;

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
    if (document.getElementById("swUpdateBanner")) return;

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
    if (updateNotificationShown) return;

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

      const finish = version => {
        if (completed) return;

        completed = true;

        clearTimeout(timeout);

        channel.port1.close();
        channel.port2.close();

        resolve(version || null);
      };

      const timeout = window.setTimeout(() => {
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

  /* =================== 7) VERSION COMPARISON ============== */

  async function inspectWorkerVersion(worker) {
    if (!worker) return false;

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

    /* نفس الإصدار: لا إشعار ولا تحديث للصفحة */
    if (
      currentVersion &&
      newVersion === currentVersion
    ) {
      console.log(
        "[MARO PWA] Same CACHE_VERSION — no update required"
      );

      pendingVersion = null;
      updateDetected = false;

      return false;
    }

    /* لا نعتبره تحديثا قبل وجود إصدار نشط للمقارنة */
    if (!currentVersion) {
      console.log(
        "[MARO PWA] No active version available for comparison"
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
  }

  /* =================== 8) CHECK FOR UPDATES =============== */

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

      await swRegistration.update();

      console.log(
        "[MARO PWA] Update check completed"
      );

      /*
        فحص النسخة المنتظرة بعد انتهاء الفحص
        لا نعتمد على وجود waiting وحده
      */

      if (
        swRegistration.waiting &&
        navigator.serviceWorker.controller
      ) {
        const isNewVersion = await inspectWorkerVersion(
          swRegistration.waiting
        );

        if (isNewVersion) {
          activateWaitingWorker();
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

  /* =================== 9) WAITING WORKER ================== */

  function activateWaitingWorker() {
    if (!swRegistration || !swRegistration.waiting) return;

    if (!navigator.serviceWorker.controller) return;

    if (!updateDetected || !pendingVersion) {
      console.log(
        "[MARO PWA] Activation skipped — version not verified"
      );

      return;
    }

    console.log(
      "[MARO PWA] Activating version:",
      pendingVersion
    );

    swRegistration.waiting.postMessage({
      type: "SKIP_WAITING"
    });
  }

  /* =================== 10) UPDATE FOUND ==================== */

  function watchInstallingWorker() {
    if (!swRegistration) return;

    swRegistration.addEventListener("updatefound", () => {
      const newWorker = swRegistration.installing;

      if (!newWorker) return;

      console.log(
        "[MARO PWA] New worker detected — waiting for version verification"
      );

      newWorker.addEventListener("statechange", async () => {
        console.log(
          "[MARO PWA] Worker state:",
          newWorker.state
        );

        if (newWorker.state === "installed") {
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
            مقارنة CACHE_VERSION فقط
          */
          const isNewVersion = await inspectWorkerVersion(
            newWorker
          );

          if (isNewVersion) {
            activateWaitingWorker();
          }
        }

        if (newWorker.state === "redundant") {
          console.warn(
            "[MARO PWA] New worker became redundant"
          );

          /*
            لا نحذف إشعارا خاصا بتحديث آخر
            إلا إذا لم يعد هناك إصدار منتظر
          */
          if (
            !swRegistration.waiting &&
            !refreshing
          ) {
            updateDetected = false;
            pendingVersion = null;
            updateNotificationShown = false;

            hideUpdateNotification();
          }
        }
      });
    });
  }

  /* =================== 11) CONTROLLER CHANGE ============== */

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

    if (refreshing) return;

    controllerChangePending = true;

    /*
      قد يحدث controllerchange قبل انتهاء فحص الإصدار
      لذلك نتحقق من الإصدار النشط الجديد
    */

    const activeWorker = navigator.serviceWorker.controller;

    const newVersion = await getWorkerVersion(activeWorker);

    if (!newVersion) {
      console.warn(
        "[MARO PWA] Cannot verify active version after controller change"
      );

      controllerChangePending = false;
      return;
    }

    console.log(
      "[MARO PWA] New active version:",
      newVersion
    );

    /* لا نعيد تحميل الصفحة إذا لم يتغير CACHE_VERSION */
    if (
      !currentVersion ||
      newVersion === currentVersion
    ) {
      console.log(
        "[MARO PWA] Same version — reload skipped"
      );

      controllerChangePending = false;
      return;
    }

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
  }

  /* =================== 12) SERVICE WORKER MESSAGES ========= */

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

  /* =================== 13) REGISTER SERVICE WORKER ========= */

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

      /* تسجيل مستمعي الأحداث */
      watchInstallingWorker();
      listenToWorkerMessages();

      navigator.serviceWorker.addEventListener(
        "controllerchange",
        handleControllerChange
      );

      /*
        قراءة إصدار Service Worker النشط
        ليكون أساس المقارنة
      */
      const activeWorker =
        navigator.serviceWorker.controller ||
        swRegistration.active;

      if (activeWorker) {
        currentVersion = await getWorkerVersion(activeWorker);

        console.log(
          "[MARO PWA] Initial active version:",
          currentVersion
        );
      }

      /*
        فحص نسخة منتظرة إن وجدت
      */
      if (
        swRegistration.waiting &&
        navigator.serviceWorker.controller
      ) {
        const isNewVersion = await inspectWorkerVersion(
          swRegistration.waiting
        );

        if (isNewVersion) {
          activateWaitingWorker();
        }
      }

      /*
        الفحص الفوري عند فتح الصفحة
        لا يظهر إشعار إلا بعد اختلاف CACHE_VERSION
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

  /* =================== 14) PUBLIC API ====================== */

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

  /* =================== 15) START =========================== */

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
