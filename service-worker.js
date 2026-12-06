ما رأيك يتم إزالة صفحة أوف لاين نهائي 
"use strict";

/* =========================================================
   MARO SMART SIGN GLOVE
   Advanced Offline Service Worker
   Version: V1.6.0
   - Root "/" ALWAYS available offline (fixes refresh offline)
   - Root site works fully offline
   - Simulator failure NEVER affects the root site
   - Isolated non-blocking simulator retry
   - FULLY AUTOMATIC updates (no user action)
   - Complete removal of old caches
   ========================================================= */

const CACHE_PREFIX = "maro-smart-sign-glove";
const CACHE_VERSION = "MARO-V1.6.0";

const SHELL_CACHE = `${CACHE_PREFIX}-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}-runtime-${CACHE_VERSION}`;

const MAX_RUNTIME_ITEMS = 250;

/* =========================================================
   REQUIRED FILES (ROOT ONLY)
   "./" مضاف لضمان عمل Refresh offline
   ========================================================= */

const REQUIRED_FILES = [
  "./",                     // ← الجذر إلزامي
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",

  "./assets/css/style.css",
  "./assets/css/pwa.css",

  "./assets/js/app.js",
  "./assets/js/camera.js",
  "./assets/js/pwa.js",
  "./assets/js/quiz.js"
];

/* =========================================================
   SIMULATOR FILES (OPTIONAL — FULLY ISOLATED)
   ========================================================= */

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

/* =========================================================
   APPLICATION SHELL (OPTIONAL)
   ========================================================= */

const APP_SHELL = [
  // Icons
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-512.ico",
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
  "./assets/images/jumper-wires-connection-set-1.jpg",
  "./assets/images/jumper-wires-connection-set-2.jpg",
  "./assets/images/2x16-lcd-display-mavi-353c.jpg",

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
  "./firmware/MARO_Smart_Sign_Glove.obj",

  // Hardware
  "./hardware/جدول_التوصيلات.md",
  "./hardware/قائمة_المكونات.md",

  // Media
  "./media/رسم_توزيع_الحساسات.png",
  "./media/صورة_الطالب_قائد_المشروع.png",
  "./media/نموذج_القفاز_المركب.png",
  "./media/نموذج_القفاز_الموصلات_الفعلي.png",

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
      allowed => host === allowed || host.endsWith("." + allowed)
    ) ||
    host.includes("mediapipe")
  );
}

/* =========================================================
   URL HELPERS
   ========================================================= */

