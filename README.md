# SiswaOS: Portal Pengurusan Pelajar Universiti

**Kursus:** IMS566 Advanced Web Design Development and Content Management
**Institusi:** Universiti Teknologi MARA (UiTM) Kampus Puncak Perdana
**Pembangun:** Muhammad Iman Irfan Bin Faizu Rahman (`@kemannz`)

## Tajuk dan Deskripsi Projek

**SiswaOS** ialah prototaip aplikasi web untuk pelajar universiti. Ia menghimpunkan jadual kelas, tugasan, gred, perbelanjaan dan masa fokus di satu tempat, dan menyusunnya mengikut **minggu semester**. Reka bentuknya bertema "Editorial Akademik" dengan navigasi *Dynamic Island*, mod cerah/gelap, dan dua bahasa (Bahasa Melayu dan English).

Tiada pangkalan data. Semua data disimpan dalam `localStorage` pelayar, berasingan bagi setiap pengguna. Pengesahan log masuk adalah simulasi untuk tujuan projek.

## Ciri-Ciri (Features Included)

| Halaman | Fail | Fungsi |
|---|---|---|
| Log Masuk / Daftar | `index.html` | Log masuk, daftar akaun, mod tetamu, akaun demo, mesej ralat |
| Hari Ini (Dashboard) | `dashboard.html` | Laluan Semester, kad ringkasan, jangkaan tempoh baki wang, carta mata gred dan status tugasan |
| Jadual | `jadual.html` | Jadual kelas (grid), carian, tapisan, susunan, 3 gaya, nisbah 16:9 / 9:16, muat turun |
| Tugasan | `tugasan.html` | Senarai tugasan dikumpul ikut minggu, status, kategori, carian, susunan |
| Gred | `cgpa.html` | Jadual gred, GPA semasa, CGPA daripada result semester lepas (per semester atau terkumpul), carta trend GPA, kiraan sasaran, carian dan tapisan |
| Tabung | `bajet.html` | Rekod pendapatan dan belanja, carta ringkasan, penyata dan resit PDF |
| Fokus | `fokus.html` | Pemasa Pomodoro merentas halaman, nota auto-simpan, pemain Spotify |

Ciri tambahan: Kad Matrik Digital, laporan *Admin Report* dan *Security Check* (PDF), butiran pengajian, dan kalendar UiTM 2026/2027 (Kumpulan A dan B) yang mengisi tarikh cuti serta peperiksaan secara automatik. Laporan PDF dalam English.

## Arahan Menguji Log Masuk (Instructions to Test Login)

1. Buka `index.html` menggunakan **Google Chrome** (perlu sambungan internet untuk pustaka CDN).
2. Klik **Fill Demo / Isi Demo**, atau taip:
   - E-mel: `student@uitm.edu.my`
   - Kata laluan: `siswa123`
3. Klik **Sign In Now / Log Masuk Sekarang**. Akaun demo diisi dengan **data contoh (rekaan)** supaya carta dan senarai boleh terus dilihat.
4. Ujian ralat: masukkan kata laluan salah dan mesej ralat akan dipaparkan.
5. Pilihan lain: daftar akaun baharu, atau **Continue as Guest** (ruang kerja kosong).

Untuk kembalikan data contoh asal, padam data laman (*Clear site data*) dalam Chrome dan log masuk semula.

## Rangka Kerja dan Pustaka (Frameworks / Libraries)

- **HTML5, CSS3, JavaScript (ES6+)**
- **Tailwind CSS 3.4.17** (Play CDN)
- **Chart.js 4.4.1**: carta bar dan doughnut
- **jsPDF 2.5.1**: penjanaan PDF
- **Phosphor Icons 2.1.1**: ikon
- **Google Fonts**: Fraunces dan Inter

## Struktur Fail

| Fail | Peranan |
|---|---|
| `app.js` | Logik utama: akaun, simpanan data, PDF, pemasa, Spotify |
| `calendar.js` | Kalendar UiTM dan pengiraan minggu semester |
| `onboarding.js` | Borang butiran pengajian |
| `i18n.js` | Terjemahan Bahasa Melayu |
| `grades.js` | CGPA, result semester lepas, carta trend dan sasaran |
| `island.js` | Navigasi Dynamic Island |
| `demo.js` | Data contoh akaun demo |
| `theme.js`, `theme.css` | Tema warna, fon dan gaya |
| `login.html` | Mengalihkan ke `index.html` |

## Nota Kalendar

Tarikh UiTM diambil daripada [laman kalendar akademik HEA UiTM](https://hea.uitm.edu.my/index.php/calendars/academic-calendar) (disemak 5 Disember 2026). Tarikh mungkin dipinda atau berbeza mengikut cawangan, jadi sahkan dengan dokumen rasmi.
