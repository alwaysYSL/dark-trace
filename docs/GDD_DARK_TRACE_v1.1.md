# GAME DESIGN DOCUMENT — DARK TRACE

**Concept GDD v1.1** · Mobile · Single Player · Mission Based

> **Perubahan dari v1.0**
> - Bagian 18: kelima keputusan desain sudah dikunci.
> - Kamera dan visual diganti menjadi **top-down datar 2D**, mengikuti referensi gaya Bullet Echo (Bagian 3).
> - Skema kontrol detail ditambahkan (Bagian 4.3).
> - Aturan "tertangkap" dan checkpoint ditambahkan (Bagian 5.3).
> - Teknologi diganti dari Unity ke **web stack (TypeScript + Phaser 4)** karena seluruh pengembangan dilakukan di Kiro Web (Bagian 15).
> - Art direction berwarna pudar (Bagian 3.4), Trace System baru (Bagian 3.5), dan strategi aset visual (Bagian 15.5).
> - Roadmap dan MVP disesuaikan (Bagian 16–17).
> - Bagian 19 baru: pertanyaan terbuka.
>
> Penanda status: **[DIKUNCI]** = sudah diputuskan. **[USULAN]** = rekomendasi yang belum dikonfirmasi.

---

## DARK TRACE

**Tactical Stealth Survival**

*See the danger. Hear the footsteps. Plan your escape.*

DARK TRACE adalah game mobile top-down tactical stealth survival. Pemain berperan sebagai penyintas yang menjalankan berbagai misi di lokasi berbahaya, menghadapi musuh manusia, mencari persediaan, menghindari deteksi, mengalihkan perhatian penjaga, dan menyelesaikan objektif tanpa harus bertarung.

Game ini mengadopsi beberapa prinsip desain Bullet Echo: kamera top-down, limited visibility, pembacaan situasi melalui informasi visual, dan kontrol mobile yang sederhana. Gaya visualnya juga terinspirasi Bullet Echo (lihat Bagian 3.4).

Namun, identitas gameplay DARK TRACE sepenuhnya berfokus pada stealth, eksplorasi, dan survival.

---

## 1. GAME OVERVIEW

### 1.1 Informasi dasar

| Elemen | Deskripsi |
|---|---|
| Nama | DARK TRACE |
| Genre | Tactical Stealth Survival |
| Platform | Android / iOS (prototipe dimainkan di browser ponsel) |
| Mode | Single Player **[DIKUNCI]** |
| Kamera | Top-down penuh (90°), datar, tidak berputar **[DIKUNCI]** |
| Orientasi | Landscape **[DIKUNCI]** |
| Visual | Stylized 2D top-down, flat, berwarna pudar/muted untuk kesan tegang (terinspirasi Bullet Echo) **[DIKUNCI]** |
| Struktur | Mission-based |
| Tema | Modern survival, suspense |
| Target sesi | 5–12 menit per misi |
| Kontrol | Floating joystick + tombol aksi kontekstual (Bagian 4.3) |
| Teknologi | TypeScript + Phaser 4 (web), dibungkus Capacitor untuk Android/iOS **[DIKUNCI]** |

### 1.2 Pilar utama gameplay

1. **Tactical Awareness**: Pemain harus memahami lingkungan, posisi penjaga, jalur patroli, dan sumber suara.
2. **Stealth & Evasion**: Menghindari penglihatan musuh, bersembunyi, menyelinap, dan mencari jalur alternatif.
3. **Resource Management**: Mengelola baterai, obat, stamina, kapasitas inventori, dan alat pengalih perhatian.
4. **Environmental Interaction**: Memanfaatkan benda, pintu, panel listrik, dan lingkungan untuk menciptakan peluang.
5. **Mission Completion**: Menyelesaikan objektif, mengumpulkan informasi, dan keluar hidup-hidup.

---

## 2. GAMEPLAY CORE LOOP

Gameplay utama harus sederhana untuk dipahami, tetapi memiliki banyak kemungkinan strategi.

**Core Gameplay Loop**

1. **Pilih Misi**: Tentukan karakter dan perlengkapan.
2. **Masuki Area**: Amati lingkungan dan ancaman.
3. **Eksplorasi & Stealth**: Menyelinap, looting, dan menghindari penjaga.
4. **Selesaikan Objektif**: Cari item penting dan akses area baru.
5. **Ekstraksi**: Temukan jalan keluar.
6. **Hasil Misi & Progression**: Reward, XP, dan unlockable.

Hal yang harus dipertahankan: pemain selalu bebas memilih pendekatan.

Misalnya, ada tiga cara untuk melewati penjaga:
- Menunggu sampai penjaga berpatroli menjauh.
- Melempar benda untuk mengalihkan perhatiannya.
- Mencari jalur alternatif melalui ruangan lain.

Tidak ada satu solusi wajib untuk setiap situasi.

---

## 3. CAMERA & VISUAL SYSTEM

Ini salah satu elemen terpenting karena menjadi identitas visual game.

### 3.1 Kamera [DIKUNCI]

- **Top-down penuh (90°), proyeksi datar (orthographic / 2D).** Tidak ada kemiringan atau perspektif, sama seperti Bullet Echo.
- Kamera mengikuti karakter dengan sedikit smoothing.
- Kamera **tidak** berputar mengikuti arah karakter. Utara selalu di atas, sehingga pemain bisa mengingat layout.
- Karakter berada di sekitar tengah layar, dengan *look-ahead* kecil (±1–1,5 m) ke arah gerak.
- Lebar horizontal area pandang dikunci, sehingga ponsel 20:9 dan tablet 4:3 melihat area yang kurang lebih sama.
- **Skala kamera dan ruangan (dari review mockup v1 dan v2, disamakan dengan referensi Bullet Echo):** semua ukuran memakai satuan **C = lebar karakter** (termasuk lengan). Skalanya sengaja tidak realistis: karakter dibuat relatif besar, ruangan relatif kecil.

| Elemen | Ukuran | Di mockup v3 |
|---|---|---|
| Karakter di layar | ±9% lebar layar | 64 unit → ±112 px pada layar 1280 px (zoom 1,75) |
| Lebar area pandang | ±11,4 C | 731 unit |
| Tinggi area pandang (16:9) | ±6,4 C | 411 unit |
| Koridor | ±2 C | 120 unit |
| Ruangan kecil–sedang | 5–6 C | 320–360 unit |
| Pintu | ±1,3 C | 80 unit |
| Tebal dinding | ±0,35 C | 22 unit |
| Radius cahaya dekat | ±0,85 C dari pusat karakter | 55 unit |
| Kerucut senter | sudut ±15°, jangkauan ±6 C | 0,26 rad, 380 unit |
| Furnitur | sofa 3 dudukan ±2,7 C, kasur ±2,2 × 2,8 C | – |

Nilai final ditentukan saat playtest di ponsel.
- Zoom dinamis (misalnya sedikit zoom out saat Pursuit) masuk ke polish, bukan sistem inti.

Catatan: pada kamera 90° datar, dinding tidak punya tinggi visual dan tidak menutupi karakter. Fitur "objek menjadi transparan saat menghalangi karakter" dari v1.0 **tidak diperlukan lagi**.

### 3.2 Limited Visibility System [DIKUNCI]

Ada tiga zona visual:

| Zona | Kondisi | Tampilan |
|---|---|---|
| **Visible** | Area yang sedang terlihat pemain | Terang dan berwarna penuh. Musuh terlihat |
| **Explored** | Area yang pernah dilihat | Gelap/desaturasi. Layout dan furnitur terlihat, **musuh tidak** |
| **Unknown** | Area yang belum ditemukan | Hitam |

Area Visible terbentuk dari dua sumber:
- **Radius dekat**: lingkaran tipis di sekitar karakter (±0,85 C dari pusat karakter, lihat tabel skala di Bagian 3.1), selalu aktif, bahkan dalam gelap.
- **Kerucut senter**: sempit (±15°) dan panjang (±6 C) ke arah hadap karakter.

Kedua sumber terhalang dinding (dihitung dengan *visibility polygon*, lihat Bagian 15).

Mekanisme senter:
- Senter memiliki jangkauan tertentu.
- Cahaya terhalang dinding.
- Senter dapat dinyalakan dan dimatikan.
- Senter membantu eksplorasi, tetapi membuat pemain lebih mudah terlihat penjaga.
- Senter menghabiskan baterai.

Senter tidak boleh wajib. Pemain harus bisa menyelinap dalam gelap hanya dengan radius dekat dan pengetahuan tentang layout.

### 3.3 Visual Language

