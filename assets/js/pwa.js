/* =========================================================
   MARO PWA — Connection Status + Service Worker Registration
   المسؤوليات:
   - حالة الاتصال (online/offline)
   - تسجيل Service Worker + التحديث التلقائي مع إشعار مرئي
   - لا يدير التثبيت (يديره app.js)
   ========================================================= */
(() => {
  'use strict';

  const status = document.getElementById('pwaStatus');
  const statusText = document.getElementById('pwaStatusText');

  let refreshing = false;

  /* =========================================================
     Connection status
     ========================================================= */
  function updateConnection() {
    if (!status || !statusText) return;
    const online = navigator.onLine;
    status.classList.toggle('is-online', online);
    status.classList.toggle('is-offline', !online);
    statusText.textContent = online ? 'متصل بالإنترنت' : 'تعمل دون إنترنت';
    status.setAttribute('aria-label', online ? 'متصل بالإنترنت' : 'تعمل دون إنترنت');
    status.title = online ? 'متصل بالإنترنت' : 'تعمل دون إنترنت';
  }

  window.addEventListener('online', updateConnection);
  window.addEventListener('offline', updateConnection);
  updateConnection();

  /* =========================================================
     دالة احتياطية لإظهار إشعار التحديث (خارج نطاق التسجيل)
     ========================================================= */
  function showUpdateBanner() {
    // لا نضيف أكثر من إشعار واحد
    if (document.getElementById('swUpdateBanner')) return;

    const banner = document.createElement('div');
    banner.id = 'swUpdateBanner';
    banner.innerHTML = '🔄 <b>جاري تحديث الصفحة...</b><br><small>سيتم إعادة التحميل تلقائياً خلال لحظات</small>';
    banner.style.cssText = `
      position: fixed;
      top: 90px;
      left: 50%;
      transform: translateX(-50%);
      background: linear-gradient(135deg, #1e3a8a, #2563eb);
      color: #fff;
      padding: 14px 24px;
      border-radius: 12px;
      font-family: 'Tajawal', sans-serif;
      font-size: 14px;
      text-align: center;
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.5);
      z-index: 300000;
      animation: swBannerIn 0.4s ease;
    `;
    document.body.appendChild(banner);
  }

  /* =========================================================
     Service Worker Registration — AUTO UPDATE
     ========================================================= */
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')
  ) {
    window.addEventListener('load', async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          './service-worker.js',
          { scope: './' }
        );

        /* ---------- 1) فحص عند عودة الإنترنت ---------- */
        window.addEventListener('online', () => {
          registration.update().catch(() => {});
        });

        /* ---------- 2) فحص عند عودة التبويب ---------- */
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        });

        /* ---------- 3) نسخة جديدة موجودة مسبقًا في الانتظار ---------- */
        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }

        /* ---------- 4) عند اكتشاف نسخة جديدة ---------- */
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (
              newWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        /* ---------- 5) عند تغيير المتحكم → إشعار + إعادة تحميل مؤجلة ---------- */
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;

          // ✅ إظهار إشعار للمستخدم قبل إعادة التحميل
          if (typeof window.showToast === 'function') {
            window.showToast('🔄 جاري تحديث الصفحة إلى نسخة جديدة...', 'info', 2500);
          } else {
            showUpdateBanner();
          }

          // ✅ تأخير إعادة التحميل 2.5 ثانية ليتمكن المستخدم من رؤية الإشعار
          setTimeout(() => {
            window.location.reload();
          }, 2500);
        });

        /* ---------- 6) استقبال رسائل SW ---------- */
        navigator.serviceWorker.addEventListener('message', event => {
          if (event.data?.type === 'MARO_SW_ACTIVATED') {
            console.log('[MARO PWA] SW activated:', event.data.version);
          }
        });

      } catch (error) {
        console.error('MARO service worker registration failed:', error);
        if (statusText) statusText.textContent = 'تعذر تفعيل التخزين دون اتصال';
      }
    });
  } else if (statusText) {
    statusText.textContent = 'التثبيت والعمل Offline يتطلبان HTTPS';
  }
})();