function resolveURL(path) {
  return new URL(path, self.location.href);
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isHtmlRequest(request) {
  return (
    request.mode === "navigate" ||
    request.destination === "document" ||
    request.headers.get("accept")?.includes("text/html")
  );
}

function isStaticAsset(url) {
  return /\.(css|js|mjs|json|webmanifest|wasm|map)$/i.test(url.pathname);
}

function isImageOrMedia(url) {
  return /\.(png|jpg|jpeg|webp|svg|gif|ico|woff2?|ttf|otf|eot|glb|gltf|obj|mtl|bin|tflite|data|binarypb|pak|mp3|mp4|webm|ogg|wav|m4a|aac)$/i.test(
    url.pathname
  );
}

function isSimulatorRequest(url) {
  return url.pathname.includes("/simulator/");
}

/* =========================================================
   CACHE HELPERS
   ========================================================= */

async function saveResponse(cache, request, response) {
  if (!response) return;
  if (response.status !== 200 && response.type !== "opaque") return;

  try {
    await cache.put(request, response.clone());
  } catch (error) {
    console.warn("[MARO SW] Cache save failed:", request.url, error);
  }
}

async function trimRuntimeCache() {
  const cache = await caches.open(RUNTIME_CACHE);
  const keys = await cache.keys();

  if (keys.length <= MAX_RUNTIME_ITEMS) return;

  const excess = keys.length - MAX_RUNTIME_ITEMS;

  await Promise.all(
    keys.slice(0, excess).map(request => cache.delete(request))
  );
}

/* =========================================================
   FIND CACHED HTML (with ignoreSearch — like Hadeed Ezz)
   ========================================================= */

async function findCachedHtml(request) {
  const IGNORE = { ignoreSearch: true };

  // 1) الطلب نفسه
  const direct = await caches.match(request, IGNORE);
  if (direct) return direct;

  // 2) index.html
  const indexURL = new URL("index.html", self.location.href);
  const indexCached = await caches.match(indexURL.href, IGNORE);
  if (indexCached) return indexCached;

  // 3) الجذر "./"
  const rootURL = new URL("./", self.location.href);
  const rootCached = await caches.match(rootURL.href, IGNORE);
  if (rootCached) return rootCached;

  // 4) الجذر بدون شرطة
  const rootNoSlash = new URL(".", self.location.href).href;
  const rootNoSlashCached = await caches.match(rootNoSlash, IGNORE);
  if (rootNoSlashCached) return rootNoSlashCached;

  // 5) offline.html
  const offlineURL = new URL("offline.html", self.location.href);
  const offlineCached = await caches.match(offlineURL.href, IGNORE);
  if (offlineCached) return offlineCached;

  return null;
}

/* =========================================================
   SIMULATOR OFFLINE FALLBACK PAGE
   ========================================================= */

function simulatorOfflineResponse() {
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>المحاكي غير متاح دون اتصال</title>
<style>
  body{margin:0;font-family:system-ui,sans-serif;background:#071629;color:#fff;
       display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px}
  .card{max-width:520px}
  h1{font-size:22px;margin:0 0 12px}
  p{color:#b9c7d6;line-height:1.7;margin:0 0 20px}
  a{display:inline-block;padding:10px 18px;background:#4fc3f7;color:#071629;
    border-radius:10px;text-decoration:none;font-weight:700}
</style>
</head>
<body>
  <div class="card">
    <h1>المحاكي غير متاح دون اتصال</h1>
    <p>لم يتم تخزين ملفات المحاكي بعد. يرجى فتح صفحة المحاكي مرة واحدة أثناء الاتصال بالإنترنت، ثم ستعمل دون اتصال.</p>
    <a href="./">العودة إلى الصفحة الرئيسية</a>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

/* =========================================================
   SIMULATOR RETRY STATE (ISOLATED)
   ========================================================= */

const SIM_RETRY_MAX = 3;
const SIM_RETRY_TIMEOUT_MS = 20000;

let simRetryCount = 0;
let simRetryInFlight = false;
let simFullyCached = false;

/* =========================================================
   TRY CACHE SIMULATOR ONCE (BACKGROUND)
   ========================================================= */

async function tryCacheSimulatorOnce() {
  if (simFullyCached) return;
  if (simRetryInFlight) return;
  if (simRetryCount >= SIM_RETRY_MAX) return;

  simRetryInFlight = true;
  simRetryCount++;

  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(
      () => reject(new Error("Simulator retry timeout")),
      SIM_RETRY_TIMEOUT_MS
    )
  );

  try {
    const cache = await caches.open(SHELL_CACHE);

    const work = (async () => {
      const results = await Promise.allSettled(
        SIMULATOR_FILES.map(async path => {
          const url = resolveURL(path);

          const existing = await cache.match(url.href);
          if (existing) return;

          const response = await fetch(url.href, { cache: "reload" });
          if (!response.ok) {
            throw new Error(`${path} (${response.status})`);
          }
          await cache.put(url.href, response);
        })
      );

      const failed = results.filter(r => r.status === "rejected");

      if (failed.length === 0) {
        simFullyCached = true;
        console.log("[MARO SW] Simulator fully cached ✅ (retry)");
      } else {
        console.warn(
          `[MARO SW] Simulator retry ${simRetryCount}/${SIM_RETRY_MAX}:`,
          failed.map(f => f.reason?.message || f.reason)
        );
      }
    })();

    await Promise.race([work, timeoutPromise]);
  } catch (error) {
    console.warn(
      "[MARO SW] Simulator retry stopped:",
      error?.message || error
    );
  } finally {
    simRetryInFlight = false;
  }
}

/* =========================================================
   INSTALL
   ========================================================= */

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);

      /* ---------- 1) الجذر الإلزامي ---------- */
      try {
        for (const path of REQUIRED_FILES) {
          const url = resolveURL(path);
          const response = await fetch(url.href, { cache: "reload" });

          if (!response.ok || response.type === "opaque") {
            throw new Error(
              `Required file failed: ${path} (${response.status})`
            );
          }

          await cache.put(url.href, response);
        }

        console.log("[MARO SW] Required (root) files installed ✅");
      } catch (error) {
        await caches.delete(SHELL_CACHE);
        console.error("[MARO SW] Installation failed (root):", error);
        throw error;
      }

      /* ---------- 2) المحاكي (اختياري) ---------- */
      try {
        const simulatorResults = await Promise.allSettled(
          SIMULATOR_FILES.map(async path => {
            const url = resolveURL(path);
            const response = await fetch(url.href, { cache: "reload" });

            if (!response.ok) {
              throw new Error(`${path} (${response.status})`);
            }

            await cache.put(url.href, response);
          })
        );

        const simFailed = simulatorResults.filter(
          r => r.status === "rejected"
        );

        if (simFailed.length === 0) {
          simFullyCached = true;
          console.log("[MARO SW] Simulator: fully cached ✅");
        } else {
          console.warn(
            `[MARO SW] Simulator: ${
              SIMULATOR_FILES.length - simFailed.length
            }/${SIMULATOR_FILES.length} cached (will retry in background)`
          );
        }
      } catch (simError) {
        console.warn(
          "[MARO SW] Simulator install stage skipped:",
          simError?.message || simError
        );
      }

      /* ---------- 3) الملفات الإضافية ---------- */
      try {
        const optionalFiles = [...new Set(APP_SHELL)].filter(
          path => !REQUIRED_FILES.includes(path)
        );

        const results = await Promise.allSettled(
          optionalFiles.map(async path => {
            const url = resolveURL(path);
            if (!isSameOrigin(url)) return;

            const response = await fetch(url.href, { cache: "reload" });
            if (!response.ok) {
              throw new Error(`${path} (${response.status})`);
            }
            await cache.put(url.href, response);
          })
        );

        const failed = results.filter(r => r.status === "rejected");

        console.log(
          `[MARO SW] Optional files: ${
            optionalFiles.length - failed.length
          }/${optionalFiles.length}`
        );

        if (failed.length) {
          console.warn(
            "[MARO SW] Optional files not cached:",
            failed.map(f => f.reason?.message || f.reason)
          );
        }
      } catch (optError) {
        console.warn(
          "[MARO SW] Optional stage skipped:",
          optError?.message || optError
        );
      }

      /* ---------- 4) تفعيل فوري ---------- */
      await self.skipWaiting();
    })()
  );
});