Indikator visual yang konsisten:
- **Putih**: area yang terlihat / cahaya.
- **Abu-abu**: area yang pernah dieksplorasi.
- **Hitam**: area belum diketahui dan dinding.
- **Merah**: ancaman atau tingkat deteksi tinggi.
- **Kuning**: sumber suara atau investigasi.
- **Biru**: objek interaktif atau informasi.

Warna ini adalah aturan UI dan gameplay, bukan keharusan untuk seluruh lingkungan.

### 3.4 Art Direction [DIKUNCI]

Gaya terinspirasi Bullet Echo, dengan **warna berwarna tetapi pudar (muted)** untuk kesan tegang:
- Palet bersaturasi rendah: hijau zaitun, abu kebiruan, cokelat kayu kusam, merah bata pudar. Tidak ada warna terang atau neon di lingkungan.
- Dinding berupa **garis hitam tebal**. Dinding sekaligus menjadi bentuk visual paling kuat di layar.
- Lantai bertekstur sederhana (ubin, kayu, karpet, herringbone). Furnitur dilihat dari atas dengan bentuk sederhana yang mudah dibaca.
- Area **Visible**: warna muted penuh, dengan cahaya senter kekuningan hangat yang meredup ke arah ujung.
- Area **Explored**: gelap, saturasi sangat rendah, sedikit tint dingin kebiruan.
- Area **Unknown**: hitam.
- Vignette dan film grain halus di seluruh layar.
- Karakter berupa sprite top-down sederhana (kepala, bahu, lengan, ransel), dengan siluet dan outline yang jelas.
- Warna aksen gameplay (Bagian 3.3) adalah satu-satunya warna yang lebih menonjol, sehingga ancaman langsung terbaca.

Referensi visual (folder `docs/mockups/`):
- `mockup_v1.png`: mockup pertama, semua grafis dari kode, kamera jauh.
- `mockup_v2_code.png`: kamera lebih dekat, grafis dari kode.
- `mockup_v2_ai.png`: kamera lebih dekat, furnitur, karakter, dan lantai dari gambar AI (Nano Banana 3). Cahaya, fog of war, jejak, dinding, dan HUD tetap dari kode.
- `mockup_v3_ai.png`: **referensi saat ini.** Skala disamakan dengan Bullet Echo (tabel di Bagian 3.1): ruangan lebih kecil, karakter lebih besar, cahaya di sekitar karakter tipis, dan kerucut senter sempit tapi panjang.

Catatan: yang ditiru adalah *gaya* umum (sudut kamera, kontras, cara menampilkan visibilitas). Aset, ikon, logo, dan karakter Bullet Echo tidak boleh disalin.

### 3.5 Trace System [DIKUNCI]

Mekanik khas yang sesuai nama "DARK TRACE": **suara musuh yang terdengar meninggalkan jejak visual**, bahkan di luar area Visible.
- Langkah kaki penjaga dalam jangkauan dengar pemain muncul sebagai **jejak kaki kuning** (warna suara) di lantai, lalu memudar dalam beberapa detik.
- Jejak terbaru diberi lingkaran riak suara.
- Penjaga itu sendiri **tidak** terlihat. Pemain hanya tahu dari mana dia lewat dan ke mana dia menuju.
- Suara lain (pintu, benda jatuh) memakai riak yang sama tanpa jejak kaki.
- Jangkauan dengar pemain mengikuti aturan jarak jalur yang sama dengan pendengaran musuh (Bagian 5.1 B).

Sistem ini menggantikan kebutuhan untuk "mendengar" lewat headphone. Pemain yang bermain tanpa suara tetap mendapat informasi yang sama.

---

## 4. CHARACTER MOVEMENT SYSTEM

Pemain harus memiliki kontrol yang responsif dan mudah digunakan.

### 4.1 Movement Modes

**Normal Walk**
- Kecepatan normal.
- Menghasilkan suara langkah rendah.
- Cocok untuk eksplorasi.

**Crouch / Sneak**
- Pergerakan lebih lambat.
- Mengurangi suara langkah.
- Lebih sulit dideteksi.

**Sprint**
- Kecepatan tinggi.
- Menghabiskan stamina.
- Menghasilkan suara lebih besar.

### 4.1b Animasi berjalan dan rig karakter

Pemain dan penjaga memakai **rig 2D** (`src/rig.ts`): badan, kepala, lengan atas, lengan bawah + tangan, celana, sepatu, dan barang yang dipegang adalah gambar terpisah dari Nano Banana (layer decomposition, `assets/raw/rig/`). `tools/process_rig.py` menghitung titik bahu, siku, dan tangan secara otomatis dari posisi layer.
- **Lengan:** IK dua tulang. Pose ditentukan oleh target posisi tangan, jadi pose baru (lempar, ambil barang, sembunyi) cukup ditulis sebagai target tangan. Sendi bahu berada di dalam badan. Lengan bawah + tangan tidak pernah direntangkan supaya bentuk tangan tetap utuh. Hanya lengan atas yang memendek (sampai 50%) saat tangan dekat bahu, seperti lengan menggantung dilihat dari atas, atau memanjang (sampai 120%) untuk menjangkau genggaman senter. Layer badan berasal dari pose lengan terentang, jadi ujung bahunya lebih lebar dari lengan di pose lain. Karena itu tiap lengan digeser ke samping sampai tepi luarnya sejajar dengan ujung bahu, supaya garis bahu menyambung ke lengan tanpa tonjolan.
- **Senter menyala:** dipegang dua tangan di depan dada, mengarah lurus ke depan (seperti sprite asli). Mengangkat atau menurunkan senter berlangsung 0,18 detik: tangan bergerak antara posisi menggantung dan genggaman sementara kedua set lengan bertukar (cross-fade). **Senter mati (tangan kosong):** senter disembunyikan, dan lengan IK diganti sprite khusus "lengan menggantung" (`*_arm_hang_L/R`, satu gambar bahu + lengan + kepalan per sisi). Gambar aslinya memakai perspektif (bahu lebar dekat kamera, lengan tipis, kepalan kecil jauh di bawah) dan dicocokkan ke pose `*_relaxed` yang kepalannya lebih kecil lagi, sedangkan bagian rig lain digambar datar. Di samping lengan pemegang senter, lengan menggantung jadi terlihat kurus dan kepalannya terlalu kecil. Karena itu `tools/process_rig.py` tidak memakai gambar ini apa adanya. Setelah dicocokkan ke pose `*_relaxed` lewat kepalannya (supaya posisi bahu tepat), tiap lengan **diproporsikan ulang terhadap lengan pemegang senter di sisi yang sama**: tutup bahu dilebarkan sampai selebar lengan atas pemegang senter, manset + kepalan dibesarkan sampai luas kulit kepalan 85% dari tangan pemegang senter (kepalan tertutup sedikit lebih kecil dari tangan yang menggenggam), dan lengan baju di antaranya dijadikan tabung selebar manset. Kepalan menjadi ±6 unit (±16% lebar badan; kepalan nyata dari atas ±17%: lebar telapak ~9 cm vs bahu ~48 cm), dibanding 2,2–2,9 unit di pose relaxed. Lengan lalu dipotong jadi tiga bagian: tutup bahu (pivot bahu, digambar paling atas, dengan garis tepi depan), lengan baju, dan manset + kepalan (keduanya pivot pergelangan). Di rig, tutup bahu diam di bahu, sedangkan lengan baju dan tangan **bergeser** keluar-masuk dari bawah tepi depannya, seperti lengan menggantung dilihat dari atas. Tidak ada bagian yang direntangkan. Saat diam terlihat 0,8 unit lengan baju. Saat berjalan tangan maju 5 unit / mundur 2,5 unit (manset masuk ke bawah tutup bahu) berlawanan dengan kaki di sisi yang sama. Di ujung ayunan tangan naik mendekati kamera, jadi dari atas kepalan terlihat sedikit lebih besar (+12% di depan, +5% di belakang, naik ~ ayunan², seperti tinggi bandul). Perbandingan dengan pose senter, sebelum dan sesudah diproporsikan ulang: `docs/playtest/12_hand_sizes.png`. Preview ayunan: `docs/playtest/11_hand_lift.png` (kiri: lengan di posisi diam, tengah: 70% ayunan, kanan: puncak ayunan).
- **Kaki:** sepatu tidak pernah direntangkan, celana direntangkan dari pinggul ke tumit, sehingga kaki selalu tersambung ke badan. Kaki belakang tetap lebih dekat dan sebagian besar tertutup ransel. Tiap kaki bergerak dalam dua tahap: menapak (bergerak mundur dengan laju tetap saat badan melewatinya), lalu mengayun cepat ke depan. Kaki melangkah searah gerakan, bukan arah hadap, jadi jalan menyamping dan mundur terbaca benar (jangkauan langkah menyamping 40% dari langkah maju).
- **Penjaga:** sama, ditambah radio kecil di bahu kiri (`I3_radio.png`). Radio ini bisa dipakai untuk animasi meraih radio saat waspada (Phase 2).
- **Badan:** bahu berputar ±6,3° setiap langkah (kepala ikut 40%), badan bergeser 1,2 unit ke sisi kaki yang menapak dan membesar-mengecil 1,5% mengikuti langkah.
- **Jongkok** (dibuat ulang lagi: pose lama terbaca seperti duduk dengan kaki ke depan): dalam 0,15 detik badan condong ke depan (bahu dan kepala maju 5–7 u, pinggul mundur) dan diganti sprite badan jongkok yang punggungnya lebih panjang dan sedikit lebih sempit. Paha keluar dari bawah badan ke depan-samping dan berakhir di lutut (15,5 u depan, ±19 u samping); sepatu terlipat di bawah pinggul. Tangan kosong bertumpu di lutut. Saat jalan jongkok, lutut maju-mundur bergantian (±6 u), sepatu kaki belakang terlihat di belakang badan (sampai 9 u), dan amplitudo langkah dihitung terhadap kecepatan jongkok supaya gerak lutut penuh pada 70 u/dtk. Kepala −8%, badan −4%, bayangan lebih kecil, seluruh badan −22% lebih gelap. Sprite `{P,G}_thigh` (paha dengan lutut membulat) dan `{P,G}_torso_crouch` dibuat `tools/process_rig.py` dari art berdiri, tidak di-skala saat runtime; angkanya ada di `CROUCH` (`src/rig.ts`). Perbandingan berdiri/jongkok: `docs/playtest/18_crouch_styles.png` (dibuat dengan `tools/crouch_preview.cjs`).
- **Diam:** karakter tidak membeku. Ia bernapas (±4 detik per napas, badan ±1,5%, lengan menggantung ikut bergerak 0,3 unit), kepala bergerak sedikit (±1,7°) dan berat badan berpindah pelan ke kiri-kanan (±0,7 unit).
- **Berbelok:** kepala dan arah senter langsung mengikuti arah hadap, badan menyusul (tertinggal paling banyak 20°), kaki paling akhir (paling banyak 43°). Saat berdiri, kaki tetap menapak selama arah hadap berubah kurang dari ±26°. Lebih dari itu kaki melangkah kecil di tempat.
- **Lari** (sprint pemain, pengejaran penjaga): badan atas condong 3,5 u ke depan kaki dan kepala 1,5 u lebih jauh, putaran bahu +80%, naik-turun badan ×2,5, ayunan tangan kosong +80%. Senter ditarik 3 u ke dada dan ikut berayun ±1,8 u ke samping dan ±3 u maju-mundur per langkah. Peralihan 0,15 detik.
- **Ritme:** panjang langkah bertambah dengan kecepatan: 22 unit + 0,27 × kecepatan sampai kecepatan jalan (130 u/s), lalu 0,17 × kecepatan di atasnya. Hasilnya 40 unit (1,6 langkah/detik) pada dorongan setengah, 57 unit (2,3 langkah/detik) saat jalan, dan 71 unit (3,0 langkah/detik) saat sprint. Jangkauan kaki mengikuti panjang langkah (80%-nya, 58,5% di depan badan), jadi kaki yang menapak hanya bergeser ±20% dari satu langkah di semua kecepatan (sebelumnya 29–55%). Fase langkah dihitung dari jarak yang benar-benar ditempuh, sehingga animasi berhenti saat menabrak dinding dan melambat saat joystick hanya didorong sedikit. Saat berhenti, langkah diselesaikan dulu sampai kedua kaki merapat.
- **Akselerasi:** pemain mencapai kecepatan penuh dan berhenti dalam ±0,15 detik. Penjaga melambat sebelum titik berhenti dan mulai pelan lagi setelahnya.
- **Jejak kaki penjaga** (Bagian 3.5) dibuat tepat di posisi kaki yang menapak.

