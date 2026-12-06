(() => {
  const status = document.getElementById('pwaStatus');
  const statusText = document.getElementById('pwaStatusText');
  const installButton = document.getElementById('installAppBtn');
  const updateButton = document.getElementById('updateAppBtn');

  let installPrompt = null;
  let waitingWorker = null;
  let refreshing = false;

  /* =========================================================
     Connection status
     ========================================================= */
  function updateConnection() {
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
     Install prompt
     ========================================================= */
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });

  installButton.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    installButton.hidden = true;
    statusText.textContent = navigator.onLine
      ? 'تم تثبيت التطبيق'
      : 'التطبيق مثبت ويعمل دون إنترنت';
  });

  /* =========================================================
     Service Worker — AUTO UPDATE
     ========================================================= */
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')
  ) {
    window.addEventListener('load', async () => {
      try {
        // ⚠️ تأكد أن الاسم يطابق ملفك الفعلي (sw.js / service-worker.js)
        const registration = await navigator.serviceWorker.register(
          './service-worker.js',
          { scope: './' }
        );

        /* ---------- 1) فحص دوري ---------- */
        const CHECK_INTERVAL = 60 * 1000; // كل دقيقة
        setInterval(() => {
          registration.update().catch(() => {});
        }, CHECK_INTERVAL);

        /* ---------- 2) فحص عند عودة الإنترنت ---------- */
        window.addEventListener('online', () => {
          registration.update().catch(() => {});
        });

        /* ---------- 3) فحص عند عودة التبويب ---------- */
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        });

        /* ---------- 4) نسخة جديدة موجودة مسبقًا في الانتظار ---------- */
        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }

        /* ---------- 5) عند اكتشاف نسخة جديدة ---------- */
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (
              newWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              // فعّلها فورًا (تحديث تلقائي)
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        /* ---------- 6) عند تغيير المتحكم → إعادة تحميل تلقائية ---------- */
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });

        /* ---------- 7) استقبال رسائل SW ---------- */
        navigator.serviceWorker.addEventListener('message', event => {
          if (event.data?.type === 'MARO_SW_ACTIVATED') {
            console.log('[MARO PWA] SW activated:', event.data.version);
          }
        });

        updateConnection();
      } catch (error) {
        console.error('MARO service worker registration failed:', error);
        statusText.textContent = 'تعذر تفعيل التخزين دون اتصال';
      }
    });
  } else {
    statusText.textContent = 'التثبيت والعمل Offline يتطلبان HTTPS';
  }
})();