/* =========================================================
   ACTIVATE
   ========================================================= */

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      const oldCaches = keys.filter(
        key => key !== SHELL_CACHE && key !== RUNTIME_CACHE
      );

      await Promise.all(
        oldCaches.map(key => {
          console.log("[MARO SW] Deleting old cache:", key);
          return caches.delete(key);
        })
      );

      await self.clients.claim();

      console.log(`[MARO SW] Active: ${CACHE_VERSION}`);

      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
      });

      for (const client of clients) {
        client.postMessage({
          type: "MARO_SW_ACTIVATED",
          version: CACHE_VERSION
        });

        try {
          if ("navigate" in client) {
            await client.navigate(client.url).catch(() => {});
          }
        } catch {
          // تجاهل
        }
      }

      if (!simFullyCached) {
        tryCacheSimulatorOnce().catch(() => undefined);
      }
    })()
  );
});

/* =========================================================
   NETWORK FIRST (HTML) — FIXED with ignoreSearch
   ========================================================= */

async function networkFirst(request) {
  const url = new URL(request.url);

  try {
    const response = await fetch(request);

    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await saveResponse(cache, request, response);
    }

    return response;
  } catch (error) {
    // 1) بحث بـ ignoreSearch عن الطلب نفسه
    const directCached = await caches.match(request, {
      ignoreSearch: true
    });
    if (directCached) return directCached;

    // 2) بحث متعدد المستويات
    const cachedHtml = await findCachedHtml(request);
    if (cachedHtml) return cachedHtml;

    // 3) المحاكي
    if (isSimulatorRequest(url)) {
      return simulatorOfflineResponse();
    }

    return new Response("أنت غير متصل بالإنترنت", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

/* =========================================================
   STALE WHILE REVALIDATE (CSS/JS)
   ========================================================= */

function staleWhileRevalidate(request, event) {
  const updatePromise = (async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    try {
      const response = await fetch(request);
      await saveResponse(cache, request, response);
      return response;
    } catch {
      return null;
    }
  })();

  event.waitUntil(
    updatePromise.then(() => undefined).catch(() => undefined)
  );

  return (async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;

    const response = await updatePromise;

    return (
      response ||
      new Response("Resource unavailable offline", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      })
    );
  })();
}

