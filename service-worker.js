
"use strict";

/* =========================================================
   MARO SMART SIGN GLOVE
   Advanced Offline Service Worker
   Version: V1.3.2
   Automatic Updates + Offline Support
   ========================================================= */

const CACHE_PREFIX = "maro-smart-sign-glove";
const CACHE_VERSION = "MARO-V1.3.2";

const SHELL_CACHE = `${CACHE_PREFIX}-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}-runtime-${CACHE_VERSION}`;

const MAX_RUNTIME_ITEMS = 250;

/* =========================================================
   REQUIRED FILES
   فشل أي ملف أساسي يمنع تثبيت النسخة الجديدة
   ========================================================= */

const REQUIRED_FILES = [
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",

  "./assets/css/style.css",
  "./assets/css/pwa.css",

  "./assets/js/app.js",
  "./assets/js/camera.js",
  "./assets/js/pwa.js",
  "./assets/js/quiz.js",

  // 3D Simulator core
  "./simulator/",
  "./simulator/index.html",
  "./simulator/hand.glb",
  "./simulator/3.jpg"
];

/* =========================================================
   APPLICATION SHELL
   الملفات الإضافية التي يتم تخزينها مسبقا
   ========================================================= */

const APP_SHELL = [
  ...REQUIRED_FILES,

  "./",

  // Icons
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",

  // Project Images
  "./assets/images/glove-prototype.png",
  "./assets/images/glove-wiring.jpg",
  "./assets/images/sensor-layout.png",
  "./assets/images/separator.svg",
  "./assets/images/student-leader.png",
  "./assets/images/SmartSignPic1.jpg",
  "./assets/images/SmartSignPic2.jpg",
  "./assets/images/SmartSignPic3.jpg",

  // Electronic Components
  "./assets/images/arduino-uno-rev3-board.jpg",
  "./assets/images/arduino-uno-rev3-board-1.jpg",
  "./assets/images/10k-ohm-carbon-film-resistor.jpg",
  "./assets/images/5x-10k-ohm-carbon-resistors.jpg",
  "./assets/images/flex-bend-sensor.jpg",
  "./assets/images/flex-sensor-gloves.jpg",
  "./assets/images/breadboard.png",
  "./assets/images/5x-2.2-inch-flex-sensors-electronic-glove.jpg",
  "./assets/images/jumper-wires-connection-set (1).jpg",
  "./assets/images/jumper-wires-connection-set (2).jpg",

  // Wiring & Circuit Designs
  "./assets/images/flex-sensor-arduino-wiring.jpg",
  "./assets/images/flex-sensor-wiring.jpg",
  "./assets/images/flex-sensor-circuit-design.jpg",
  "./assets/images/5-flex-sensors-circuit-design.jpg",

  // Diagrams
  "./diagrams/مخطط_التوصيل.svg",
  "./diagrams/مخطط_آلية_العمل.svg",

  // Documentation
  "./docs/00_المعاينة_البصرية.html",
  "./docs/01_دليل_التنفيذ.md",
  "./docs/02_إعداد_بيئة_البرمجة.md",
  "./docs/03_الذكاء_الاصطناعي_وخطة_التطوير.md",
  "./docs/04_سجل_الاختبار_والصيانة.md",
  "./docs/05_هيكل_المشروع.md",
  "./docs/06_دليل_التشغيل_دون_إنترنت.md",
  "./docs/scientific-poster.html",

  // Firmware
  "./firmware/MARO_Smart_Sign_Glove.ino",

  // Hardware
  "./hardware/جدول_التوصيلات.md",
  "./hardware/قائمة_المكونات.md",

  // Media
  "./media/رسم_توزيع_الحساسات.png",
  "./media/صورة_الطالب_قائد_المشروع.png",
  "./media/نموذج_القفاز_المركب.png",
  "./media/نموذج_القفاز_الموصلات_الفعلي.png",

  // Simulator public output
  "./simulator/og.jpg",
  "./simulator/twitter.jpg",

  // Project Information
  "./README.md",
  "./LICENSE"
];