Pratinjau pose: `docs/playtest/10_rig_preview.png` (baris 1: senter diangkat, baris 2: senter diturunkan, baris 3: penjaga; 8 fase langkah per baris).

### 4.2 Movement Parameters [USULAN Phase 2]

Nilai awal dalam unit dunia (C = 64 unit, Bagian 3.1). Ini target untuk prototipe Phase 2, bukan hasil pengujian.

| Parameter | Nilai awal | Catatan |
|---|---|---|
| Jalan (pemain) | 130 u/s (±2 C/s) | Analog: joystick yang digeser sedikit berjalan sangat pelan. Diturunkan dari 200 setelah playtest 2B (ruangan ±2,8 detik) |
| Jongkok | 70 u/s | Toggle. Kecepatan **dikunci** ke 70 mulai dorongan joystick 55%, jadi tidak perlu menggeser pelan-pelan. Suara lebih kecil, jarak terlihat di gelap mengecil, dan bisa bersembunyi di balik barang (Bagian 5.4) |
| Sprint | 210 u/s | Dorong joystick melewati ring luar |
| Jalan mundur / menyamping dari arah hadap | 80% kecepatan | Hanya saat geseran "melihat sekitar" dipakai. Mengintip sambil mundur tetap berisiko |
| Penjaga patroli | 85 u/s | |
| Penjaga investigasi / mencari | 105 u/s | |
| Penjaga mengejar | 160 u/s | Lebih cepat dari jalan, lebih lambat dari sprint. Tanpa sprint pemain akan tersusul |
| Stamina | 100 | Hanya untuk sprint |
| Sprint drain | 20/detik | ±5 detik sprint penuh |
| Stamina recovery | 14/detik | Mulai 0,8 detik setelah berhenti sprint. Jongkok tidak mengurangi recovery |

Stamina dimajukan dari Phase 3 karena tanpa stamina sprint tidak ada batasnya dan pengejaran tidak punya ketegangan.

### 4.3 Skema Kontrol [USULAN]

Orientasi landscape, dua jempol.

| Aksi | Kontrol |
|---|---|
| Gerak | **Fixed joystick** di kiri bawah (diubah dari floating setelah playtest Phase 1). Sentuhan dihitung kalau dimulai di dekat ring (1,6× radius) atau di zona kiri bawah, dan arahnya selalu diukur dari pusat ring |
| Melihat sekitar | **Geser di separuh kanan layar** (di luar tombol). Karakter menghadap ke arah geseran, jadi senter ikut berputar, dan kamera bergeser hingga ±2,2 C ke arah itu untuk mengintip. Lepas jari: arah hadap kembali mengikuti gerak dan kamera kembali ke karakter. Bisa dipakai sambil berjalan |
| Sprint | Dorong joystick melewati ring luar. Tidak perlu tombol |
| Crouch | Tombol toggle JONGKOK (keyboard: C). Mengunci kecepatan ke kecepatan jongkok, dan di samping barang rendah membuat pemain tersembunyi (Bagian 5.4) |
| Interact | Tombol terbesar, kontekstual (Open Door / Hide / Loot / Use). Aksi panjang seperti lockpick memakai *hold* |
| Throw | Tekan lalu seret dari tombol untuk membidik (garis lintasan tampil), lepas untuk melempar, seret kembali ke tombol untuk batal |
| Flashlight | Tombol toggle kecil |
| Inventory | Quick slot di sisi kanan, ketuk untuk memakai |
| Arah hadap | Mengikuti geseran "melihat sekitar" kalau sedang dipakai. Kalau tidak, mengikuti arah gerak. Saat diam, tetap ke arah terakhir |

Tidak memakai stick kanan untuk membidik seperti Bullet Echo, karena tidak ada combat. Fungsi sisi kanan layar adalah melihat sekitar: memutar senter dan mengintip dengan kamera, tanpa harus berjalan ke arah itu.

Catatan untuk Phase 2: pertimbangkan penalti kecil (misalnya kecepatan 80%) saat berjalan berlawanan arah hadap, supaya mengintip sambil mundur tetap ada risikonya.

---

## 5. STEALTH SYSTEM

Ini sistem inti yang harus terasa adil dan dapat dipelajari pemain.

### 5.1 Detection System

Musuh mendeteksi pemain melalui tiga faktor utama.

**A. Visual Detection: cahaya adalah aturannya** [USULAN Phase 2]

Kegelapan adalah pilar DARK TRACE, jadi deteksi visual ditentukan oleh **cahaya**, bukan hanya kerucut pandang. Penjaga selalu membawa senter menyala.