/* =========================================================
   CACHE FIRST (Images / Fonts / Models)
   ========================================================= */

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;

  const cache = await caches.open(RUNTIME_CACHE);

  try {
    const response = await fetch(request);
    await saveResponse(cache, request, response);
    await trimRuntimeCache();
    return response;
  } catch (error) {
    if (isSimulatorRequest(new URL(request.url))) {
      return simulatorOfflineResponse();
    }

    return new Response("Resource unavailable offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

/* =========================================================
   NETWORK FIRST (Other same-origin)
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
    const cached = await caches.match(request, { ignoreSearch: true });

    if (cached) return cached;

    if (isSimulatorRequest(new URL(request.url))) {
      return simulatorOfflineResponse();
    }

    return new Response("Resource unavailable offline", { status: 503 });
  }
}

/* =========================================================
   HTTP RANGE SUPPORT
   ========================================================= */

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");
  if (!match) return null;

  let start, end;

  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (!suffix || suffix < 0) return null;
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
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

  if (!range) {
    return new Response("Unsupported byte range", { status: 416 });
  }

  if (range.invalid) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` }
    });
  }

  const { start, end } = range;
  const headers = new Headers(fullResponse.headers);

  headers.delete("Content-Encoding");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));

  return new Response(buffer.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers
  });
}

async function handleRangeRequest(request) {
  const fullRequest = new Request(request.url, { method: "GET" });

  try {
    let fullResponse = await caches.match(fullRequest, {
      ignoreSearch: true
    });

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
        await cache.put(fullRequest, fullResponse.clone());
      }
    }

    return await createRangeResponse(
      fullResponse,
      request.headers.get("Range")
    );
  } catch (error) {
    if (isSimulatorRequest(new URL(request.url))) {
      return simulatorOfflineResponse();
    }

    return new Response("Range resource unavailable offline", {
      status: 503
    });
  }
}

/* =========================================================
   FETCH HANDLER
   ========================================================= */

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (!isSameOrigin(url) && !isAllowedExternal(url)) return;

  /* ---------- إعادة محاولة المحاكي (معزولة) ---------- */
  if (
    isSameOrigin(url) &&
    isHtmlRequest(request) &&
    !isSimulatorRequest(url) &&
    !simFullyCached &&
    !simRetryInFlight &&
    simRetryCount < SIM_RETRY_MAX
  ) {
    event.waitUntil(
      tryCacheSimulatorOnce().catch(() => undefined)
    );
  }

  /* ---------- أولوية قصوى لطلبات navigate ---------- */
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  /* ---------- المعالجة العادية ---------- */

  if (isHtmlRequest(request)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isAllowedExternal(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (
    isSameOrigin(url) &&
    request.headers.has("Range") &&
    isImageOrMedia(url)
  ) {
    event.respondWith(handleRangeRequest(request));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request, event));
    return;
  }

  if (isImageOrMedia(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (isSameOrigin(url)) {
    event.respondWith(networkFirstResource(request));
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

  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

console.log(`[MARO SW] Loaded ${CACHE_VERSION}`);
