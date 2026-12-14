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
- **Diam:** karakter tidak membeku. Ia bernapas (±4 detik per napas, badan ±1,5%, lengan menggantung ikut bergerak 0,3 unit), kepala bergerak sedikit (±1,7°) dan berat badan berpindah pelan ke kiri-kanan (±0,7 unit).
- **Berbelok:** kepala dan arah senter langsung mengikuti arah hadap, badan menyusul (tertinggal paling banyak 20°), kaki paling akhir (paling banyak 43°). Saat berdiri, kaki tetap menapak selama arah hadap berubah kurang dari ±26°. Lebih dari itu kaki melangkah kecil di tempat.
- **Ritme:** panjang langkah bertambah dengan kecepatan (34 unit + 0,18 × kecepatan): ±56 unit (0,9 C, 2,2 langkah/detik) untuk penjaga dan 70 unit (1,1 C, 2,9 langkah/detik) untuk pemain. Fase langkah dihitung dari jarak yang benar-benar ditempuh, sehingga animasi berhenti saat menabrak dinding dan melambat saat joystick hanya didorong sedikit. Saat berhenti, langkah diselesaikan dulu sampai kedua kaki merapat.
- **Akselerasi:** pemain mencapai kecepatan penuh dan berhenti dalam ±0,15 detik. Penjaga melambat sebelum titik berhenti dan mulai pelan lagi setelahnya.
- **Jejak kaki penjaga** (Bagian 3.5) dibuat tepat di posisi kaki yang menapak.

Pratinjau pose: `docs/playtest/10_rig_preview.png` (baris 1: senter diangkat, baris 2: senter diturunkan, baris 3: penjaga; 8 fase langkah per baris).

### 4.2 Movement Parameters

Angka berikut adalah target awal untuk prototipe, bukan hasil pengujian.

| Parameter | Nilai awal |
|---|---|
| Normal speed | 3.0 m/s |
| Sneak speed | 1.5 m/s |
| Sprint speed | 4.8 m/s |
| Stamina | 100 |
| Sprint drain | 20/detik |
| Stamina recovery | 12/detik |

Nilai perlu disesuaikan berdasarkan ukuran ruangan, durasi misi, dan kenyamanan kontrol.

### 4.3 Skema Kontrol [USULAN]

Orientasi landscape, dua jempol.

| Aksi | Kontrol |
|---|---|
| Gerak | **Fixed joystick** di kiri bawah (diubah dari floating setelah playtest Phase 1). Sentuhan dihitung kalau dimulai di dekat ring (1,6× radius) atau di zona kiri bawah, dan arahnya selalu diukur dari pusat ring |
| Melihat sekitar | **Geser di separuh kanan layar** (di luar tombol). Karakter menghadap ke arah geseran, jadi senter ikut berputar, dan kamera bergeser hingga ±2,2 C ke arah itu untuk mengintip. Lepas jari: arah hadap kembali mengikuti gerak dan kamera kembali ke karakter. Bisa dipakai sambil berjalan |
| Sprint | Dorong joystick melewati ring luar. Tidak perlu tombol |
| Crouch | Tombol toggle |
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

**A. Visual Detection**

Musuh memiliki:
- Jarak pandang.
- Sudut penglihatan.
- Kondisi pencahayaan (pemain dengan senter menyala lebih mudah terlihat).
- Penghalang visual (dinding, dihitung dengan *line of sight*).

Deteksi visual tidak instan. Meter deteksi terisi selama pemain berada di kerucut pandang musuh. Kecepatannya bergantung pada jarak, crouch, dan senter.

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

### 5.3 Tertangkap & Konsekuensi [DIKUNCI]

- Pemain **tidak bisa melawan** (Bagian 18, keputusan 1).
- Saat penjaga dalam state Pursuit menjangkau pemain, pemain **tertangkap**: health berkurang (nilai awal: 35), pemain terdorong lepas, lalu mendapat jeda singkat tanpa bisa tertangkap lagi (sekitar 1,5 detik) untuk kabur.
- Penjaga tetap di state Pursuit. Jika pemain berhasil memutus garis pandang dan bersembunyi, penjaga masuk ke Search.
- **Health 0** → pemain kembali ke **checkpoint terakhir**.
- Checkpoint dibuat setiap kali objektif selesai, ditambah satu di awal misi.
- Tertangkap dan kembali ke checkpoint mengurangi rating misi.

---

## 6. DISTRACTION SYSTEM

Sistem pengalihan perhatian akan menjadi fitur khas DARK TRACE.

### 6.1 Throwable Items

- **Glass Bottle**: suara benturan untuk menarik penjaga.
- **Tin Can**: pengalihan perhatian sederhana.
- **Portable Radio**: menghasilkan suara selama durasi tertentu.
- **Noise Maker**: menghasilkan suara otomatis di area target.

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

**Phase 2 — Stealth Mechanics**
- Meter deteksi visual.
- Sound detection.
- Enemy investigation dan search.
- Crouch dan sprint.
- Hiding spots.
- Distraction item (botol).
- Aturan tertangkap + checkpoint.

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
