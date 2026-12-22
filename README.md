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

Bosh sahifa → fanni tanlang → tajribani oching. Har qadamdagi ko‘rsatma amaldan keyin yangilanadi. Belgini asbob ustidan nishonga sudrang yoki ustiga bosing. Boshqaruv panelidagi tugmalar bilan ham tajribani bajarish mumkin.

- Natriy va suv → himoya vositalarini tanlang → suvni o‘lchang → indikatorni tanlang → virtual asboblar bilan namunani ko‘chiring → pH o‘zgarishini taxmin qiling → reaksiya va ko‘rsatkichlarni kuzating. Faqat virtual modelda bajaring. Qiymatlar taxminiy.
- Titrlash → kislota va indikatorni qo‘shing → byuretkani to‘ldiring → ishqor qo‘shing → aralashtiring → pH ni o‘lchang. Ekvivalentlik nuqtasigacha har bir porsiyada sikl takrorlanadi.
- Om qonuni → simlarni ulang → kalitni yoping → birinchi o‘lchovni yozing → kuchlanishni o‘zgartiring → keyingi natijani yozing → zanjirni uzing. Modelda lampaning qarshiligi haroratga bog‘liq emas.
- Gaz bosimi → gaz kiriting → porshenni o‘rnating → hajmni kamaytiring → haroratni oshiring. Porshenni bevosita sudrash ham mumkin.
- Odam yuragi → qon oqimi tartibida to‘rtta kamerani toping → pulsni o‘zgartiring va ikki o‘lchovni solishtiring. EKG o‘quv modeli sifatida chiziladi.
- Qurbaqa → rasmda yoki harfli tugmalar bilan 4 qatlamdagi 11 tuzilmani toping. Yakunda barcha qatlamlarni erkin ko‘rib chiqish mumkin.
- Profil → Kuzatuv daftari → yakunlangan tajriba nomini tanlang. Har bir tajribaning oxirgi natijasi shu brauzerda qoladi.
- Natriy va suv → Imtihon → tajriba uchun 5 daqiqa → 5 savol → natija → PDF hisobot. Amaliyot 40%, test 60%.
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

Bosh sahifa tasvirlari, xona foni, yurak va qurbaqaning o‘quv tasvirlari ImageGen yordamida yaratilgan. Biologiya tasvirlari sxematik. `assets/bench.jpg` sahna yuklanayotganda ko‘rsatiladigan WebGL kadri.

## Tekshirish

Loyiha papkasida Node.js 22.12 yoki undan yangi versiya bilan oltita tajriba uchun sinovlarni ishga tushirish mumkin.

```bash
node --test tests/protocols.test.mjs
```