/* =========================================================
   EXTERNAL HOSTS
   ========================================================= */

const ALLOWED_EXTERNAL_HOSTS = [
  "cdn.jsdelivr.net",
  "storage.googleapis.com",
  "tfhub.dev",
  "fonts.googleapis.com",
  "fonts.gstatic.com"
];

function isAllowedExternal(url) {
  const host = url.hostname.toLowerCase();

  return (
    ALLOWED_EXTERNAL_HOSTS.some(
      allowed =>
        host === allowed ||
        host.endsWith("." + allowed)
    ) ||
    host.includes("mediapipe")
  );
}

/* =========================================================
   URL HELPERS
   ========================================================= */

function resolveURL(path) {
  return new URL(path, self.registration.scope);
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isHtmlRequest(request) {
  return (
    request.mode === "navigate" ||
    request.headers.get("accept")?.includes("text/html")
  );
}

function isStaticAsset(url) {
  return /\.(css|js|mjs|json|webmanifest|wasm|map)$/i.test(
    url.pathname
  );
}

function isImageOrMedia(url) {
  return /\.(png|jpg|jpeg|webp|svg|gif|ico|woff2?|ttf|otf|eot|glb|gltf|obj|mtl|bin|tflite|data|binarypb|pak|mp3|mp4|webm|ogg|wav|m4a|aac)$/i.test(
    url.pathname
  );
}

/* =========================================================
   CACHE HELPERS
   ========================================================= */

async function saveResponse(cache, request, response) {
  if (!response) return;

  // لا نخزن الاستجابات الجزئية باعتبارها ملفات كاملة
  if (response.status !== 200 && response.type !== "opaque") {
    return;
  }

  try {
    await cache.put(request, response.clone());
  } catch (error) {
    console.warn(
      "[MARO SW] Cache save failed:",
      request.url,
      error
    );
  }
}

async function trimRuntimeCache() {
  const cache = await caches.open(RUNTIME_CACHE);
  const keys = await cache.keys();

  if (keys.length <= MAX_RUNTIME_ITEMS) return;

  const excess = keys.length - MAX_RUNTIME_ITEMS;

  await Promise.all(
    keys.slice(0, excess).map(request =>
      cache.delete(request)
    )
  );
}

/* =========================================================
   INSTALL
   تثبيت الملفات الأساسية أولا
   ========================================================= */

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);

      try {
        // تحميل الملفات الأساسية
        for (const path of REQUIRED_FILES) {
          const url = resolveURL(path);

          const response = await fetch(url.href, {
            cache: "reload"
          });

          if (!response.ok || response.type === "opaque") {
            throw new Error(
              `Required file failed: ${path} (${response.status})`
            );
          }

          await cache.put(url.href, response);
        }

        console.log(
          "[MARO SW] Required files installed"
        );

        // تحميل الملفات الإضافية
        const optionalFiles = [
          ...new Set(APP_SHELL)
        ].filter(path => !REQUIRED_FILES.includes(path));

        const results = await Promise.allSettled(
          optionalFiles.map(async path => {
            const url = resolveURL(path);

            if (!isSameOrigin(url)) return;

            const response = await fetch(url.href, {
              cache: "reload"
            });

            if (!response.ok) {
              throw new Error(
                `${path} (${response.status})`
              );
            }

            await cache.put(url.href, response);
          })
        );

        const failed = results.filter(
          result => result.status === "rejected"
        );

        console.log(
          `[MARO SW] Optional files: ${
            optionalFiles.length - failed.length
          }/${optionalFiles.length}`
        );

        if (failed.length) {
          console.warn(
            "[MARO SW] Optional files not cached:",
            failed
          );
        }

        // التحديث التلقائي
        await self.skipWaiting();

      } catch (error) {
        // حذف الكاش غير المكتمل فقط
        await caches.delete(SHELL_CACHE);

        console.error(
          "[MARO SW] Installation failed:",
          error
        );

        throw error;
      }
    })()
  );
});

