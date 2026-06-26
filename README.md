# 🎓 Nebula Academy - Interactive VR Classroom

Nebula Academy adalah sebuah simulasi ruang kuliah virtual reality (VR) interaktif berbasis web (WebXR/WebVR) dengan tema futuristik cyberpunk. Pengguna dapat berjalan-jalan di dalam ruang kelas 3D, berinteraksi dengan dosen robot AI (**Profesor Nova**), memilih topik kuis, dan menjawab pertanyaan dengan mengetik langsung dari keyboard komputer Anda. 

Tekstur ketikan Anda akan muncul secara **real-time di layar 3D dalam game** (3D Mirroring) dan juga di overlay dialog 2D yang elegan (2D HUD).

---

## 🚀 Cara Mengakses & Menjalankan Program

Aplikasi ini bersifat **zero-dependency** (tidak memerlukan Node.js atau Python untuk dijalankan). Anda dapat membukanya dengan tiga cara berikut:

### Metode 1: Menggunakan PowerShell Server Helper (Direkomendasikan)
Cara ini sangat bagus karena memungkinkan Anda menghubungkan headset VR (seperti Oculus Quest) atau Handphone ke komputer Anda selama berada di jaringan Wi-Fi yang sama.
1. Buka folder proyek ini di Windows Explorer.
2. Klik kanan pada file **`run-server.ps1`** lalu pilih **Run with PowerShell**.
3. Server akan otomatis menyala di port `8080`.
4. Akses melalui browser PC Anda di:
   👉 **[http://localhost:8080/](http://localhost:8080/)**
5. Alamat IP lokal komputer Anda akan tertera pada konsol server. Ketik alamat IP tersebut di browser headset VR atau HP Anda untuk bermain dalam mode VR stereoskopis!

> [!TIP]
> Jika server gagal melakukan binding IP eksternal karena masalah hak akses Windows, server akan otomatis beralih ke mode `localhost-only` yang tetap aman digunakan di PC Anda. Jika ingin akses headset VR aktif, jalankan PowerShell sebagai **Administrator** saat membuka file tersebut.

### Metode 2: Langsung Membuka File (Offline Mode)
Karena proyek ini dibuat tanpa bundler JavaScript yang rumit, Anda bisa langsung membuka file tanpa server:
1. Masuk ke folder proyek.
2. Double-click pada file **`index.html`** untuk membukanya langsung di Google Chrome atau Microsoft Edge.
3. Aplikasi akan langsung berjalan.

---

## 🎮 Kontrol Game & Navigasi

* **Berjalan**: Gunakan tombol **W, A, S, D** pada keyboard untuk bergerak maju, kiri, mundur, dan kanan di dalam kelas. Kelas ini memiliki fitur pembatas kolisi (*collision boundaries*), sehingga Anda tidak akan bisa berjalan menembus tembok luar kelas, meja dosen, maupun meja siswa.
* **Melihat Sekeliling**: Geser **Mouse** untuk memutar kamera (look-controls).
* **Duduk & Berdiri**:
  * Untuk **duduk** di salah satu dari 6 kursi siswa, cukup dekatilah kursi tersebut, arahkan kursor ke arah alas duduk kursi, dan **Klik Kiri Mouse**. Kamera Anda akan otomatis terkunci ke posisi duduk menghadap ke arah Profesor Nova.
  * Untuk **berdiri kembali**, tekan tombol **SPACE** di keyboard fisik Anda. Kontrol berjalan WASD akan kembali aktif secara otomatis.
* **Interaksi & Tanya Bebas**: 
  1. Dekati Profesor Nova di meja dosen di depan kelas.
  2. Arahkan kursor ke tubuh robot dosen tersebut dan **Klik Kiri Mouse** atau tekan **E** untuk membuka panel interaksi dialog.
  3. **Tanya Bebas**: Ketik pertanyaan apa saja di luar mode kuis mengenai materi (contoh: *"apa itu AI?"*, *"berapa jarak planet merkurius?"*, *"apa fungsi javascript?"*). Profesor Nova akan merespons langsung dengan penjelasan typewriter serta animasi tubuh yang sesuai, yang juga dicerminkan pada tablet holografis 3D.
  4. **Kuis**: Klik salah satu materi yang tersedia di bagian bawah panel dialog untuk memulai kuis interaktif.
* **Mengetik**: Ketik langsung jawaban atau pertanyaan Anda dari keyboard fisik asli Anda ke dalam kotak input overlay yang muncul.

---

## 🔄 Alur Program (Program Flow)

Berikut adalah diagram alur logika dari aplikasi **Nebula Academy**:

```mermaid
graph TD
    A[Mulai: Splash Screen] -->|Klik 'Mulai Belajar'| B[Masuk Ruang Kelas 3D]
    B -->|Dekati Dosen & Klik / Tekan E| C[Status WELCOME: Profesor Nova Menyapa]
    C -->|Mulai Dialog| D[Status TOPICS: Muncul Opsi Pilihan Materi]
    D -->|Pilih Materi| E[Status QUESTION: Pertanyaan 1 Dimulai]
    E -->|Ketik Jawaban & Submit| F[Status FEEDBACK: Benar / Salah]
    F -->|Klik Lanjut| G{Apakah Pertanyaan Terakhir?}
    G -->|Belum| H[Naikkan Index Pertanyaan] --> E
    G -->|Ya| I[Status END: Tampilkan Hasil Akhir & Skor]
    I -->|Pilih Ulang Topik| E
    I -->|Pilih Ganti Materi| D
```

### Detil Langkah Alur:
1. **Splash Screen**: Halaman pemuatan awal bernuansa nebula ruang angkasa. Menunggu klik pengguna untuk memicu *AudioContext* agar efek suara sci-fi bisa dimainkan secara dinamis.
2. **Ruang Kelas 3D**: Player dimasukkan ke dalam ruang kelas futuristik berlantai grid neon dengan meja-kursi kuliah, papan tulis hologram, dan robot guru.
3. **Welcome State**: Profesor Nova menyapa dan menyambut player dengan teks bergaya mesin tik (*typewriter effect*), diiringi dengan gestur tangan robot yang bergerak aktif menyapa.
4. **Topic Selection**: Menampilkan 3 pilihan bidang materi: **AI & Robotics**, **Space & Universe**, dan **Web Development**.
5. **Question Loop**: Dosen memberikan pertanyaan secara acak sesuai topik. Kotak input ketik muncul pada overlay, dan apa yang diketik oleh player di keyboard secara instan diproyeksikan ke dalam tablet melayang 3D di samping dosen.
6. **Feedback State**: Sistem mengecek kecocokan jawaban. Jika benar, mata robot berwarna **Hijau** disertai bunyi chime sukses. Jika salah, mata robot berubah **Merah muda** dengan suara buzz dan memberikan petunjuk/jawaban yang benar.
7. **End State**: Skor akhir ditampilkan di papan tulis besar 3D dan overlay dialog. Player dapat mengulangi materi yang sama atau berganti materi baru.

---

## 📂 Penjelasan Struktur File Proyek

* **`index.html`**: Menyusun seluruh elemen 3D A-Frame (papan tulis, pencahayaan, langit, meja, dan model primitif robot guru) serta elemen HUD overlay HTML (splash screen, skor bar, dialog pop up).
* **`src/style.css`**: Memberikan estetika modern bertema cyberpunk, efek blur transparan (*glassmorphism*), dan animasi berkedip pada elemen teks.
* **`src/classroom.js`**: Berisi modul komponen A-Frame:
  * `interactable-teacher`: Menghitung jarak player ke dosen, mendeteksi bidikan kursor, dan meluncurkan event interaksi. Memiliki prioritas lebih tinggi dari `sit-trigger` sehingga interaksi dosen tidak tumpang tindih dengan kursi.
  * `robot-animations`: Mengatur pergerakan dinamis bagian kepala, tubuh (efek bernapas), dan tangan robot sesuai status emosinya.
  * `floating-hologram` & `neon-flicker`: Memberikan efek melayang pada papan tulis/tablet dan kelap-kelip realistis pada lampu neon ruangan.
  * `room-boundaries`: Sistem kolisi AABB yang mencegah player menembus tembok, meja dosen, meja siswa, dan rak buku.
  * `sit-trigger`: Memungkinkan player duduk di salah satu dari 6 kursi siswa. Saat duduk, WASD dinonaktifkan, kamera dikunci ke posisi duduk (menghadap ke dosen), dan overlay toast muncul menunjukkan cara berdiri (SPACE). Posisi kamera dipaksa secara kontinu agar tidak ada drift dari kontrol look-around.
* **`src/main.js`**: Otak dari seluruh logika game, bank data soal kuis, evaluasi teks jawaban, serta pembuat efek suara sci-fi menggunakan synthesizer Web Audio API lokal.
