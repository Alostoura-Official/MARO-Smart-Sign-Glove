"use strict";

/* =========================================================
   MARO SMART SIGN GLOVE
   SERVICE WORKER — AUTO UPDATE + OFFLINE
   ========================================================= */


/* ======================= 1) VERSION ======================= */

const CACHE_PREFIX = "maro-smart-sign-glove";
const CACHE_VERSION = "MARO-V2.1.7";

const SHELL_CACHE = `${CACHE_PREFIX}-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}-runtime-${CACHE_VERSION}`;

const MAX_RUNTIME_ITEMS = 300;


/* =================== 2) REQUIRED FILES ==================== */
/* فشل أي ملف أساسي يمنع تثبيت النسخة الجديدة */

const REQUIRED_FILES = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",

  "./assets/css/style.css",
  "./assets/css/pwa.css",

  "./assets/js/app.js",
  "./assets/js/camera.js",
  "./assets/js/pwa.js"
];


/* ================== 3) SIMULATOR FILES ==================== */
/* ملفات المحاكي اختيارية ولا تمنع تثبيت الموقع */

const SIMULATOR_FILES = [
  "./simulator/index.html",
  "./simulator/main.js",
  "./simulator/style.css",
  "./simulator/public/hand.glb",
  "./simulator/public/3.jpg",
  "./simulator/public/og.jpg",
  "./simulator/public/twitter.jpg",
  "./simulator/assets/0.png",
  "./simulator/assets/01.png",
  "./simulator/assets/2.png",
  "./simulator/assets/3.png",
  "./simulator/assets/4.png",
  "./simulator/assets/5.png"
];


/* ==================== 4) APP SHELL ======================== */
/* الملفات الإضافية التي يتم تخزينها مسبقا */

const APP_SHELL = [
  ...REQUIRED_FILES,

  /* Icons */
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-512.ico",
  "./assets/icons/icon-maskable-512.png",

  /* Project Images */
  "./assets/images/glove-prototype.png",
  "./assets/images/glove-wiring.jpg",
  "./assets/images/sensor-layout.png",
  "./assets/images/separator.svg",
  "./assets/images/student-leader.png",
  "./assets/images/SmartSignPic1.jpg",
  "./assets/images/SmartSignPic2.jpg",
  "./assets/images/SmartSignPic3.jpg",

  /* Electronic Components */
  "./assets/images/arduino-uno-rev3-board.jpg",
  "./assets/images/arduino-uno-rev3-board-1.jpg",
  "./assets/images/10k-ohm-carbon-film-resistor.jpg",
  "./assets/images/5x-10k-ohm-carbon-resistors.jpg",
  "./assets/images/flex-bend-sensor.jpg",
  "./assets/images/flex-sensor-gloves.jpg",
  "./assets/images/breadboard.png",
  "./assets/images/5x-2.2-inch-flex-sensors-electronic-glove.jpg",
  "./assets/images/jumper-wires-connection-set-1.jpg",
  "./assets/images/jumper-wires-connection-set-2.jpg",
  "./assets/images/2x16-lcd-display-mavi-353c.jpg",

  /* Wiring & Circuit Designs */
  "./assets/images/flex-sensor-arduino-wiring.jpg",
  "./assets/images/flex-sensor-wiring.jpg",
  "./assets/images/flex-sensor-circuit-design.jpg",
  "./assets/images/5-flex-sensors-circuit-design.jpg",

  /* Diagrams */
  "./diagrams/مخطط_التوصيل.svg",
  "./diagrams/مخطط_آلية_العمل.svg",

  /* Documentation */
  "./docs/00_المعاينة_البصرية.html",
  "./docs/01_دليل_التنفيذ.md",
  "./docs/02_إعداد_بيئة_البرمجة.md",
  "./docs/03_الذكاء_الاصطناعي_وخطة_التطوير.md",
  "./docs/04_سجل_الاختبار_والصيانة.md",
  "./docs/05_هيكل_المشروع.md",
  "./docs/06_دليل_التشغيل_دون_إنترنت.md",
  "./docs/scientific-poster.html",

  /* Firmware & Hardware */
  "./firmware/Arduino/Maro_Ar/Maro_Ar.ino",
  "./firmware/Arduino/Maro_En/Maro_En.ino",
  "./firmware/Arduino/Auto_Calibration/Auto_Calibration.ino",
  "./firmware/Arduino/Flex_Sensors_Reading_Test/Flex_Sensors_Reading_Test.ino",
  "./firmware/Arduino/Hardware_Test/Hardware_Test.ino",
  "./firmware/Arduino/libraries/MaroArabic/MaroArabic.h",
  "./firmware/MARO_Smart_Sign_Glove.obj",
  "./firmware/MARO_Smart_Sign_Glove_ESP32.ino",

  "./hardware/جدول_التوصيلات.md",
  "./hardware/قائمة_المكونات.md",

  /* Media */
  "./media/رسم_توزيع_الحساسات.png",
  "./media/صورة_الطالب_قائد_المشروع.png",
  "./media/نموذج_القفاز_المركب.png",
  "./media/نموذج_القفاز_الموصلات_الفعلي.png",

  /* Simulator */
  ...SIMULATOR_FILES,

  /* Project Information */
  "./README.md",
  "./LICENSE"
];