| Kondisi pemain | Penjaga bisa melihat sampai | Laju meter (per detik) |
|---|---|---|
| Di dalam **sorotan senter penjaga** (±0,3 rad × 340 u) | 340 u (5,3 C) | 150 dekat (≤ 2 C), turun ke 60 di ujung sorotan. Di luar 60% setengah-sudut sorotan laju turun sampai 50% di tepi |
| Di kerucut pandang penjaga (±0,9 rad) di luar sorotan, **senter pemain menyala** | 300 u | 70 |
| Di kerucut pandang, di luar sorotan, **senter mati** (gelap) | 96 u (1,5 C), jongkok 64 u (1 C) | 45 |
| Di arah mana pun (termasuk di belakang penjaga) | 40 u antar tepi badan (±0,6 C) | Langsung Suspicious |

- Semua kondisi butuh *line of sight* (dinding menghalangi, furnitur tidak).
- Jongkok mengalikan laju meter ×0,6.
- **Sorotan senter pemain terlihat penjaga.** Kalau ujung sorotan senter pemain (cahaya yang mengenai dinding atau lantai) berada di kerucut pandang penjaga dalam jarak 400 u dan terlihat (LOS), meter naik 30/detik sampai paling tinggi 60, jadi penjaga menjadi Suspicious dan menoleh ke cahaya itu, walaupun pemain sendiri di luar pandangan. Kalau cahaya masih terlihat setelah 2,5 detik, penjaga mendatangi titik itu (Investigating). Ini yang membuat menyalakan senter benar-benar berisiko. Titik yang diperiksa: 9 garis di sorotan senter pemain, masing-masing di ujung (cahaya di dinding) dan di tengah (cahaya di lantai).
- **Meter deteksi** 0–100 per penjaga. Turun 25/detik setelah 0,6 detik tidak melihat pemain.
  - **35** → Suspicious: penjaga berhenti dan menoleh ke titik yang dilihatnya.
  - **100** → Pursuit.

**B. Sound Detection**

Setiap tindakan menghasilkan nilai suara.

| Aktivitas | Tingkat suara |
|---|---|
| Crouch | Sangat rendah |
| Walk | Rendah |
| Sprint | Tinggi |
| Membuka pintu | Sedang |
| Menjatuhkan benda | Tinggi |
| Memecahkan kaca | Sangat tinggi |

Nilai awal (jarak dengar dalam jalur, bukan garis lurus) [USULAN Phase 2]:

| Suara | Jarak | Tambahan meter penjaga per langkah |
|---|---|---|
| Langkah jongkok | 1 C (64 u) × kecepatan/70 | +10 |
| Langkah jalan | 3,5 C (224 u) × √(kecepatan/130), supaya jalan pelan sambil berdiri tetap jelas lebih bising daripada jongkok | +20 |
| Jalan sangat pelan (< 30% kecepatan jalan) | tidak ada langkah, senyap | 0 |
| Langkah sprint | 8 C (512 u) | +60 |
| Botol pecah | 10 C (640 u) | (2C) |

- Jenis lantai mengubah suara langkah: karpet dan permadani ×0,6, ubin (dapur, laundry, kamar mandi) ×1,2, kayu ×1,0.
- **Meter pendengaran** (setelah playtest 2B): setiap langkah yang sampai ke penjaga menambah meter deteksi (×2 kalau jaraknya ≤ 1,5 C), paling tinggi 70, jadi suara saja tidak pernah memicu pengejaran. Meter < 35: penjaga hanya berhenti dan menoleh ke suara selama 1,1 detik. ≥ 35: Suspicious. ≥ 50: Investigating. Jadi satu langkah jalan hanya membuat penjaga menoleh, 2–3 langkah beruntun membuatnya datang memeriksa, dan satu langkah sprint langsung membuatnya datang. Saat mengejar, penjaga yang tidak melihat pemain mengikuti suara langkah.
- Jalan sangat pelan tetap senyap (seperti sebelumnya), tapi lambat (< 39 u/s). Jongkok 70 u/s dengan suara 64 u lebih senyap dari jalan di kecepatan yang sama (121 u), dan hanya jongkok yang bisa bersembunyi di balik barang.
- **Aturan sama untuk langkah penjaga:** pemain mendengar langkah penjaga dengan cara yang sama: jarak jalur × faktor lantai, 3,5 C saat penjaga berjalan dan 8 C saat berlari mengejar. Jejak kaki hanya muncul untuk langkah yang terdengar.
- Jarak jalur dihitung di grid navigasi yang sama dengan pathfinding penjaga.

Musuh menyelidiki sumber suara sesuai kemampuan pendengarannya. Jarak suara dihitung berdasarkan jalur yang bisa dilalui (pathfinding), bukan garis lurus, sehingga suara tidak "tembus" dinding.

**C. Environmental Detection**

Musuh bisa menemukan tanda aktivitas pemain:
- Pintu yang sebelumnya tertutup kini terbuka.
- Lampu yang dimatikan.
- Barang yang berpindah.
- Objek yang rusak.

Ini mekanik lanjutan setelah sistem stealth dasar selesai.

### 5.2 Enemy Awareness State

| No | State | Perilaku |
|---|---|---|
| 01 | **Patrol** (Normal) | Berjalan mengikuti rute patroli |
| 02 | **Suspicious** (Curiga) | Mendengar suara atau melihat sesuatu yang tidak biasa |
| 03 | **Investigating** (Investigasi) | Menuju lokasi sumber suara atau tanda aktivitas |
| 04 | **Alert** (Waspada) | Yakin ada penyusup dan mencari lebih aktif |
| 05 | **Pursuit** (Mengejar) | Menemukan pemain dan mengejar |
| 06 | **Search** (Pencarian) | Kehilangan kontak visual, mencari di sekitar posisi terakhir |

Catatan desain: musuh tidak boleh langsung mengetahui posisi pemain setelah kehilangan pandangan. Ini penting agar stealth tetap adil.

Perpindahan state [USULAN Phase 2]:
- **Patrol → Suspicious:** meter ≥ 35, pemain dirasakan dari jarak dekat, atau penjaga melihat sorotan senter pemain. Penjaga berhenti dan menoleh selama 2,5 detik.
- **Suspicious → Investigating:** setelah 2,5 detik meter masih ≥ 50 (misalnya cahaya senter pemain terus terlihat), atau meter turun ke 0 tapi sempat ≥ 50, atau penjaga mendengar suara (2B). Penjaga berjalan ke titik itu (150 u/s), melihat sekeliling 3 detik, lalu kembali patroli.
- **→ Pursuit:** meter 100. Penjaga mengejar ke posisi pemain yang **terlihat terakhir** (220 u/s), bukan posisi asli pemain.
- **Pursuit → Search:** pemain tidak terlihat selama 2 detik. Penjaga ke posisi terakhir, lalu memeriksa 3 titik acak dalam radius jalur 4 C selama ±12 detik.
- **Search → Alert → Patrol:** penjaga kembali ke rute, tapi selama 30 detik laju meter ×1,3 dan penjaga lebih sering berhenti untuk melihat sekeliling.
- Animasi: saat Suspicious penjaga meraih radio di bahu (rig, Bagian 4.1b). Belum dibuat di 2A.

### 5.3 Tertangkap & Konsekuensi [DIKUNCI]

- Pemain **tidak bisa melawan** (Bagian 18, keputusan 1).
- Nilai awal [USULAN Phase 2]: health 100. Tertangkap = jarak antar tepi badan ≤ 12 u saat Pursuit (penjaga menjangkau). Pemain terdorong 60 u menjauh, penjaga tertegun 0,8 detik, pemain kebal 1,5 detik.
- Saat penjaga dalam state Pursuit menjangkau pemain, pemain **tertangkap**: health berkurang (nilai awal: 35), pemain terdorong lepas, lalu mendapat jeda singkat tanpa bisa tertangkap lagi (sekitar 1,5 detik) untuk kabur.
- Penjaga tetap di state Pursuit. Jika pemain berhasil memutus garis pandang dan bersembunyi, penjaga masuk ke Search.
- **Health 0** → pemain kembali ke **checkpoint terakhir**.
- Checkpoint dibuat setiap kali objektif selesai, ditambah satu di awal misi.
- Tertangkap dan kembali ke checkpoint mengurangi rating misi.

### 5.4 Bersembunyi [USULAN Phase 2]