/* =========================================================
   ACTIVATE
   تفعيل النسخة الجديدة وحذف النسخ القديمة
   ========================================================= */

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      const oldCaches = keys.filter(key =>
        key.startsWith(`${CACHE_PREFIX}-`) &&
        key !== SHELL_CACHE &&
        key !== RUNTIME_CACHE
      );

      await Promise.all(
        oldCaches.map(key => caches.delete(key))
      );

      await self.clients.claim();

      console.log(
        `[MARO SW] Active: ${CACHE_VERSION}`
      );

      // إبلاغ الصفحات بالنسخة الجديدة
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
      });

      for (const client of clients) {
        client.postMessage({
          type: "MARO_SW_ACTIVATED",
          version: CACHE_VERSION
        });
      }
    })()
  );
});

/* =========================================================
   NETWORK FIRST
   صفحات HTML
   ========================================================= */


async function networkFirst(request) {
  try {
    const response = await fetch(request);

    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await saveResponse(cache, request, response);
    }

    return response;

  } catch (error) {
    // 1. الصفحة المطلوبة من الكاش
    const cachedPage = await caches.match(request);

    if (cachedPage) {
      return cachedPage;
    }

    // 2. محاولة عرض الصفحة الرئيسية المخزنة
    const indexURL = resolveURL("index.html");
    const cachedIndex = await caches.match(indexURL.href);

    if (cachedIndex) {
      return cachedIndex;
    }

    // 3. عرض صفحة عدم الاتصال كحل أخير
    const offlineURL = resolveURL("offline.html");
    const cachedOffline = await caches.match(offlineURL.href);

    if (cachedOffline) {
      return cachedOffline;
    }

    return new Response(
      "أنت غير متصل بالإنترنت",
      {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      }
    );
  }
}


/* =========================================================
   STALE WHILE REVALIDATE
   تسجيل waitUntil قبل أي await
   ========================================================= */

function staleWhileRevalidate(request, event) {
  const cachePromise = caches.open(RUNTIME_CACHE);

  const updatePromise = cachePromise
    .then(cache => fetch(request).then(async response => {
      await saveResponse(cache, request, response);
      return response;
    }))
    .catch(() => null);

  // يجب تسجيل المهمة قبل انتهاء حدث fetch
  event.waitUntil(
    updatePromise.then(() => undefined)
  );

  return (async () => {
    const cached = await caches.match(request);

    if (cached) return cached;

    const response = await updatePromise;

    return response || new Response(
      "Resource unavailable offline",
      {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      }
    );
  })();
}

/* =========================================================
   CACHE FIRST
   الصور والخطوط والنماذج
   ========================================================= */

async function cacheFirst(request) {
  const cached = await caches.match(request);

  if (cached) return cached;

  const cache = await caches.open(RUNTIME_CACHE);

  try {
    const response = await fetch(request);

    await saveResponse(cache, request, response);

    await trimRuntimeCache();

    return response;

  } catch (error) {
    return new Response(
      "Resource unavailable offline",
      {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      }
    );
  }
}

/* =========================================================
   NETWORK FIRST FOR OTHER RESOURCES
   ========================================================= */

async function networkFirstResource(request) {
  const cache = await caches.open(RUNTIME_CACHE);

  try {
    const response = await fetch(request);

    if (response.ok) {
      await saveResponse(cache, request, response);
      await trimRuntimeCache();
    }

    return response;

  } catch (error) {
    const cached = await caches.match(request);

    return cached || new Response(
      "Resource unavailable offline",
      { status: 503 }
    );
  }
}