/* =================== 5) EXTERNAL HOSTS ==================== */
/* السماح بالمصادر المعروفة فقط */

const ALLOWED_EXTERNAL_HOSTS = [
  "cdn.jsdelivr.net",
  "storage.googleapis.com",
  "tfhub.dev",
  "fonts.googleapis.com",
  "fonts.gstatic.com"
];

function isAllowedExternal(url) {
  const host = url.hostname.toLowerCase();

  return ALLOWED_EXTERNAL_HOSTS.some(
    allowed => host === allowed ||
      host.endsWith("." + allowed)
  );
}


/* ====================== 6) HELPERS ======================== */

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

function isMediaAsset(url) {
  return /\.(png|jpg|jpeg|webp|svg|gif|ico|woff2?|ttf|otf|eot|glb|gltf|obj|mtl|bin|task|tflite|data|binarypb|pak|mp3|mp4|webm|ogg|wav|m4a|aac)$/i.test(
    url.pathname
  );
}

function isCacheableResponse(response) {
  return response && (
    response.status === 200 ||
    response.type === "opaque"
  );
}


/* ====================== 7) CACHE ========================== */

async function saveResponse(cache, request, response) {
  if (!isCacheableResponse(response)) return;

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

async function matchCurrentCaches(request) {
  const shell = await caches.open(SHELL_CACHE);
  const runtime = await caches.open(RUNTIME_CACHE);

  return (
    await runtime.match(request) ||
    await shell.match(request) ||
    null
  );
}

async function trimRuntimeCache() {
  const cache = await caches.open(RUNTIME_CACHE);
  const keys = await cache.keys();

  if (keys.length <= MAX_RUNTIME_ITEMS) return;

  const excess = keys.length - MAX_RUNTIME_ITEMS;

  await Promise.all(
    keys.slice(0, excess).map(key => cache.delete(key))
  );
}


/* ====================== 8) INSTALL ======================== */

self.addEventListener("install", event => {

  event.waitUntil((async () => {

    const cache = await caches.open(SHELL_CACHE);

    /* ---------- الملفات الأساسية (متسامحة) ---------- */

    let requiredCached = 0;
    let requiredFailed = 0;

    for (const path of REQUIRED_FILES) {

      try {

        const url = resolveURL(path);

        const response = await fetch(url.href, {
          cache: "reload"
        });

        if (!response.ok || response.type === "opaque") {
          console.warn(
            `[MARO SW] Required file missing: ${path} (${response.status})`
          );
          requiredFailed++;
          continue;
        }

        await cache.put(url.href, response);
        requiredCached++;

      } catch (error) {

        console.warn(
          `[MARO SW] Required file failed: ${path}`,
          error
        );
        requiredFailed++;

      }

    }

    console.log(
      `[MARO SW] Required: ${requiredCached}/${REQUIRED_FILES.length} cached, ${requiredFailed} failed`
    );


    /* ---------- الملفات الاختيارية ---------- */

    const optionalFiles = [
      ...new Set([
        ...APP_SHELL,
        ...SIMULATOR_FILES
      ])
    ].filter(path => !REQUIRED_FILES.includes(path));

    const results = await Promise.allSettled(

      optionalFiles.map(async path => {

        const url = resolveURL(path);

        if (!isSameOrigin(url)) return;

        const response = await fetch(url.href, {
          cache: "reload"
        });

        if (!response.ok || response.type === "opaque") {
          throw new Error(`${path} (${response.status})`);
        }

        await cache.put(url.href, response);

      })

    );

    const failed = results.filter(
      result => result.status === "rejected"
    );

    console.log(
      `[MARO SW] Optional cache: ${
        optionalFiles.length - failed.length
      }/${optionalFiles.length}`
    );

    if (failed.length) {
      console.warn(
        "[MARO SW] Optional files failed:",
        failed.map(f => f.reason?.message || f.reason)
      );
    }

    /*
     * لا نستدعي skipWaiting هنا
     * ينتظر العامل الجديد مقارنة الإصدار في pwa.js
     */

  })());

});


/* ====================== 9) ACTIVATE ======================= */

self.addEventListener("activate", event => {

  event.waitUntil((async () => {

    const keys = await caches.keys();

    /* حذف كاش إصدارات MARO القديمة فقط */

    const oldCaches = keys.filter(key =>
      key.startsWith(`${CACHE_PREFIX}-`) &&
      key !== SHELL_CACHE &&
      key !== RUNTIME_CACHE
    );

    await Promise.all(
      oldCaches.map(key => caches.delete(key))
    );

    await self.clients.claim();

    console.log(`[MARO SW] Active: ${CACHE_VERSION}`);


    /* إشعار الصفحات بتفعيل العامل */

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

  })());

});


/* ==================== 10) NETWORK FIRST ================== */
/* صفحات HTML */

async function networkFirst(request) {

  try {

    const response = await fetch(request);

    if (response.ok) {

      const cache = await caches.open(RUNTIME_CACHE);

      await saveResponse(cache, request, response);

    }

    return response;

  } catch (error) {

    /* الصفحة المطلوبة أولا */

    const cachedPage = await matchCurrentCaches(request);

    if (cachedPage) return cachedPage;


    /* صفحة عدم الاتصال */

    const offlineURL = resolveURL("offline.html");

    const cachedOffline = await matchCurrentCaches(offlineURL.href);

    if (cachedOffline) return cachedOffline;


    /* الصفحة الرئيسية كحل أخير */

    const indexURL = resolveURL("index.html");

    const cachedIndex = await matchCurrentCaches(indexURL.href);

    if (cachedIndex) return cachedIndex;


    return new Response("أنت غير متصل بالإنترنت", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8"
      }
    });

  }

}