- **Di balik barang (setelah playtest 2B).** Jongkok di samping barang rendah (≤ 14 u dari tepinya: kardus, peti, sofa, kasur, meja dapur, meja TV, bak mandi, lemari, meja makan) membuat barang itu menghalangi pandangan penjaga ke pemain, juga di dalam sorotan senternya, selama barang itu ada di antara penjaga dan pemain. Penjaga yang sudah dekat (≤ 1 C antar tepi badan) bisa melihat dari atas barang. Cahaya senter pemain tetap bisa terlihat. Barang yang sedang melindungi diberi garis biru tipis.
- **Bayangan adalah tempat sembunyi utama.** Senter mati + jongkok di area gelap: penjaga hanya bisa melihat pemain dari 64 u (1 C), kecuali sorotan senternya mengenai pemain. Pemain harus membaca arah sorotan penjaga dan menghindarinya.
- **Lemari (`E2_wardrobe`) untuk memutus pengejaran.** Apartemen punya 4 lemari. Dekat pintu lemari (≤ 40 u dari titik di depan pintunya), tombol Interact menjadi **SEMBUNYI** dan lemari diberi garis biru. Di dalam lemari pemain tidak terlihat, tidak bisa berjalan, senter mati otomatis, layar digelapkan dengan vignette, dan pemain hanya melihat radius dekat di depan pintu lemari. Tombol berubah menjadi **KELUAR**.
- **Ranjang (`E1_double_bed`, setelah playtest 2C).** 2 ranjang (kamar tidur dan kamar tidur 2). Pemain masuk ke kolong dari sisi panjang ranjang yang menghadap ke ruangan, dengan tombol SEMBUNYI yang sama. Aturannya sama dengan lemari.
- Saat pemain masuk atau keluar, lemari bergoyang tipis (maksimal 2°, teredam dalam 0,8 detik). Ranjang bergoyang lebih kecil (0,7°). Vignette saat bersembunyi berupa satu gradien halus yang muncul dan hilang dalam 0,25 detik.
- Kalau penjaga **melihat** pemain masuk lemari (penjaga melihat pemain dan meter ≥ 35, atau sedang Pursuit dan melihat pemain), penjaga datang, membuka lemari dan menarik pemain keluar: tertangkap seperti biasa (5.3). Kalau tidak, pemain aman, juga saat penjaga menghadap lemari dengan senternya. Penjaga yang sedang Search tidak memeriksa lemari secara acak di Phase 2. [2C: diimplementasikan]

### 5.5 Umpan balik ke pemain [USULAN Phase 2]

Stealth hanya adil kalau pemain bisa membaca apa yang diketahui penjaga.
Mockup: `docs/mockups/mockup_v4_sheet.png` (frame game asli + overlay usulan, dibuat dengan `tools/render_mockup_v4.cjs`).
- **Penjaga tanpa senter pemain (setelah playtest 2B, opsi A).** Penjaga membawa senter menyala, jadi ia tidak sepenuhnya gelap:
  - Kilau lampu senternya selalu terlihat selama ada di garis pandang pemain, lebih terang dan lebih besar kalau senter itu mengarah ke pemain.
  - Di seluruh garis pandang pemain, ke arah mana pun pemain menghadap dan tanpa batas jarak, penjaga terlihat sebagai siluet gelap kebiruan yang pekat dengan cahaya dingin samar di belakangnya supaya terbaca di atas fog. Hanya dinding yang menyembunyikannya.
  - Saat penjaga hilang di balik dinding, bayangan samar tertinggal 4 detik di tempat ia terakhir terlihat (memudar di 1,5 detik terakhir).
  - Terang dan terlihatnya penjaga dihitung dari lima titik badannya (tengah dan empat di sekelilingnya), jadi ia masuk ke cahaya, dan muncul dari balik sudut, secara bertahap.
  - Di dalam cahaya pemain penjaga terlihat jelas. Di balik dinding hanya jejak kaki.
  - Penjaga digambar di atas fog. Seberapa terlihat ditentukan aturan di atas.
- **Highlight depan tubuh (setelah playtest 2C).** Selama senter dipegang terangkat, pemain dan penjaga mendapat cahaya hangat tipis di tangan yang memegang senter dan di tepi depan bahu dan kepala, seolah terkena pantulan cahaya senternya sendiri. Highlight ini tidak ikut digelapkan pada siluet penjaga, jadi tangan dan senter penjaga sedikit terbaca di gelap. Preview: `docs/playtest/25_front_highlight.png` (baris atas tanpa, baris bawah dengan).
- **Sorotan senter penjaga terlihat menembus fog**, selama lantai yang disinari berada di garis pandang pemain (tidak tembus dinding). Senter penjaga dan senter pemain digambar dengan cara yang sama: lantai yang disinari terlihat (masker cahaya, memudar ke ujung sorotan) dan diberi cahaya hangat lembut. Senter penjaga tidak membuka peta: hanya cahaya pemain yang tercatat sebagai Explored. Ditambah jejak kaki (Bagian 3.5), ini alat utama untuk membaca posisi penjaga di gelap.
- **Ikon di atas kepala penjaga.** Ikon mengikuti penjaga hanya selama pemain melihat penjaga, penjaga melihat pemain, atau penjaga sedang mengejar. Penjaga yang tidak terlihat hanya menampilkan ikonnya 1,5 detik di tempat ia berada saat statusnya berubah (pemain mendengar reaksinya), jadi ikon tidak melacak penjaga menembus dinding:
  - "?" kuning yang terisi sesuai meter (Suspicious / Investigating)
  - "!" merah (Pursuit)
  - "?" abu-abu (Search / Alert)
- Kalau penjaga di luar layar dan meternya > 0, ikon yang sama muncul di tepi layar ke arah penjaga.
- Panah merah di samping karakter (Phase 1) tetap menunjuk ke penjaga yang sedang melihat pemain.
- **Lingkaran suara:** setiap langkah, lingkaran tipis seukuran jarak suara muncul dan memudar di sekitar pemain. Jongkok hampir tidak terlihat, sprint jelas terlihat.

---

## 6. DISTRACTION SYSTEM

Sistem pengalihan perhatian akan menjadi fitur khas DARK TRACE.

### 6.1 Throwable Items

- **Glass Bottle**: suara benturan untuk menarik penjaga.
- **Tin Can**: pengalihan perhatian sederhana.
- **Portable Radio**: menghasilkan suara selama durasi tertentu.
- **Noise Maker**: menghasilkan suara otomatis di area target.

Phase 2 hanya memakai **botol kaca** (`G1_glass_bottle`) [USULAN]:
- 2 botol tergeletak di apartemen, diambil dengan Interact (**AMBIL**), dan disimpan di 1 quick slot (maksimal 2).
- Tekan lalu seret dari tombol **LEMPAR** untuk membidik. Garis lintasan dan lingkaran titik jatuh tampil, jarak maksimal 6 C (384 u). Lepas untuk melempar, seret kembali ke tombol untuk batal.
- Animasi lempar memakai IK rig: tangan kanan ke belakang bahu (0,15 detik), lalu ayun ke depan dan lepas (0,12 detik).
- Botol melambung di atas furnitur, berhenti dan pecah kalau mengenai dinding. Botol pecah menimbulkan suara 10 C (Bagian 5.1 B), lalu pecahan kaca tetap ada sebagai tanda.
- Implementasi 2C: botol ada di kamar mandi dan ruang kerja. Suara pecah bernilai 80 di meter pendengaran, jadi penjaga yang mendengarnya langsung Investigating ke titik pecah. Botol dilepas pada 85% ayunan. Keyboard: E untuk ambil, T untuk melempar 260 u ke depan.

### 6.2 Environmental Distraction

Pemain juga bisa berinteraksi dengan lingkungan:
- Mengaktifkan alarm.
- Mematikan listrik.
- Menyalakan televisi.
- Mengaktifkan mesin.
- Menjatuhkan benda dari rak.

### 6.3 Interaction Example

Pemain melihat penjaga berada di depan pintu.
1. Pemain mengambil kaleng.
2. Mengarahkan lemparan ke ruangan sebelah.
3. Kaleng menghasilkan suara.
4. Penjaga memasuki ruangan untuk memeriksa.
5. Pemain bergerak melalui jalur yang terbuka.

Mekanik ini sebaiknya tidak selalu berhasil. Penjaga yang lebih berpengalaman bisa mengenali umpan suara yang berulang.

---

## 7. LOOTING & INVENTORY SYSTEM

### 7.1 Loot Categories

| Kategori | Fungsi | Contoh |
|---|---|---|
| Medical | Memulihkan kesehatan | Bandage, Medkit |
| Utility | Membantu eksplorasi | Battery, Lockpick |
| Distraction | Mengalihkan musuh | Bottle, Noise Maker |
| Survival | Memulihkan stamina atau kebutuhan | Food, Water |
| Mission | Menyelesaikan objektif | Keycard, Documents |

### 7.2 Inventory

Inventory berbasis slot. Kapasitas awal: **6 slot**.

Sebagian item bisa ditumpuk (stack), misalnya baterai dan perban. Item misi memakai slot tersendiri agar tidak mengganggu perlengkapan utama.

### 7.3 Loot Randomization

Tingkat kelangkaan: Common, Uncommon, Rare, Special.

Item penting misi tidak boleh bergantung sepenuhnya pada keberuntungan. Pemain harus selalu punya cara yang masuk akal untuk menyelesaikan objektif.

