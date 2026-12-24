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

## Fanlar bo‘yicha erkin laboratoriyalar

Bosh sahifa → fan kartasi ostidagi **Erkin laboratoriya** → **Tajribani boshlash**. Katalogdan ham kirish mumkin. Tayyor tajribani tanlash yoki unga baho olish shart emas.

- [Kimyo](https://khudayqulov.github.io/virtual-lab/#/free?subject=chem) javonida 20 xil buyum bor. Bir nechta idish oling, miqdorni sozlang, moddani idish ustiga sudrang. Suyuqlikni pipetka bilan tortib oling yoki idishlar orasida quying. Tayoqcha bilan aralashtiring. Filtrni qabul qiluvchi idishga o‘rnating. Filtr bilan quyishda erimagan qoldiq boshlang‘ich idish hisobida qoladi.
- [Fizika](https://khudayqulov.github.io/virtual-lab/#/free?subject=phys) javonida 15 xil buyum bor. **Sim** ikki mustaqil uchga ega. Batareya va lampochkani joylashtirib, ikkita sim bilan to‘liq halqa hosil qiling. Bir stolda bir nechta zanjir, mayatnik, prujina va gazli porshen bilan ishlash mumkin.
- [Biologiya](https://khudayqulov.github.io/virtual-lab/#/free?subject=bio) javonida 11 xil buyum bor. Yorug‘likni barg va ko‘zga, jismoniy yuklamani yurak va o‘pkaga qo‘llang. Namlik va haroratning bargga ta’sirini solishtiring. Qurbaqa modelida qatlamni tanlang. Lupa bilan tasvirni kattalashtiring.

### 3D xonada yurish va buyum olish

1. Polga bosing yoki **W A S D** bilan yuring. Telefonda pastki chapdagi joystikni torting. Ekranni surib atrofga qarang. **← →** bilan buriling, **E** bilan markazdagi nishonga ta’sir qiling. **Esc** yurishni to‘xtatadi.
2. **Javon** belgisiga tegsangiz, o‘quvchi stolni aylanib javon oldiga boradi. Eshikni bosing yoki dastasini yon tomonga suring. Buyumga tegsangiz, virtual qo‘l uni oladi. Bir safarda bitta buyum tashiladi. **Qaytarish** uni joyiga qaytaradi.
3. **Ish stoli** belgisiga teging yoki o‘zingiz yuring. Stol yuzasidagi bo‘sh joyni tanlang. Xuddi shu usulda javondan qo‘shimcha buyumlar olib keling.
4. **Stolda ishlash** orqali asboblar bilan yaqindan ishlang. **3D xona** orqali xonaga qayting. Shu sahifada stol bilan xona o‘rtasida o‘tganingizda asboblar, suyuqliklar va simlar saqlanadi.
5. Yuqoridagi karnay ovozni boshqaradi. Qadamlar, eshiklar, buyumlarni olish va qo‘yish, suv, sim va kalit tovushlari lokal WAV fayllaridan ijro etiladi. WebGL 2 ishlamasa, tajribani ikki o‘lchamli stol ko‘rinishida bajarish mumkin.

### Sichqoncha yoki barmoq bilan boshqarish

1. To‘la idishni yoki javondagi shishani ushlab, ikkinchi idish ustiga olib boring. Nishon nomi va hajm ko‘rinadi.
2. Qo‘yib yubormasdan yuqoriga surib eging. Egilish va idishdagi suv sathiga qarab oqim o‘zgaradi. Sichqoncha g‘ildiragi bilan ham egish mumkin.
3. Pastga surib idishni tiklang. Yana egsangiz quyish davom etadi. Qo‘yib yuborsangiz amaldagi hajm saqlanadi. Idish to‘lganda yoki manba bo‘shaganda oqim to‘xtaydi. **Ortga** butun harakatni bekor qiladi.
4. Bo‘sh pipetkani suyuqlik ustiga olib borib yuqoriga suring. Keyin boshqa idish ustida shu harakat bilan tomizing. Tuz, shakar va qum grammda o‘lchanadi. O‘lchov asbobini mos buyumga yaqinlashtirsangiz natija ko‘rinadi.
5. Toza suvni rakovina ustida xuddi shu usulda to‘king. Bo‘sh idishni kran ostiga qo‘yib, ushlagan holda aylana chizib chaying.

**Elektr zanjiri**

1. Stolga bitta batareya va ikkita lampochka qo‘ying. Simni javondan oling yoki bir kontaktdan boshqasiga torting. Bir kontaktga bir nechta sim ulash mumkin. Kontakt yonidagi raqam shu joydagi simlar sonini ko‘rsatadi.
2. **Ketma-ket ulash** uchun batareyaning **+** qutbidan birinchi lampochkaga, birinchi lampochkaning ikkinchi kontaktidan ikkinchi lampochkaga, undan **−** qutbga sim torting.
3. **Parallel ulash** uchun har bir lampochkaning bir kontaktini **+** ga, qolganini **−** ga ulang. Rangli simni bir uchiga yaqin joydan ushlab boshqa kontaktga yoki bo‘sh joyga torting. Simlar ustma-ust tushsa, kontaktga teging va kerakli simni ro‘yxatdan tortib oling.
4. Har ikki holatda bitta lampochkaning simini ajrating. Qaysi ulanishda ikkinchi lampochka yonib qoladi? Ampermetrni o‘lchanadigan tarmoqqa ketma-ket ulang. Voltmetrni kerakli lampochkaga olib boring.

**6 V batareya va ikkita 12 Ω lampochka uchun kutiladigan natija**

| Ulanish | Umumiy qarshilik | Batareya toki | Har bir lampochkadagi kuchlanish | Har bir lampochka quvvati |
|---|---|---|---|---|
| Ketma-ket | 24 Ω | 0,25 A | 3 V | 0,75 W |
| Parallel | 6 Ω | 1 A | 6 V | 3 W |

Lampochka yonidagi W qiymati elektr quvvatini bildiradi. Quvvat oshishi bilan lampochka yorqinroq ko‘rinadi. Modelda lampochka qarshiligi o‘zgarmas, simlar va yopiq kalitlar qarshiligi nol deb olinadi. Yorqinlik taqqoslash uchun ko‘rsatiladi. Qisqa tutashuvda virtual himoya zararlangan zanjirni uzadi. Haqiqiy batareyaning qutblarini bevosita tutashtirmang.

**Mexanika va gazlar**

Yukni mayatnik yoki prujina ustiga olib boring. Sekundomerni shtativga olib borib, yukni tortib qo‘yib yuboring. Yukni yechish uchun uning nomidan ushlab bo‘sh joyga torting. Chizg‘ichni shtativga, manometr va termostatni porshenga olib boring. Porshenni yoki termostatni tik yo‘nalishda surib, bosim o‘zgarishini kuzating.

**Biologiya**

Lupani namuna ustida yurgizing. Datchikni yurak yoki o‘pka ustiga olib borib, puls yoki nafas grafigini kuzating. Jismoniy yuklama asbobini modelga biriktirib, asbob yuzasini yuqoriga yoki pastga torting. Xuddi shu usulda yoritgich, iqlim kamerasi, lupa va qurbaqa qatlamlarini sozlang. Suv shishasini barg ustida egib, namlikni o‘zgartiring. Asbobni boshqa modelga ko‘chirsangiz, avvalgi namunaning oxirgi qiymati taqqoslash uchun saqlanadi.

Fizika va biologiyada asbobni nomidan ushlab ko‘chiring yoki javonga qaytaring. Simni qaytarish uchun uchini javonga torting. Klaviatura bilan kontaktni tanlash uchun **Tab**, ulash uchun har bir kontaktda **Enter** ni bosing. Kontaktda **Enter** ni ikki marta bosing. Bitta sim bo‘lsa, uning uchi ajraladi. Bir nechta bo‘lsa, ro‘yxatdan simni tanlab, **Enter** ni ikki marta bosing.

**Suv krani**. Kimyo laboratoriyasida stakan, menzurka yoki probirkani rakovinaga sudrang. Bo‘sh stol yonidagi **Stakan qo‘yish** tugmasi ham ishlaydi. **Suvni ochish** → kerakli hajmda **Suvni yopish** → **Olish**. Kran idish to‘lganda avtomatik yopiladi. Yana suv qo‘shish uchun yarim to‘lgan idishni kran ostiga qaytaring. **Ortga** suv quyishni bitta amal sifatida bekor qiladi. Javonda **Suv** shishasi ham bor. Paneldagi tugma bilan quysangiz, tanlangan porsiya idishdagi bo‘sh joyga sig‘ishi kerak.

**Rakovina**. Stoldagi idishni kran tagiga sudrang yoki **Rakovinaga** tugmasini bosing. Kranni yoping. **To‘kish** → **Yuvish** → **Olish**. Tugmalarni bosish yoki ushlab surish mumkin. Yuvishda idishga ozroq suv quyiladi, idish chayiladi va suv to‘kiladi. Idishni olmasdan ham yana suv to‘ldirish mumkin. Filtr o‘rnatilgan bo‘lsa, avval uni olib tashlang. Faqat toza suv rakovinaga oqadi. Aralashmalar uchun **Chiqindiga** amalini tanlang.

Suv ishlatiladigan tayyor mashqlarning erkin rejimida avval himoya vositalarini tanlang. Eritmani suyultirishda silindrni, filtrlash va «Natriy va suv» mashqlarida stakanni kran ostiga qo‘ying. Kran mashq uchun belgilangan hajmda yopiladi. Suvga boshqa modda qo‘shishdan oldin uni to‘kib, idishni chayib, o‘lchovni qayta bajarish mumkin.

Javondan bir buyumning bir nechta nusxasini olish mumkin. Har bir nusxaning raqami, parametrlari va joyi alohida. Telefonda javon ichida yuqoriga yoki pastga suring yoki pastdagi strelkalardan foydalaning. Qo‘shimcha boshqaruv stol ostida joylashgan. **Ortga** oxirgi amalni bekor qiladi. **Tozalash** faqat joriy stolni bo‘shatadi. Boshqa fanga o‘tib qaytganda stol sahifa qayta yuklanguncha saqlanadi.

**Natijani yozish** → **Daftar**. Har bir fan bo‘yicha oxirgi 40 ta yozuv joriy profil uchun shu brauzerda saqlanadi. Mehmon rejimida bir brauzerdagi mehmonlar umumiy daftardan foydalanadi.

Hisoblar soddalashtirilgan o‘quv modellariga asoslangan. Kimyoda hajmlar qo‘shiladi, suyuqlik zichligi 1 g/ml deb olinadi. pH suyultirilgan kuchli kislota va ishqor uchun 25 °C dagi yaqinlashuv bilan aniqlanadi. Elektrda ketma-ket, parallel va aralash o‘zgarmas tok zanjirlari, mexanikada kichik tebranishlar, gaz uchun ideal gaz tenglamasi ishlatiladi. Biologik ko‘rsatkichlar taxminiy. Javondagi buyumlarning faqat modelga kiritilgan birikmalari natija beradi. WebGL 2 ishlamasa, erkin laboratoriya soddalashtirilgan 2D ko‘rinishga o‘tadi.

## Tayyor tajribalarni boshqarish

Bosh sahifa → fanni tanlang → tajribani oching → rejimni tanlang → **Tajribani boshlash**. Tugma bosilguncha vaqt hisoblanmaydi.

- **Bosqichma-bosqich** rejimida har bir amalni bajaring. Asbob belgisini bosing, harakatlanuvchi belgini nishonga sudrang yoki boshqaruv panelidan foydalaning. Natijani taxmin qiling, o‘lchang va yozing. Oxirgi qadamdan so‘ng erkin rejim ochiladi.
- **Erkin tajriba** rejimida mavjud asboblarni o‘zingiz tanlang. Kerakli qismlar ulangach yoki idish tayyorlangach tegishli amallar ochiladi. Kimyoda avval himoya vositalarini tanlang. Mashq davomida erkin rejimga o‘tish mumkin. Tugallanmagan mashq bajarilgan deb belgilanmaydi.
- **Yangi sinov** ish joyini yangilaydi va shu mashg‘ulotdagi o‘lchovlarni saqlaydi. Oddiy qayta boshlash tugmasi rejim tanlashga qaytaradi.

## Tayyor tajribadagi erkin ish stoli

Erkin tajribani bevosita boshlaganda stol bo‘sh bo‘ladi. Asboblar panelidan kerakli buyumni sichqoncha yoki barmoq bilan stolga sudrang. Bir marta bosish uni bo‘sh joyga qo‘yadi. Buyumni yana ushlab suring. Asbobning stol ustidagi joyini almashtirish uning tarkibini saqlaydi. Yo‘riqnomadan erkin rejimga o‘tganda jihozlar va o‘lchovlar qoladi.

- Asbobni mos idish yoki model ustiga olib boring. Amal nomi chiqqanda qo‘yib yuboring. Asboblarni paneldan tanlab ham ishlatish mumkin.
- Porsiya ko‘rsatkichi bor amallarda asbobni idish ustida ushlab, yuqoriga suring. Mashqdagi o‘lchov qadamiga mos miqdor ko‘rinadi. Kerakli qiymatda qo‘yib yuboring. Suyultirish mashqida silindrdagi suvning faqat bir qismini ishlatishingiz mumkin.
- Aralashtirish uchun tayoqcha bilan idish ichida aylana chizing. Ko‘rsatkich 100% ga yetganda qo‘yib yuboring. Har bir tajriba o‘z asboblari va moddalariga ega.
- Shtativdagi mayatnik sharchasini chetga tortib qo‘yib yuboring. Prujinadagi yukni stolga tortib yeching. Elektr zanjirini uzgach, simni tortib ajrating.
- Sensorli ekran yoki sichqonchada sudrash imkoni bo‘lmasa, asboblarni bosib joylashtiring va boshqaruv panelidagi amallardan foydalaning.

## 12 ta tajriba

### Kimyo

- Natriy va suv → himoya vositalarini tanlang → suvni o‘lchang → indikatorni tanlang → virtual asboblar bilan namunani ko‘chiring → pH o‘zgarishini taxmin qiling → reaksiya va ko‘rsatkichlarni kuzating. Faqat virtual modelda bajaring. Qiymatlar taxminiy.
- Titrlash → kislota va indikatorni qo‘shing → byuretkani to‘ldiring → ishqor qo‘shing → aralashtiring → pH ni o‘lchang. Ekvivalentlik nuqtasigacha har bir porsiyada sikl takrorlanadi.
- Eritmani suyultirish → namunani o‘lchang → stakanga o‘tkazing → boshlang‘ich natijani yozing → suvni o‘lchab qo‘shing → aralashtiring va konsentratsiyani solishtiring.
- Qum va suvni ajratish → aralashmani tayyorlang → voronka va filtrni joylang → aralashmani quying → filtratni yig‘ing. Modelda qum donalari o‘lchami 100–500 µm oralig‘ida bir tekis taqsimlangan.

### Fizika

- Om qonuni → simlarni ulang → kalitni yoping → birinchi o‘lchovni yozing → kuchlanishni o‘zgartiring → keyingi natijani yozing → zanjirni uzing. Modelda lampaning qarshiligi haroratga bog‘liq emas.
- Gaz bosimi → gaz kiriting → porshenni o‘rnating → hajmni kamaytiring → haroratni oshiring. Porshenni bevosita sudrash ham mumkin.
- Matematik mayatnik → ipni mahkamlang → yukni osing → tortib qo‘yib yuboring → to‘liq tebranishdan so‘ng sekundomerni to‘xtating → boshqa uzunlikda takrorlang. Erkin rejimda gravitatsiyani ham o‘zgartiring.
- Prujina va Guk qonuni → prujinani o‘rnating → shkalani nolga sozlang → har bir yukni alohida osib, cho‘zilishni o‘lchang va yukni yeching.

### Biologiya

- Odam yuragi → qon oqimi tartibida to‘rtta kamerani toping → pulsni o‘zgartiring va ikki o‘lchovni solishtiring. EKG o‘quv modeli sifatida chiziladi.
- Qurbaqa → rasmda yoki harfli tugmalar bilan 4 qatlamdagi 11 tuzilmani toping. Yakunda barcha qatlamlarni erkin ko‘rib chiqish mumkin.
- Nafas olish modeli → nay, sharlar va membranani o‘rnating → nafas olish va chiqarishdagi hajm farqini solishtiring. Erkin rejimda havo sizishini tekshiring.
- Ko‘z qorachig‘i refleksi → shkalani qo‘ying → diametrni yozing → virtual chiroqni sozlang, yoqing va o‘chiring → o‘lchovlarni solishtiring. Bu soddalashtirilgan o‘quv modeli.

## Qo‘shimcha imkoniyatlar

- Profil → Kuzatuv daftari → yakunlangan tajriba nomini tanlang. Har bir tajribaning oxirgi natijasi shu brauzerda qoladi.
- Natriy va suv → Imtihon → tajriba uchun 5 daqiqa → 5 savol → natija → PDF hisobot. Amaliyot 40%, test 60%.
- 3D sahnani sichqoncha yoki barmoq bilan buring. Kamera tugmasi PNG rasmni saqlaydi.
- Nafas olish modeli 3D sahnada, yurak, qurbaqa va ko‘z interaktiv 2D o‘quv tasvirlarida berilgan.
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

Loyiha papkasida Node.js 22.12 yoki undan yangi versiya bilan uchta erkin laboratoriya va 12 ta tayyor tajriba uchun sinovlarni ishga tushirish mumkin.

```bash
node --test tests/*.mjs
```