/* ================= 11) STALE WHILE REVALIDATE ============= */
/* إرجاع النسخة المخزنة مع تحديثها في الخلفية */

function staleWhileRevalidate(request, event) {

  const updatePromise = (async () => {

    const cache = await caches.open(RUNTIME_CACHE);

    const response = await fetch(request);

    if (response.ok) {
      await saveResponse(cache, request, response);
    }

    return response;

  })().catch(() => null);

  event.waitUntil(
    updatePromise.then(() => undefined)
  );

  return (async () => {

    const cached = await matchCurrentCaches(request);

    if (cached) return cached;

    const response = await updatePromise;

    return response || new Response(
      "Resource unavailable offline",
      { status: 503 }
    );

  })();

}


/* ======================= 12) CACHE FIRST ================== */
/* الصور والخطوط والنماذج والملفات الخارجية */

async function cacheFirst(request) {

  const cached = await matchCurrentCaches(request);

  if (cached) return cached;

  const cache = await caches.open(RUNTIME_CACHE);

  try {

    const response = await fetch(request);

    await saveResponse(cache, request, response);

    await trimRuntimeCache();

    return response;

  } catch (error) {

    return new Response("Resource unavailable offline", {
      status: 503
    });

  }

}


/* ============== 13) NETWORK FIRST RESOURCE ================ */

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

    const cached = await matchCurrentCaches(request);
    return cached || new Response(
      "Resource unavailable offline",
      { status: 503 }
    );

  }

}