---

## 8. SURVIVAL SYSTEM

DARK TRACE tidak perlu menjadi survival simulator yang kompleks. Fokus pada tiga kebutuhan utama.

- **Health**: berkurang saat tertangkap (Bagian 5.3). Dipulihkan dengan item Medical.
- **Stamina**: dipakai untuk sprint dan tindakan fisik tertentu.
- **Battery**: dipakai untuk senter dan perangkat elektronik tertentu.

Tidak ada sistem lapar dan haus pada versi pertama. Sistem itu membuat pemain terlalu sibuk mengelola indikator daripada menikmati stealth.

---

## 9. ENEMY DESIGN

Musuh adalah manusia, dengan beberapa tipe penjaga yang perilakunya berbeda.

| No | Tipe | Kelas | Ciri |
|---|---|---|---|
| 01 | Security Guard | Basic | Penglihatan standar, patroli sederhana, mudah dialihkan suara |
| 02 | Patrol Officer | Advanced | Rute patroli lebih kompleks, memeriksa area gelap, lebih peka suara |
| 03 | Investigator | Special | Memeriksa barang yang berpindah, mengenali umpan berulang, mencari lebih sistematis |
| 04 | Elite Guard | High Threat | Penglihatan dan pendengaran lebih baik, sulit dialihkan, bisa memanggil bantuan |

Semua tipe musuh tetap punya kelemahan dan pola yang bisa dipelajari.

### 9.1 Enemy AI Behavior

| Parameter | Fungsi |
|---|---|
| Vision Range | Jarak penglihatan |
| Vision Angle | Sudut penglihatan |
| Hearing Range | Jangkauan pendengaran |
| Patrol Speed | Kecepatan patroli |
| Investigation Time | Durasi investigasi |
| Search Duration | Durasi pencarian |

Untuk menghemat performa mobile, musuh yang jauh dari pemain diperbarui lebih jarang daripada musuh di area aktif.

---

## 10. MISSION DESIGN

Setiap misi memiliki satu objektif utama dan beberapa objektif sampingan.

### 10.0 Layout Level [DIKUNCI]

**Hybrid.** Layout utama (dinding, ruangan, rute patroli, tempat sembunyi) dirancang manual. Yang divariasikan setiap kali bermain:
- Posisi loot.
- Lokasi item misi (misalnya kunci berada di 1 dari 3 titik kandidat).
- Pintu terkunci atau terbuka.
- Varian rute patroli.

### 10.1 Jenis Lingkungan

- **A. Abandoned Apartment**: banyak ruangan kecil, furnitur sebagai tempat sembunyi, koridor sempit, banyak barang untuk dijarah.
- **B. Research Facility**: sistem kartu akses, ruang keamanan, kamera pengawas, panel listrik.
- **C. Abandoned Shopping Mall**: area luas, banyak jalur alternatif, penjaga berpatroli di area terbuka, toko sebagai tempat loot.
- **D. Underground Bunker**: lorong sempit, pintu otomatis, area gelap, sistem ventilasi.
- **E. Industrial Warehouse**: banyak tumpukan barang, mesin berisik, area terbuka, banyak objek untuk distraksi.

Catatan: karena kamera datar 2D, "jalur vertikal" di Warehouse diterjemahkan menjadi catwalk/tangga sebagai area terpisah, bukan ketinggian visual.

### 10.2 Contoh Campaign Pertama

| Misi | Lokasi | Objektif utama |
|---|---|---|
| 01 | Apartment | Mencari kunci keluar |
| 02 | Warehouse | Mengambil persediaan |
| 03 | Office | Mencuri dokumen |
| 04 | Underground | Memulihkan listrik |
| 05 | Research Lab | Mengambil data |
| 06 | Shopping Mall | Menemukan jalur evakuasi |
| 07 | Safehouse | Menyelamatkan penyintas |
| 08 | Security Complex | Menonaktifkan sistem keamanan |
| 09 | Industrial Zone | Mengambil kendaraan |
| 10 | Main Facility | Melarikan diri dari kompleks |

Setiap misi memperkenalkan atau mengembangkan satu mekanik baru.

### 10.3 Mission Objectives

Variasi objektif: Find & Retrieve, Activate System, Rescue Survivor, Collect Documents, Unlock Exit, Disable Security, Escape Area.

Jangan selalu memakai pola "cari kunci lalu keluar".

---

## 11. MISSION RATING & REWARD

Contoh layar hasil:

> **MISSION COMPLETE — A (Clean Escape)**
> Apartment — Mission 01
> Waktu: 04:32 · Deteksi: 1 kali · Loot: 8/10 · Health: 85%
> +250 XP · +120 Supply

Rating:
- **S**: Tidak terdeteksi, objektif tambahan selesai.
- **A**: Hampir tidak terdeteksi.
- **B**: Beberapa kali terdeteksi.
- **C**: Banyak kesalahan, tetapi berhasil keluar.
- **Failed**: Tidak menyelesaikan misi (keluar dari misi).

Tertangkap dan kembali ke checkpoint menurunkan rating. Rating tidak hanya mengutamakan kecepatan. Pemain yang bermain pelan dan hati-hati juga bisa mendapat nilai tinggi.

---

## 12. CHARACTER & PROGRESSION SYSTEM

| Karakter | Spesialisasi | Ciri |
|---|---|---|
| The Survivor | Karakter awal | Stamina dan inventory standar, tanpa kemampuan khusus |
| The Scout | Eksplorasi | Lebih senyap, jarak deteksi musuh lebih pendek, membawa item lebih sedikit |
| The Technician | Perangkat | Membuka panel lebih cepat, memulihkan perangkat, hemat baterai |
| The Medic | Survival | Medkit lebih efektif, kapasitas obat tambahan, pemulihan lebih efisien |

Karakter dibuka dengan progression reward. Perbedaan karakter harus terasa sebagai gaya bermain, bukan syarat untuk menang.

---

## 13. HUD & USER INTERFACE

| Komponen | Posisi |
|---|---|
| Health dan stamina | Kiri atas |
| Objektif misi | Tengah atas |
| Battery dan status senter | Kanan atas |
| Fixed joystick | Kiri bawah |
| Area "melihat sekitar" | Separuh kanan layar, di luar tombol |
| Indikator arah ancaman | Panah merah di samping karakter, menunjuk ke penjaga yang sedang melihat pemain |
| Action buttons | Kanan bawah |
| Inventory quick slots | Sisi kanan |
| Interaction prompt | Dekat karakter |

Action buttons utama: Interact (kontekstual), Crouch, Flashlight, Throw. Sprint memakai joystick (Bagian 4.3). Inventory memakai quick slot.

Ukuran acuan pada layar 1280×720 (dari review mockup v3, HUD 1,25× lebih besar dari v2):

| Elemen | Ukuran |
|---|---|
| Tombol Interact (utama) | diameter ±145 px |
| Tombol lain (Crouch, Flashlight, Throw) | diameter ±95 px |
| Joystick | diameter ±195 px |
| Quick slot | ±65 × 65 px |
| Teks HUD | 14–19 px |

Phase 2 memakai tata letak mockup v3 tanpa perubahan posisi. Tambahannya (ikon penjaga, ikon di tepi layar, busur sprint di joystick, bidikan LEMPAR, sorotan lemari dan tombol SEMBUNYI) ada di `docs/mockups/mockup_v4_sheet.png`.

Tombol diskalakan dari sudut layar masing-masing, sehingga posisinya tetap menempel di tepi pada rasio layar apa pun.

Tombol aksi kontekstual: dekat pintu, Interact menjadi **Open Door**. Dekat lemari, tombol yang sama menjadi **Hide**. Ini mengurangi jumlah tombol dan membuat UI lebih bersih.

---

## 14. AUDIO DESIGN

Audio adalah sumber informasi gameplay, bukan hanya dekorasi.

| Audio | Informasi |
|---|---|
| Footsteps | Posisi dan aktivitas karakter |
| Guard footsteps | Pergerakan penjaga |
| Door sound | Aktivitas pintu |
| Radio chatter | Aktivitas penjaga |
| Alarm | Bahaya meningkat |
| Electrical hum | Sumber listrik |
| Ambient sound | Suasana lokasi |

Audio spatial (stereo panning dan volume berdasarkan jarak) membantu pemain memperkirakan arah suara. Contoh: pemain mendengar langkah kaki dari kiri meskipun musuh belum terlihat.

---

## 15. TECHNICAL DESIGN & DEVELOPMENT [DIKUNCI]

### 15.1 Batasan lingkungan pengembangan

