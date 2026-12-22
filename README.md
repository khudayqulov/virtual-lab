# VirtualLab

## Ishga tushirish

ZIP arxivni oching → `virtual-lab` papkasida terminal oching → quyidagi buyruqni bajaring.

Windows

```powershell
py -3 -m http.server 8000 --bind 127.0.0.1
```

WSL, Linux yoki macOS

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Chrome, Edge yoki Firefox → manzil satri → http://127.0.0.1:8000/

Python 3 va WebGL 2 ishlaydigan brauzer kerak. Server ES modullar va lokal resurslarni HTTP orqali yuklaydi. Birinchi to‘liq yuklanishdan keyin Service Worker fayllarni shu manzilda oflayn ishlatish uchun keshlaydi. ZIP ichida barcha kutubxonalar mavjud.

## Boshqaruv

- Natriy va suv → parametrlarni tanlang → himoya vositalarini tekshiring → natriyni kesing → pinset bilan oling → suvga tashlang. Virtual modelda qiymatlar taxminiy. Reaksiya shartlari laboratoriya xavfsizligi me’yori sifatida ishlatilmaydi.
- Imtihon → tajriba uchun 5 daqiqa → 5 savol → natija → PDF hisobot. Amaliyot 40%, test 60%.
- 3D sahnani sichqoncha yoki barmoq bilan buring. Kamera tugmasi PNG rasmni saqlaydi.
- Katalog → titrlash, Om qonuni, gaz bosimi, yurak yoki qurbaqa anatomiyasi. Biologiya bo‘limida interaktiv 2D o‘quv tasvirlari qo‘llangan.
- O‘qituvchi → demo kabinet → vazifa yarating → jadvaldagi kodni bosing. Sinov havolasi http://127.0.0.1:8000/#/join/DEMO01

Profil, o‘qituvchi vazifalari va natijalar shu brauzerning localStorage xotirasida turadi. O‘qituvchi rejimi lokal namoyish uchun. Qurilmalararo sinxronlash va server avtorizatsiyasi yo‘q.

## Resurslar

Three.js r180, Lucide, Inter, JetBrains Mono va jsPDF lokal nusxalari `lib` va `assets` ichida. Three.js modullari va postprocessing qo‘shimchalari bitta ES moduliga yig‘ilgan. Sahna kodi `src/graphics`, tajriba formulalari `src/core` ichida.

Poly Haven CC0 resurslari

- [Studio Small 08](https://polyhaven.com/a/studio_small_08) · 1K HDR
- [Smooth Concrete Floor](https://polyhaven.com/a/smooth_concrete_floor) · stol
- [Metal Plate](https://polyhaven.com/a/metal_plate) · asboblar

Xona foni va qurbaqaning to‘rt qatlamli o‘quv tasviri ImageGen yordamida yaratilgan. `assets/bench.jpg` sahna yuklanayotganda ko‘rsatiladigan WebGL kadri.