/* =========================================================
   HTTP RANGE SUPPORT
   دعم الموارد التي تطلب أجزاء من الملفات
   ========================================================= */

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");

  if (!match) return null;

  let start;
  let end;

  if (match[1] === "") {
    const suffix = Number(match[2]);

    if (!suffix || suffix < 0) return null;

    start = Math.max(size - suffix, 0);
    end = size - 1;

  } else {
    start = Number(match[1]);
    end = match[2] === ""
      ? size - 1
      : Math.min(Number(match[2]), size - 1);
  }

  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    start >= size ||
    end < start
  ) {
    return { invalid: true };
  }

  return { start, end };
}

async function createRangeResponse(fullResponse, rangeHeader) {
  if (fullResponse.status !== 200) {
    return fullResponse;
  }

  const buffer = await fullResponse.arrayBuffer();
  const size = buffer.byteLength;
  const range = parseRange(rangeHeader, size);

  if (!range) {
    return new Response(
      "Unsupported byte range",
      { status: 416 }
    );
  }

  if (range.invalid) {
    return new Response(null, {
      status: 416,
      headers: {
        "Content-Range": `bytes */${size}`
      }
    });
  }

  const { start, end } = range;
  const headers = new Headers(fullResponse.headers);

  headers.delete("Content-Encoding");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));

  return new Response(
    buffer.slice(start, end + 1),
    {
      status: 206,
      statusText: "Partial Content",
      headers
    }
  );
}

async function handleRangeRequest(request) {
  const fullRequest = new Request(request.url, {
    method: "GET"
  });

  try {
    // محاولة استخدام الملف الكامل المخزن
    let fullResponse = await caches.match(fullRequest);

    if (!fullResponse) {
      // تنزيل الملف كاملا بدلا من تخزين جزء منه
      const headers = new Headers(request.headers);

      headers.delete("Range");
      headers.delete("If-Range");
      headers.delete("If-None-Match");
      headers.delete("If-Modified-Since");

      const downloadRequest = new Request(request.url, {
        method: "GET",
        headers,
        credentials: request.credentials,
        mode: request.mode,
        redirect: request.redirect
      });

      fullResponse = await fetch(downloadRequest);

      if (fullResponse.status === 200) {
        const cache = await caches.open(RUNTIME_CACHE);

        await saveResponse(
          cache,
          fullRequest,
          fullResponse
        );
      }
    }

    return await createRangeResponse(
      fullResponse,
      request.headers.get("Range")
    );

  } catch (error) {
    return new Response(
      "Range resource unavailable offline",
      { status: 503 }
    );
  }
}

/* =========================================================
   FETCH HANDLER
   ========================================================= */

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (!isSameOrigin(url) && !isAllowedExternal(url)) {
    return;
  }

  // HTML pages
  if (isHtmlRequest(request)) {
    event.respondWith(networkFirst(request));
    return;
  }

  // External resources
  if (isAllowedExternal(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Range requests for local media and 3D files
  if (
    isSameOrigin(url) &&
    request.headers.has("Range") &&
    isImageOrMedia(url)
  ) {
    event.respondWith(handleRangeRequest(request));
    return;
  }

  // CSS / JS / JSON / WASM
  if (isStaticAsset(url)) {
    event.respondWith(
      staleWhileRevalidate(request, event)
    );
    return;
  }

  // Images / Fonts / Models / Media
  if (isImageOrMedia(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Other same-origin resources
  if (isSameOrigin(url)) {
    event.respondWith(
      networkFirstResource(request)
    );
  }
});

/* =========================================================
   MESSAGE HANDLER
   ========================================================= */

self.addEventListener("message", event => {
  if (!event.data) return;

  if (event.data.type === "GET_VERSION") {
    event.source?.postMessage({
      type: "MARO_SW_VERSION",
      version: CACHE_VERSION
    });
  }
});

console.log(
  `[MARO SW] Loaded ${CACHE_VERSION}`
);