Seluruh pengembangan dilakukan di **Kiro Web**: browser untuk pengguna, dan sandbox Linux tanpa layar untuk agen. Konsekuensinya:
- **Unity tidak praktis.** Unity Editor adalah aplikasi desktop dengan GUI yang butuh aktivasi lisensi dan unduhan berukuran puluhan GB. Agen tidak bisa membuka scene, dan pengguna tidak bisa menjalankan atau memainkan build Unity dari browser selama pengembangan.
- Game harus bisa **dibangun dari kode** dan **dimainkan langsung di browser**, termasuk browser ponsel.
- Agen bisa memverifikasi tampilan lewat screenshot browser headless (Playwright). Kenyamanan kontrol sentuh tetap harus diuji pengguna di ponsel.

### 15.2 Rekomendasi teknologi

| Komponen | Rekomendasi |
|---|---|
| Bahasa | TypeScript |
| Engine | Phaser 4 (2D WebGL) |
| Build tool | Vite |
| Kamera | Kamera 2D Phaser, follow + look-ahead |
| Level | Data level JSON (dinding sebagai segmen garis, ruangan, pintu, titik patroli, titik loot) |
| Visibility / Fog of war | Visibility polygon (raycast ke ujung segmen dinding), digambar ke render texture: satu untuk Visible, satu akumulasi untuk Explored |
| Line of sight musuh | Raycast segmen yang sama dengan fog of war |
| Navigation | Grid navigasi + A* untuk patroli, investigasi, dan jarak suara |
| AI | Finite State Machine (6 state, Bagian 5.2) |
| Audio | Web Audio (lewat Phaser), stereo pan + atenuasi jarak |
| Input | Pointer multitouch Phaser, joystick dan tombol dibuat sendiri |
| Save | localStorage (JSON) |
| Distribusi prototipe | GitHub Pages dari repository proyek, dibuka di browser ponsel |
| Aset visual (prototipe) | Dibuat dari kode (Canvas/vektor prosedural), lihat Bagian 15.5 |
| Rilis toko | Dibungkus Capacitor menjadi aplikasi Android/iOS |

Alasan 2D: kamera top-down datar (Bagian 3.1) tidak membutuhkan 3D. Data yang sama (segmen dinding) dipakai untuk render, visibilitas, line of sight, dan suara, sehingga sistemnya sederhana dan konsisten.

### 15.3 Sistem yang perlu dibuat

Player Controller · Camera Follow · Field of View / Visibility · Fog of War · Enemy AI · Sound Detection · Interaction System · Inventory System · Loot Spawner · Mission Manager · Checkpoint · Extraction System · Save & Progression.

### 15.4 Target performa

- 60 FPS di browser ponsel kelas menengah. Mode 30 FPS untuk perangkat rendah.
- Visibility polygon dihitung ulang hanya saat pemain atau musuh bergerak.
- Musuh yang jauh diperbarui lebih jarang.
- Pooling untuk objek yang sering dibuat dan dihancurkan.

### 15.5 Strategi aset visual [USULAN]

| Jenis aset | Prototipe (Phase 1–4) | Final (Phase 5–6) |
|---|---|---|
| Dinding, pintu | Kode | Kode |
| Lantai (kayu, ubin, karpet) | Kode (prosedural) | Kode, atau tekstur AI jika perlu lebih kaya |
| Cahaya, fog of war, jejak, riak suara, vignette | Kode | Kode |
| UI, HUD, ikon tombol | Kode (vektor) | Kode, dipoles |
| Furnitur | Kode (bentuk sederhana) | Gambar AI, diproses agar seragam |
| Karakter (pemain, penjaga) | Kode (bagian tubuh terpisah, animasi prosedural) | Gambar AI per bagian tubuh, dianimasikan di kode |
| Key art, ikon aplikasi, gambar toko | – | Gambar AI |

Gambar AI diproses di sandbox: background dihapus, dipotong, diskalakan, warnanya disesuaikan ke palet DARK TRACE, lalu digabung ke sprite atlas.

---

## 16. DEVELOPMENT ROADMAP

Buktikan dulu bahwa core gameplay menyenangkan sebelum membuat campaign.

**Phase 1 — Core Prototype** (prioritas tertinggi)
- Player movement + floating joystick.
- Kamera top-down follow.
- Layout apartemen kecil (3–4 ruangan).
- Fog of war 3 zona (Visible / Explored / Unknown).
- Senter + radius dekat.
- Satu penjaga dengan AI patroli dan vision cone.

**Status Phase 1 (prototipe di `src/`, bisa dimainkan di browser):**
- ✔ Gerak dengan fixed joystick dan keyboard. Pemain tertahan oleh dinding, furnitur, dan penjaga.
- ✔ Melihat sekitar dengan geseran di separuh kanan layar (atau drag mouse): senter berputar dan kamera mengintip.
- ✔ Kamera top-down follow. Zoom mengunci **luas** area pandang (sama dengan mockup v3 pada layar 16:9), bukan lebarnya, supaya ponsel 20:9 tidak kehilangan terlalu banyak tinggi pandangan.
- ✔ Apartemen 10 ruangan dengan aset AI.
- ✔ Fog of war 3 zona (Visible / Explored / Unknown).
- ✔ Senter (tombol SENTER / F) + radius dekat. Tanpa senter, pemain hanya melihat radius dekat. Radius dekat dibuat lebih redup (±72%) dari sorotan senter, dan sorotan senter diberi warna hangat yang lebih kuat, supaya area yang disorot terbaca jelas. Area explored dibuat lebih gelap (50%) untuk kontras.
- ✔ Satu penjaga dengan rute patroli, berhenti dan melihat sekeliling di dua titik. Vision cone hanya tampil saat penjaga terkena cahaya.
- ✔ Deteksi visual sederhana: jika pemain masuk vision cone dan tidak terhalang dinding, muncul tanda "TERLIHAT!" dan panah merah di samping karakter yang menunjuk ke penjaga. Belum ada reaksi penjaga (Phase 2).
- ✔ Tambahan dari Bagian 3.5: jejak kaki penjaga muncul saat penjaga tidak terlihat tapi berada dalam jangkauan dengar (6 C). Untuk sementara jarak dihitung garis lurus. Jarak berdasarkan jalur menyusul bersama sound detection di Phase 2.

**Phase 2 — Stealth Mechanics** (dipecah jadi 3 PR, disepakati setelah review mekanik)
- **2A: Penjaga bereaksi** ✔ (prototipe)
  - Aturan cahaya (Bagian 5.1 A), meter deteksi, state penjaga (5.2).
  - Grid navigasi + pathfinding A*.
  - Tertangkap + health + checkpoint di awal level (5.3).
  - Umpan balik: sorotan penjaga menembus fog dan ikon penjaga (5.5).
  - Status 2A:
    - ✔ `src/guard.ts`: persepsi berbasis cahaya, meter, 6 state, tertangkap. `src/nav.ts`: grid 12 u + A* + distance field (dipakai lagi untuk suara di 2B).
    - ✔ Sorotan senter penjaga terlihat menembus fog, hanya di area yang berada di garis pandang pemain. Saat mengejar warnanya lebih merah. (Di 2B digambar dengan cara yang sama dengan senter pemain.)
    - ✔ Ikon "?" / "!" / "?" abu-abu di atas penjaga, juga di tepi layar kalau penjaga di luar layar. Bar health, layar berkedip merah saat tertangkap, pemain berkedip selama kebal, teks "DIKEJAR!" dan tepi layar merah saat dikejar.
    - ✔ Health 0 → kembali ke awal level (satu-satunya checkpoint).
    - ✔ Uji otomatis `tools/ai_test.cjs` (8 skenario: sorotan, gelap, senter, cahaya lewat pintu, tertangkap, pencarian, checkpoint, penjaga tetap padat).
    - Belum: animasi meraih radio, suara (2B).