/* ====================== 14) RANGE SUPPORT ================= */
/* دعم طلب أجزاء الملفات مثل ملفات 3D */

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

  if (fullResponse.status !== 200) return fullResponse;

  const buffer = await fullResponse.arrayBuffer();

  const size = buffer.byteLength;

  const range = parseRange(rangeHeader, size);

  if (!range || range.invalid) {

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

  headers.set(
    "Content-Range",
    `bytes ${start}-${end}/${size}`
  );

  headers.set(
    "Content-Length",
    String(end - start + 1)
  );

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

    let fullResponse = await matchCurrentCaches(fullRequest);

    if (!fullResponse) {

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

    return new Response("Range resource unavailable offline", {
      status: 503
    });

  }

}


/* ======================= 15) FETCH ======================== */

self.addEventListener("fetch", event => {

  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  const sameOrigin = isSameOrigin(url);

  const externalAllowed =
    !sameOrigin && isAllowedExternal(url);


  /* تجاهل المصادر الخارجية غير المصرح بها */

  if (!sameOrigin && !externalAllowed) return;


  /* صفحات HTML */

  if (isHtmlRequest(request)) {

    event.respondWith(networkFirst(request));

    return;

  }


  /* الموارد الخارجية المسموح بها */

  if (externalAllowed) {

    event.respondWith(cacheFirst(request));

    return;

  }


  /* Range للملفات المحلية */

  if (
    sameOrigin &&
    request.headers.has("Range") &&
    isMediaAsset(url)
  ) {

    event.respondWith(handleRangeRequest(request));

    return;

  }


  /* ملفات CSS و JavaScript و JSON و WASM */

  if (isStaticAsset(url)) {

    event.respondWith(
      staleWhileRevalidate(request, event)
    );

    return;

  }


  /* الصور والخطوط وملفات النماذج والوسائط */

  if (isMediaAsset(url)) {

    event.respondWith(cacheFirst(request));

    return;

  }


  /* بقية ملفات الموقع */

  event.respondWith(
    networkFirstResource(request)
  );

});


/* ====================== 16) MESSAGE ======================= */

self.addEventListener("message", event => {

  if (
    !event.data ||
    typeof event.data.type !== "string"
  ) {
    return;
  }


  /* إرسال إصدار Service Worker */

  if (event.data.type === "GET_VERSION") {

    const message = {
      type: "MARO_SW_VERSION",
      version: CACHE_VERSION
    };

    if (event.ports && event.ports[0]) {

      event.ports[0].postMessage(message);

    } else {

      event.source?.postMessage(message);

    }

  }


  /* تفعيل النسخة الجديدة بعد موافقة pwa.js */

  else if (event.data.type === "SKIP_WAITING") {

    self.skipWaiting();

  }


  /* تخزين ملفات المحاكي */

  else if (event.data.type === "CACHE_SIMULATOR") {

    event.waitUntil((async () => {

      const cache = await caches.open(SHELL_CACHE);

      const results = await Promise.allSettled(

        SIMULATOR_FILES.map(async path => {

          const url = resolveURL(path);

          const response = await fetch(url.href, {
            cache: "reload"
          });

          if (!response.ok || response.type === "opaque") {
            throw new Error(`${path} (${response.status})`);
          }

          await cache.put(url.href, response);

        })

      );

      const failed = results.filter(
        result => result.status === "rejected"
      );

      event.source?.postMessage({

        type: "MARO_SIMULATOR_CACHE_RESULT",

        success: failed.length === 0,

        failed: failed.length,

        total: SIMULATOR_FILES.length

      });

    })());

  }

});


/* ====================== 17) START ======================== */

console.log(`[MARO SW] Loaded ${CACHE_VERSION}`);
