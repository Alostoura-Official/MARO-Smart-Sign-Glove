/* =========================================================
   MARO PWA — Connection Status + Service Worker Registration
   المسؤوليات:
   - حالة الاتصال (online/offline)
   - تسجيل Service Worker + التحديث التلقائي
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

        /* ---------- 5) عند تغيير المتحكم → إعادة تحميل تلقائية ---------- */
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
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