- **2B: Suara dan gerak** ✔ (prototipe)
  - Suara dengan jarak jalur (5.1 B).
  - Jongkok, sprint + stamina, penalti jalan mundur (4.2).
  - Lingkaran suara (5.5).
  - **Jalur memutar di level:** sebelumnya hanya ada satu putaran (koridor–dapur–ruang tamu), dan 7 ruangan lain buntu. Ditambah pintu laundry–kamar tidur dan kamar tidur–gudang SE, sehingga sisi timur punya putaran sendiri (dapur–laundry–kamar tidur–ruang tamu) dan ada putaran besar lewat ruang kerja (koridor–ruang kerja–gudang SE–kamar tidur–ruang tamu). Sisi barat tetap buntu (tempat sembunyi, tapi berisiko).
  - Status 2B:
    - ✔ Jongkok (tombol JONGKOK / C), sprint (dorong joystick melewati 1,25× ring / Shift), stamina dengan bar di HUD, penalti 80% saat berjalan mundur atau menyamping sambil melihat sekitar.
    - ✔ Suara langkah dengan jarak jalur dan faktor lantai. Penjaga mendengar (`Guard.hear`). Lingkaran suara di sekitar pemain.
    - ✔ Jejak kaki penjaga memakai jarak jalur.
    - ✔ Dua pintu baru di sisi timur. Kasur dan lampu kamar tidur serta satu peti di gudang SE digeser supaya pintunya bisa dilewati.
    - ✔ Senter penjaga dan pemain disamakan (lihat 5.5).
    - ✔ Uji otomatis: `tools/ai_test.cjs` sekarang 13 skenario (ditambah: suara jalan terdengar, jongkok tidak, tembok menghalangi suara, sprint terdengar lebih jauh, stamina habis).
    - Belum: suara membuka pintu (belum ada pintu), barang jatuh (2C: botol).
  - Penyesuaian setelah playtest 2B: kecepatan diturunkan ±35%, joystick tetap analog, jongkok mengunci kecepatan + bersembunyi di balik barang, meter pendengaran, langkah penjaga dengan aturan yang sama, siluet dan kilau lampu penjaga, pose jongkok baru. Uji otomatis jadi 19 skenario (ditambah: satu langkah hanya menoleh, jalan sangat pelan senyap, sembunyi di balik peti, siluet dan kilau lampu).
  - Penyesuaian setelah review 2B:
    - Penjaga: visibilitas dari lima titik badan, siluet pekat yang memudar menurut jarak, ikon tidak lagi menembus dinding, senter penjaga tidak membuka peta, pudar dan kamera tidak bergantung frame rate.
    - Joystick: zona mati 12%, ring pindah ke bawah jari kalau sentuhan dimulai di luar ring, sprint dari 1,45× ring (bertahan sampai 1,25×), lingkaran kecil di dalam ring menandai zona senyap (< 30% kecepatan jalan). Keyboard: tahan Z untuk jalan pelan.
    - Stealth: senter pemain yang menyinari penjaga disadari dari arah mana pun, tepi sorotan penjaga mengisi meter lebih lambat, suara langkah jalan mengikuti akar kecepatan.
    - Setelah playtest berikutnya: siluet penjaga tampil di seluruh garis pandang (bukan hanya 4 C), bayangan posisi terakhir, pose lari.
    - Jangkauan kaki mengikuti panjang langkah (4.1b). Uji otomatis jadi 33 pemeriksaan dan memakai waktu game, bukan waktu nyata.
- **2C: Sembunyi, pengalihan, tujuan**
  - Lemari (5.4) dan botol (6.1).
  - **Objektif minimal (dimajukan dari MVP):** kunci di 1 dari 3 titik acak (gudang NW, laundry, gudang SE), lalu keluar lewat pintu utama di ujung utara koridor. Mengambil kunci membuat checkpoint baru.
  - Status 2C:
    - ✔ Lemari: SEMBUNYI / KELUAR, aman kalau tidak terlihat, ditarik keluar kalau terlihat masuk (5.4).
    - ✔ Botol: 2 botol, AMBIL, bidik dengan menyeret tombol LEMPAR (garis lintasan + lingkaran titik jatuh, seret kembali untuk batal), animasi lempar dengan IK lengan kanan, pecahan kaca, penjaga menyelidiki (6.1).
    - ✔ Kunci dan pintu keluar: teks objektif di atas layar, quick slot botol dan kunci, pintu terkunci tanpa kunci ("Pintu terkunci"), checkpoint di titik kunci (kunci tetap dibawa setelah health habis), layar **BERHASIL KELUAR** dengan waktu, jumlah tertangkap dan tombol MAIN LAGI.
    - ✔ Tombol AKSI di HUD (label berubah: AMBIL / SEMBUNYI / KELUAR / KABUR) dan tombol LEMPAR di atasnya.
    - ✔ Uji otomatis: ditambah 7 skenario 2C (ambil botol, lempar dan penjaga menyelidiki, lemari tanpa terlihat, lemari terlihat lalu ditarik keluar, pintu terkunci, checkpoint kunci, misi selesai). Semua tunggu di uji juga dibatasi waktu nyata, karena jam game berhenti setelah misi selesai.
  - Penyesuaian setelah playtest 2C:
    - Performa: label tombol AKSI dan LEMPAR, ikon penjaga dan ikon tepi layar memanggil `setColor` setiap frame. Phaser menggambar ulang teks dan mengunggah teksturnya ke GPU setiap kali, walaupun warnanya sama. Sekarang warna hanya diganti kalau berubah (`src/text.ts`), dan label FPS diperbarui 2× per detik. Unggahan tekstur turun dari ±3,8 ke ±0,03 per frame, dan waktu JS per frame kembali ke level sebelum 2C.
    - Vignette lemari tanpa garis-garis, lemari bergoyang, ranjang sebagai tempat sembunyi (5.4), highlight depan tubuh (5.5).
    - Uji otomatis jadi 53 pemeriksaan (ditambah: lemari bergoyang lalu diam, vignette, sembunyi di kolong ranjang).
- Ditunda: environmental detection, penjaga yang mengenali umpan berulang, tipe musuh lain, kaleng/radio sebagai barang lempar.

**Phase 3 — Survival System**
- Health, stamina, battery.
- Looting dan inventory.
- Medical items.

**Phase 4 — Mission System**
- Mission selection dan objectives.
- Locked doors.
- Extraction.
- Mission rating.

**Phase 5 — Content Production**
- Variasi lokasi, musuh, karakter.
- Progression dan campaign.

**Phase 6 — Polish & Release**
- Animasi, audio, UI final.
- Performance optimization.
- Bungkus dengan Capacitor, uji di perangkat Android.

---

## 17. MVP — VERSI PERTAMA

Konten:
- 1 karakter.
- 1 lokasi: Abandoned Apartment.
- 1 tipe musuh: Security Guard.
- 1 jenis misi: Find Key & Escape (kunci di 1 dari 3 titik).
- Sistem senter + radius dekat.
- Fog of war 3 zona.
- Deteksi visual dan deteksi suara.
- 1 item distraksi: Botol.
- Looting sederhana.
- Health + aturan tertangkap + checkpoint.
- 1 titik ekstraksi.

Skenario: pemain memasuki apartemen yang dijaga satu orang. Kunci pintu keluar ada di salah satu ruangan. Pemain menjelajahi apartemen, mencari kunci, menghindari penjaga, memakai botol untuk mengalihkan perhatian, lalu keluar lewat pintu utama.

Jika versi ini sudah menyenangkan, barulah diperluas.

---

## 18. KEPUTUSAN DESAIN YANG SUDAH DIKUNCI

| No | Pertanyaan | Keputusan | Alasan |
|---|---|---|---|
| 1 | Apakah pemain boleh melawan musuh? | **Tidak ada combat** di MVP. Alat non-lethal langka (stun/perangkap) dipertimbangkan setelah MVP, sebagai consumable yang menimbulkan suara | Sesuai visi: "melewati penjaga", bukan "mengalahkan penjaga" |
| 2 | Konsekuensi saat tertangkap? | **Health berkurang + kesempatan kabur. Health 0 → checkpoint terakhir.** Misi pelarian setelah ditangkap disimpan untuk campaign | Sistem Health tetap berguna, dan misi 12 menit tidak diulang dari awal |
| 3 | Bentuk layout? | **Hybrid** (Bagian 10.0) | Stealth butuh garis pandang dan patroli yang dirancang manual |
| 4 | Mode permainan? | **Single player saja** | Co-op memengaruhi hampir semua sistem dan melipatgandakan biaya |
| 5 | Perilaku kamera? | **Fixed top-down 90°, tidak berputar, + look-ahead halus.** Zoom dinamis sebagai polish | Pemain bisa mengingat layout. Sesuai referensi Bullet Echo |

**Visi akhir:** DARK TRACE harus membuat pemain merasa selalu satu langkah dari bahaya. Bukan karena musuhnya kuat, melainkan karena setiap suara, cahaya, pintu, dan keputusan bisa mengubah situasi.

Kita ingin pemain berpikir: *"Bisakah saya melewati penjaga itu tanpa diketahui?"* Bukan: *"Bagaimana cara mengalahkan penjaga itu?"*

---

## 19. PERTANYAAN TERBUKA

Sudah terjawab (v1.1):
- Teknologi: TypeScript + Phaser 4. ✔
- Art direction: berwarna, muted/pudar. ✔
- Trace system: ya (Bagian 3.5). ✔
- Playtest: pengguna akan membuat repository GitHub. ✔

Masih terbuka:
1. **Aset final**: cukup dengan kode, atau furnitur dan karakter diganti gambar AI pada Phase 5 (Bagian 15.5)?
