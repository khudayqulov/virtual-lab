const prefix = 'virtual-lab-' + self.registration.scope + '-';
const version = prefix + '503526960fc7';
const files = [
  "./",
  "./assets/atlas.png",
  "./assets/bench.jpg",
  "./assets/explore.webp",
  "./assets/foley/click.wav",
  "./assets/foley/door.wav",
  "./assets/foley/glass.wav",
  "./assets/foley/lift.wav",
  "./assets/foley/place.wav",
  "./assets/foley/step1.wav",
  "./assets/foley/step2.wav",
  "./assets/foley/water.wav",
  "./assets/fonts/inter-cyrillic-wght-normal.woff2",
  "./assets/fonts/inter-latin-wght-normal.woff2",
  "./assets/fonts/jetbrains-mono-latin-wght-normal.woff2",
  "./assets/heart.webp",
  "./assets/icons.svg",
  "./assets/lab.png",
  "./assets/pbr/metal_diff.jpg",
  "./assets/pbr/metal_nor_gl.jpg",
  "./assets/pbr/metal_rough.jpg",
  "./assets/pbr/stone_diff.jpg",
  "./assets/pbr/stone_nor_gl.jpg",
  "./assets/pbr/stone_rough.jpg",
  "./assets/studio_small_08_1k.hdr",
  "./assets/subjects.webp",
  "./icon.svg",
  "./index.html",
  "./lib/jspdf.umd.min.js",
  "./lib/three.js",
  "./manifest.webmanifest",
  "./src/core/Activities.js",
  "./src/core/AudioEngine.js",
  "./src/core/ChemEngine.js",
  "./src/core/Circuit.js",
  "./src/core/Desk.js",
  "./src/core/Experiments.js",
  "./src/core/FreeMode.js",
  "./src/core/HandPour.js",
  "./src/core/Inventory.js",
  "./src/core/LabFoley.js",
  "./src/core/LabWalk.js",
  "./src/core/Mixture.js",
  "./src/core/PDFGenerator.js",
  "./src/core/Sandbox.js",
  "./src/core/Sink.js",
  "./src/core/Storage.js",
  "./src/core/WaterTap.js",
  "./src/core/Wiring.js",
  "./src/core/Workshop.js",
  "./src/graphics/Anatomy.js",
  "./src/graphics/Benches.js",
  "./src/graphics/DeskScene.js",
  "./src/graphics/Faucet.js",
  "./src/graphics/FlatDesk.js",
  "./src/graphics/Glassware.js",
  "./src/graphics/HandPour.js",
  "./src/graphics/InteriorMaps.js",
  "./src/graphics/LabGloves.js",
  "./src/graphics/LabInterior.js",
  "./src/graphics/Physics.js",
  "./src/graphics/Pupil.js",
  "./src/graphics/Renderer.js",
  "./src/graphics/RoomModels.js",
  "./src/graphics/RoomView.js",
  "./src/graphics/Sink.js",
  "./src/graphics/Specimens.js",
  "./src/graphics/Studio.js",
  "./src/i18n/index.js",
  "./src/i18n/ru.json",
  "./src/i18n/uz.json",
  "./src/main.js",
  "./src/styles/app.css",
  "./src/styles/explore.css",
  "./src/styles/rooms.css",
  "./src/ui/AppShell.js",
  "./src/ui/ControlPanel.js",
  "./src/ui/FreeLab.js",
  "./src/ui/Hands.js",
  "./src/ui/Home.js",
  "./src/ui/InfoPanel.js",
  "./src/ui/InstrumentView.js",
  "./src/ui/Laboratory.js",
  "./src/ui/PDFModal.js",
  "./src/ui/QuizModal.js",
  "./src/ui/RoomHands.js",
  "./src/ui/RoomPour.js",
  "./src/ui/RoomTap.js",
  "./src/ui/SinkControl.js",
  "./src/ui/TapControls.js",
  "./src/ui/TeacherPanel.js",
  "./src/ui/WalkLab.js",
  "./src/ui/WireBoard.js"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files.map(path => new Request(path, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const stale = (await caches.keys()).filter(name => name !== version && name.startsWith(prefix));
    await Promise.all(stale.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const response = await cache.match(request, { ignoreSearch: true });
    return response || fetch(request);
  })());
});
