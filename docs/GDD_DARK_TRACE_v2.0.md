# GAME DESIGN DOCUMENT — DARK TRACE

**Concept GDD v2.0** · Mobile · Single Player · Contract Based

> **Perubahan dari v1.1 (arah baru: stealth berbasis kontrak)**
> - Konsep diganti dari *tactical stealth survival* menjadi **tactical stealth berbasis kontrak**: pemain adalah operator bayaran yang menyusup ke lokasi yang terus bereaksi terhadap tindakannya (pengantar, Bagian 1–2).
> - Sistem baru: kondisi lokasi dan sumber cahaya (3.6), eskalasi lokasi dan polisi (5.6), saksi dan laporan (5.7), serangan senyap (5.8), tubuh (5.9).
> - Keputusan terkunci no. 1 dibuka dan diganti: pemain bisa **melumpuhkan dan membunuh** lewat serangan senyap, tanpa adu tembak (Bagian 18).
> - Bagian 7–14 ditulis ulang: perlengkapan, kondisi operator, tipe NPC, kontrak dan lokasi, bayaran dan rating, progression, HUD, audio.
> - Roadmap baru mulai Phase 3: satu kontrak pertama yang lengkap (*vertical slice*) di apartemen yang sudah ada (Bagian 16–17).
> - Keputusan setelah review: health 0 = kontrak diulang dari awal (tanpa checkpoint), tombol AKSI hanya muncul dekat objek, baterai dihapus dari MVP, bayaran dalam dolar dan tampil di layar hasil, kontrak awal 5–8 menit.
> - Sistem Phase 1–2 (kamera, cahaya, fog, gerak, deteksi, sembunyi, botol) tetap dipakai tanpa perubahan. Nomor bagiannya juga tetap, karena kode merujuk ke nomor itu.
>
> Penanda status: **[DIKUNCI]** = sudah diputuskan. **[USULAN]** = rekomendasi yang belum dikonfirmasi. Angka bertanda [USULAN] adalah nilai awal untuk prototipe dan akan disetel saat playtest.

---

## DARK TRACE

**Tactical Stealth Contracts**

*Read the house. Leave no trace. Get paid.*

DARK TRACE adalah game mobile top-down tactical stealth berbasis kontrak. Pemain adalah operator bayaran yang menerima kontrak dari klien. Tergantung kontraknya, ia bertindak sebagai pencuri, penyusup, pengumpul informasi, atau pembunuh bayaran.

Setiap lokasi hidup dan bereaksi. Rumah pejabat korup, kantor, atau klub malam punya penghuni dengan rutinitas, satpam, lampu yang menyala atau mati, dan telepon. Pemain yang terlalu berisik membuat seseorang curiga. Orang itu bisa mulai mencari, membangunkan yang lain, atau menelepon polisi. Situasi memburuk secara bertahap dan terlihat jelas, dan pemain harus menyesuaikan rencananya: menyelesaikan kontrak dengan lebih hati-hati, atau keluar sebelum terlambat.

Game ini mengadopsi beberapa prinsip desain Bullet Echo: kamera top-down, limited visibility, pembacaan situasi melalui informasi visual, dan kontrol mobile yang sederhana. Identitas gameplay DARK TRACE adalah stealth lewat cahaya dan suara, di lokasi yang bereaksi.

---

## 1. GAME OVERVIEW

### 1.1 Informasi dasar

| Elemen | Deskripsi |
|---|---|
| Nama | DARK TRACE |
| Genre | Tactical Stealth, berbasis kontrak |
| Platform | Android / iOS (prototipe dimainkan di browser ponsel) |
| Mode | Single Player **[DIKUNCI]** |
| Kamera | Top-down penuh (90°), datar, tidak berputar **[DIKUNCI]** |
| Orientasi | Landscape **[DIKUNCI]** |
| Visual | Stylized 2D top-down, flat, berwarna pudar/muted untuk kesan tegang (terinspirasi Bullet Echo) **[DIKUNCI]** |
| Struktur | Kontrak di lokasi yang dirancang tangan, dengan kondisi yang berubah (Bagian 10) **[DIKUNCI]** |
| Tema | Kriminal modern, kota yang korup, suspense |
| Target sesi | 5–8 menit per kontrak awal, sampai 15 menit untuk lokasi besar |
| Kontrol | Fixed joystick + tombol aksi kontekstual (Bagian 4.3) |
| Teknologi | TypeScript + Phaser 4 (web), dibungkus Capacitor untuk Android/iOS **[DIKUNCI]** |

### 1.2 Pilar utama gameplay

1. **Baca situasi**: cahaya, suara, rutinitas penghuni, dan jalur patroli memberi tahu pemain kapan dan ke mana harus bergerak.
2. **Lokasi yang bereaksi**: setiap kesalahan menaikkan tingkat bahaya lokasi (Bagian 5.6). Situasi tidak pernah diam, dan pemain selalu tahu kenapa situasi berubah.
3. **Bebas memilih pendekatan**: beberapa jalan masuk, beberapa cara mencapai tujuan, beberapa jalan keluar. Tidak ada satu solusi wajib.
4. **Profesional yang bersih**: kerjakan kontraknya, jangan lebih. Korban selain target, saksi, dan polisi memotong bayaran (Bagian 11).
5. **Manfaatkan lingkungan**: lampu, sekring, pintu, telepon, dan barang di sekitar adalah alat untuk menciptakan peluang.

---

## 2. GAMEPLAY CORE LOOP

**Terima kontrak → masuk lokasi → tentukan pendekatan → menyusup → selesaikan tujuan → hadapi perubahan situasi → keluar → terima hasil.**

1. **Terima kontrak**: briefing dari klien. Tujuan utama, tujuan tambahan, bayaran, kondisi lokasi (siang atau malam, listrik), dan intel yang tersedia (Bagian 10.3). Pemain memilih perlengkapan yang dibawa (Bagian 7).
2. **Masuk lokasi**: pemain memilih titik masuk yang tersedia.
3. **Tentukan pendekatan**: mengamati dulu. Di mana satpam, di mana penghuni, ruangan mana yang terang, di mana telepon.
4. **Menyusup**: bergerak di gelap, menghindari sorotan dan ruangan terang, bersembunyi, mengalihkan perhatian, melumpuhkan bila perlu.
5. **Selesaikan tujuan**: mencuri, memasang, memotret, atau menghabisi target.
6. **Hadapi perubahan situasi**: tingkat bahaya lokasi naik saat pemain membuat kesalahan. Penghuni mencari, seseorang menelepon, polisi datang dan berpatroli. Situasi bisa memburuk sebelum atau sesudah tujuan selesai.
7. **Keluar**: lewat salah satu titik keluar. Polisi tidak membuat kontrak gagal, tetapi membuat tujuan dan jalan keluar jauh lebih sulit dicapai.
8. **Terima hasil**: rating, bayaran, bonus, dan potongan (Bagian 11).

Hal yang harus dipertahankan: pemain selalu bebas memilih pendekatan. Contoh untuk melewati satpam di depan ruang kerja:
- Menunggu sampai satpam berpatroli menjauh.
- Melempar botol ke ruangan sebelah.
- Mematikan sekring supaya satpam pergi memeriksa panel listrik.
- Masuk lewat jalur lain (dapur, laundry).
- Melumpuhkannya dari belakang, lalu menyembunyikan tubuhnya.

Tiap cara punya risiko berbeda, dan tidak ada satu solusi wajib untuk setiap situasi.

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
- Senter tidak memakai baterai di MVP (Bagian 8). Harga menyalakan senter adalah terlihat.

Senter tidak boleh wajib. Pemain harus bisa menyelinap dalam gelap hanya dengan radius dekat dan pengetahuan tentang layout.

Lokasi juga punya sumber cahaya lain: lampu ruangan dan cahaya siang (Bagian 3.6). Area yang diterangi sumber itu ikut menjadi Visible selama berada di garis pandang pemain.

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

### 3.6 Kondisi lokasi dan sumber cahaya [USULAN]

Sampai Phase 2 seluruh lokasi gelap dan satu-satunya cahaya adalah dua senter. Di v2.0 cahaya menjadi bagian dari kondisi kontrak.

**Kondisi kontrak** (dipilih di briefing, Bagian 10):

| Kondisi | Cahaya | Akibat untuk stealth |
|---|---|---|
| Malam, listrik nyala | Sebagian ruangan berlampu (ruang tamu dan dapur di apartemen), kamar dan koridor gelap | Gelap dan terang bercampur. Pemain merencanakan rute lewat ruangan gelap |
| Malam, listrik mati | Semua gelap, hanya senter | Seperti Phase 2. Penghuni dan satpam memakai senter |
| Siang (Phase 4) | Ruangan berjendela terang, ruangan tanpa jendela redup | Gelap jarang. Stealth bergantung pada garis pandang, penghalang, jadwal NPC, dan zona terlarang |

**Lampu ruangan.**
- Tiap ruangan berlampu punya satu saklar di dekat pintunya. Lampu menerangi seluruh ruangan itu (terhalang dinding, tidak tembus pintu).
- Di area terang, pemain dianggap "terlihat jelas": penjaga di kerucut pandangnya melihat pemain sampai 400 u dengan laju meter 70/detik (sama dengan kondisi senter pemain menyala, Bagian 5.1 A). Jongkok di balik barang tetap menyembunyikan (5.4).
- Bagian ruangan terang yang ada di garis pandang pemain menjadi Visible, dan diingat sebagai Explored (pemain benar-benar melihatnya). Diubah saat 3A: sebelumnya ditulis lampu tidak membuka peta.
- Lampu digambar dengan cara yang sama dengan senter (masker cahaya + cahaya hangat lembut), lebih rata dan lebih pucat.

**Saklar dan sekring** (alat pemain):
- **Saklar** (AKSI: MATIKAN / NYALAKAN LAMPU): bunyi klik 1 C. NPC yang melihat lampu yang seharusnya menyala kini mati menjadi Curiga dan datang menyalakannya lagi (deteksi lingkungan, 5.1 C). Ini pengalih yang bagus, tapi memberi tahu bahwa ada sesuatu.
- **Sekring** di panel listrik (laundry, garasi, atau gudang): mematikan semua lampu. Semua NPC menjadi Curiga. Satpam pergi ke panel untuk menyalakannya lagi (butuh ±20 detik), penghuni menyalakan senter atau HP. Ini umpan besar yang hanya bisa dipakai sekali per kontrak tanpa menaikkan eskalasi.

**Siang hari (Phase 4).** Gelap jarang, jadi alat stealth lain harus kuat:
- **Zona terlarang.** Di area publik (halaman, ruang tamu saat ada tamu) pemain tidak langsung dicurigai. Di area pribadi (ruang kerja, kamar tidur, brankas) pemain langsung dicurigai begitu terlihat.
- Jadwal NPC, penghalang, dan bayangan dari furnitur besar.
- Penyamaran (Bagian 18, keputusan 7) dibuat setelah siang hari berjalan.

---

### 3.7 Matriks visual gelap dan terang (audit setelah 3A) [DIKUNCI]

Perbandingan visual: `docs/playtest/28_light_audit.png` (sesudah) dan `28_light_audit_before.png` (sebelum), dibuat dengan `tools/light_audit.cjs`. "Terlihat" = berapa persen gambar lantai tembus fog (0% = hitam).

| No | Area | Di layar | HUD | Penjaga melihat pemain di sini |
|---|---|---|---|---|
| 1 | Belum dijelajahi | Hitam (0%) | – | Menurut aturan baris lain |
| 2 | Memori, tidak diterangi | 50%, gelap netral (tint biru dicoba lalu dibatalkan setelah playtest) | – | – |
| 3 | Radius dekat, senter mati | 86% | GELAP | Gelap: 96 u, jongkok 64 u |
| 4 | Sorotan senter pemain di gelap | 100% dekat, ±65% di ujung, + cahaya hangat | SENTER MENYALA | 300 u. Cahayanya di dinding dan lantai dicurigai |
| 5 | Ruangan terang, dalam garis pandang | 94% + cahaya hangat pucat | TERANG | 400 u |
| 6 | Cahaya merembes dari pintu ruangan terang | 40 u ke ruangan sebelah, memudar dari pintu | TERANG di 20 u pertama | 400 u di 20 u pertama |
| 7 | Ruangan terang + senter pemain | 94–100%. Sorotan hampir tidak terlihat (garis tepi dicoba lalu dibatalkan) | TERANG | 400 u. Cahaya senter di ruangan terang tidak dicurigai |
| 8 | Memori ruangan yang terakhir terlihat terang | ±62% + cahaya hangat tipis. Diperbarui setiap kali ruangan itu terlihat lagi (terang atau gelap) | – | – |
| 9 | Sorotan senter penjaga | Seperti baris 4, juga di area belum dijelajahi. Tidak masuk memori. Di ruangan terang sorotannya hampir tidak terlihat | – | – |
| 10 | Penjaga | Gelap: siluet biru gelap + halo. Di cahaya mana pun: penuh | – | – |
| 11 | Bersembunyi (lemari, ranjang) | Vignette | TERSEMBUNYI | Tidak terlihat |

Indikator HUD ada di bawah bar stamina: ikon mata yang makin terbuka dari GELAP ke TERANG, dengan nama tingkatnya.

**Kesalahan yang ditemukan dan diperbaiki:**
- Kilau barang di atas fog bisa terlihat menembus dinding di ruangan terang. Sekarang butuh garis pandang.
- Saat listrik padam (kondisi atau sekring dicabut) saklar tetap ditawarkan dan hanya berbunyi klik. Sekarang tidak ditawarkan.

**Masalah keterbacaan yang ditemukan dan solusinya:**
- A. Memori ruangan terang sama dengan memori gelap → baris 8.
- B. Pemain tidak tahu seberapa terlihat dirinya, dan batas terang di pintu tajam → indikator HUD dan cahaya merembes (baris 6). Bagian rembesan yang dihitung terang sama dengan bagian yang terlihat terang, supaya layar dan aturan tidak berbeda.
- C. Sorotan senter hilang di ruangan terang. Garis tepi sorotan dan kerucut pandang penjaga sudah dicoba, lalu **dibatalkan** setelah playtest (tidak disukai). Masih terbuka: cara lain membaca arah pandang penjaga di ruangan terang.
- D. Tint biru dingin untuk memori sudah dicoba, lalu **dibatalkan** setelah playtest. Memori tetap gelap netral. Bagian 3.4 (tint kebiruan) tidak berlaku lagi.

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
| Interact | Tombol terbesar, kontekstual: AMBIL / SEMBUNYI / KELUAR / BUKA / GELEDAH / MATIKAN LAMPU / SERET / KABUR. Aksi panjang (lockpick, menggeledah, melumpuhkan) memakai *hold*. **Hanya muncul saat ada objek dalam jangkauan** (fade in 0,15 detik), di posisi yang selalu sama, lalu hilang lagi [DIKUNCI] |
| Serangan senyap | Hanya muncul saat pemain di belakang NPC yang tidak sadar (Bagian 5.8): AKSI menjadi **LUMPUHKAN**, dan tombol kecil kedua **HABISI** muncul di sebelahnya. Keduanya *hold* [USULAN, perlu mockup] |
| Throw | Tekan lalu seret dari tombol untuk membidik (garis lintasan tampil), lepas untuk melempar, seret kembali ke tombol untuk batal |
| Flashlight | Tombol toggle kecil |
| Inventory | Quick slot di sisi kanan, ketuk untuk memakai |
| Arah hadap | Mengikuti geseran "melihat sekitar" kalau sedang dipakai. Kalau tidak, mengikuti arah gerak. Saat diam, tetap ke arah terakhir |

Tidak memakai stick kanan untuk membidik seperti Bullet Echo, karena tidak ada adu tembak. Serangan hanya serangan senyap jarak dekat (Bagian 5.8). Fungsi sisi kanan layar adalah melihat sekitar: memutar senter dan mengintip dengan kamera, tanpa harus berjalan ke arah itu.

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

**C. Environmental Detection** [USULAN, Phase 3]

Di v2.0 ini menjadi bagian inti, karena lokasi harus bereaksi terhadap jejak pemain, bukan hanya terhadap pemain. NPC yang melihat (dengan aturan cahaya yang sama seperti melihat pemain) salah satu tanda ini bereaksi:

| Tanda | Reaksi NPC | Eskalasi (5.6) |
|---|---|---|
| Lampu yang seharusnya menyala kini mati | Curiga, datang menyalakan | — |
| Pintu yang seharusnya tertutup kini terbuka | Curiga, memeriksa ruangan | — |
| Pecahan kaca, barang jatuh | Investigating | Naik ke Curiga |
| Laci atau lemari tergeledah, brankas terbuka, barang hilang | Investigating, lalu lapor | Naik ke Waspada |
| Orang pingsan | Membangunkannya | Naik ke Waspada |
| Mayat | Lari dan menelepon polisi | Naik ke Waspada, panggilan polisi dimulai |

Tiap NPC menyimpan apa yang "normal" (lampu nyala, pintu tertutup) dari rutinitasnya, jadi tanda hanya berarti kalau NPC itu tahu keadaan sebelumnya.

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

- Pemain tidak bisa melawan secara terbuka. Serangan senyap (5.8) hanya bisa dilakukan dari belakang NPC yang tidak menyadari pemain (Bagian 18, keputusan 1).
- Polisi menangkap lebih keras: health −50 [USULAN].
- Nilai awal [USULAN Phase 2]: health 100. Tertangkap = jarak antar tepi badan ≤ 12 u saat Pursuit (penjaga menjangkau). Pemain terdorong 60 u menjauh, penjaga tertegun 0,8 detik, pemain kebal 1,5 detik.
- Saat penjaga dalam state Pursuit menjangkau pemain, pemain **tertangkap**: health berkurang (nilai awal: 35), pemain terdorong lepas, lalu mendapat jeda singkat tanpa bisa tertangkap lagi (sekitar 1,5 detik) untuk kabur.
- Penjaga tetap di state Pursuit. Jika pemain berhasil memutus garis pandang dan bersembunyi, penjaga masuk ke Search.
- **Health 0** → **kontrak gagal dan diulang dari awal** (v2.0, menggantikan checkpoint). Tidak ada bayaran.
- Saat mengulang, intel yang sudah dibuka (denah, Bagian 10.3) tetap tersimpan, jadi percobaan berikutnya lebih cepat. Kondisi acak (letak barang, jadwal) diacak ulang.
- Tertangkap tanpa gagal mengurangi rating dan bayaran (Bagian 11).
- Checkpoint Phase 1–2 (awal level, titik kunci 2C) dihapus di Phase 3D.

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

### 5.6 Eskalasi lokasi [USULAN, Phase 3]

Selain status tiap NPC (5.2), lokasi punya **tingkat bahaya bersama**. Ini sistem yang membuat lokasi terasa hidup.

| Tingkat | Pemicu (contoh) | Akibat |
|---|---|---|
| **Tenang** | — | Rutinitas normal |
| **Curiga** | NPC Investigating tanpa menemukan apa-apa, pecahan kaca, sekring dimatikan | NPC berjalan lebih waspada (laju meter ×1,2), lebih sering berhenti dan melihat sekeliling, satpam memeriksa ruangan di dekatnya |
| **Waspada** | Pemain terlihat jelas (Pursuit), barang hilang ditemukan, orang pingsan ditemukan | Semua NPC tahu ada penyusup. Satpam mencari aktif, penghuni mengunci diri atau berkumpul, lampu dinyalakan, pintu utama dikunci. Seseorang mulai berusaha menelepon |
| **Polisi dipanggil** | Panggilan telepon selesai (5.7), mayat ditemukan | Hitungan mundur 60 detik sampai polisi tiba, tampil di HUD |
| **Polisi di lokasi** | Hitungan habis | 2 polisi masuk, berpatroli dan mencari secara sistematis. 1 polisi menjaga pintu utama. Polisi membawa senter lebih kuat |

Aturan:
- **Terbaca.** Tingkat bahaya selalu tampil di HUD (Bagian 13), dengan pesan singkat penyebabnya ("Penghuni curiga", "Seseorang menelepon polisi!"). Pemain harus selalu tahu kenapa situasi memburuk.
- **Bisa turun, terbatas.** Curiga turun ke Tenang setelah 45 detik tanpa kejadian baru. Waspada turun ke Curiga setelah 90 detik. Setelah polisi dipanggil, tingkat tidak turun lagi.
- **Tidak menggagalkan kontrak** (Bagian 18, keputusan 2). Polisi membuat tujuan dan jalan keluar jauh lebih sulit, dan memotong bayaran (Bagian 11).
- **Bisa dicegah.** Panggilan bisa dihentikan (5.7). Pemain yang cepat dan tenang masih bisa menyelamatkan situasi.

### 5.7 Saksi dan laporan [USULAN, Phase 3]

Informasi berpindah antar NPC. Rantai ini membuat lokasi bereaksi, dan memberi pemain titik untuk memutusnya.

- **Penghuni sipil yang melihat pemain** tidak mengejar. Ia berteriak (suara 6 C, membuat NPC di sekitar Curiga), lari ke satpam atau ke telepon terdekat.
- **Melapor ke satpam**: penghuni berjalan ke satpam. Setelah tiba, eskalasi naik ke Waspada dan satpam pergi ke titik terakhir pemain terlihat.
- **Menelepon polisi**: NPC berjalan ke telepon rumah, atau memakai HP-nya setelah berdiri diam 3 detik. Panggilan berlangsung 8 detik, dengan ikon telepon di atas kepala NPC dan bar progres. Setelah selesai, eskalasi menjadi Polisi dipanggil.
- **Memutus rantai:**
  - Melumpuhkan NPC yang sedang menelepon atau berjalan untuk melapor.
  - Memotong kabel telepon di kotak telepon (AKSI, tahan 2 detik): telepon rumah mati.
  - Mengambil HP penghuni yang tergeletak (AKSI: AMBIL).
  - Penghuni yang tidak punya HP dan teleponnya mati harus mencari satpam.
- Satpam memakai radio. Satpam yang melihat pemain langsung menaikkan eskalasi ke Waspada, tanpa jalan kaki, dan baru menelepon polisi kalau kehilangan pemain dalam Search.

### 5.8 Serangan senyap [USULAN, Phase 3]

Pemain bisa **melumpuhkan** atau **membunuh** NPC (Bagian 18, keputusan 1). Tidak ada adu tembak, dan serangan hanya bisa dilakukan kalau NPC tidak menyadari pemain.

- **Syarat:** pemain di belakang NPC (di luar kerucut pandang ±0,9 rad), jarak antar tepi badan ≤ 30 u, NPC tidak sedang Pursuit dan tidak melihat pemain.
- **Lumpuhkan** (AKSI, tahan 1,2 detik): suara 1,5 C. NPC pingsan sampai kontrak selesai, kecuali dibangunkan NPC lain (5.1 C). NPC yang dibangunkan mengingat pemain dan menjadi saksi.
- **Habisi** (tombol HABISI, tahan 0,8 detik): lebih cepat, suara 2 C, permanen. Mayat yang ditemukan langsung memulai panggilan polisi. Membunuh selain target memotong bayaran besar (Bagian 11).
- **Gagal:** kalau NPC berbalik atau NPC lain melihat selama tombol ditahan, serangan batal. NPC itu langsung Pursuit (satpam) atau berteriak dan lari (sipil).
- **Polisi** tidak bisa diserang (terlalu berbahaya, mereka berdua dan bersenjata). Pemain hanya bisa menghindari mereka [USULAN].
- Animasi memakai IK rig pemain: kedua tangan ke leher NPC, NPC jatuh. Sprite tubuh tergeletak dibuat dari layer rig NPC.

### 5.9 Tubuh [USULAN, Phase 3]

- NPC pingsan atau tewas meninggalkan tubuh di lantai.
- **SERET** (AKSI di dekat tubuh): pemain menyeret tubuh dengan kecepatan 50 u/detik. Tidak bisa sprint atau jongkok. Langkah terdengar seperti jalan.
- **Menyembunyikan:** tubuh bisa dimasukkan ke lemari atau kolong ranjang (5.4). Tempat itu lalu terisi, dan pemain tidak bisa bersembunyi di sana lagi.
- **Ditemukan:** NPC melihat tubuh dengan aturan cahaya yang sama seperti melihat pemain (5.1 A). Tubuh di ruangan gelap hanya terlihat dari dekat (96 u) atau kalau disorot senter. Tubuh di ruangan terang terlihat dari jauh.
- Reaksi saat tubuh ditemukan ada di 5.1 C.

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

Lingkungan adalah alat pengalih yang tidak perlu dibawa (Bagian 3.6, 5.1 C):

| Objek | Efek | Kapan tersedia |
|---|---|---|
| Saklar lampu | NPC yang tahu lampunya datang menyalakan | Phase 3 |
| Sekring | Semua lampu mati, satpam ke panel listrik ±20 detik | Phase 3 |
| Telepon rumah berdering (dari HP pemain, perlengkapan) | Penghuni terdekat datang mengangkat | Phase 4 |
| TV / radio dinyalakan | Penghuni datang mematikan, suara menutupi langkah di ruangan itu | Phase 4 |
| Alarm mobil di garasi | Satpam keluar memeriksa, eskalasi naik ke Curiga | Phase 4 |

### 6.3 Interaction Example

Satpam berdiri di depan ruang kerja tempat brankas berada. Ruang tamu di sebelahnya terang.
1. Pemain mematikan lampu ruang tamu dari saklar di koridor.
2. Satpam melihat ruang tamu gelap, menjadi Curiga, lalu berjalan ke saklar.
3. Pemain masuk ke ruang kerja lewat pintu dapur selama satpam membelakangi.
4. Satpam menyalakan lampu dan kembali ke posnya, sekarang lebih waspada.

Mekanik ini sebaiknya tidak selalu berhasil. Umpan yang sama untuk kedua kalinya menaikkan eskalasi ke Curiga, dan NPC tipe lanjutan (Bagian 9) mengenali umpan berulang.

---

## 7. PERLENGKAPAN & BARANG

### 7.1 Barang

| Kategori | Fungsi | Contoh | Dari mana |
|---|---|---|---|
| Kontrak | Tujuan kontrak | Flashdisk, dokumen, perhiasan, uang tunai | Lokasi |
| Pengalih | Mengalihkan NPC | Botol, koin, petasan kecil (Phase 4) | Dibawa atau lokasi |
| Alat | Membuka akses | Lockpick, pemotong kabel, penyadap, kamera | Dibawa |
| Medis | Memulihkan health | Perban | Dibawa atau lokasi |
| Barang lokasi | Kunci, kode, HP penghuni | Kunci pintu utama, kartu akses | Lokasi |

Kategori Survival (makanan, minuman) dari v1.1 dihapus. Tidak ada lapar dan haus.

### 7.2 Membawa barang [USULAN]

- **Perlengkapan dipilih sebelum masuk** (di briefing): misalnya lockpick, 2 botol, 1 perban. Ada batas bawaan supaya pemain harus memilih. Di MVP perlengkapannya tetap.
- **Quick slot dengan batas per jenis** (bukan tas 6 slot): botol 2, perban 2. Barang kontrak dan barang lokasi memakai slot sendiri. Tas berslot baru dibuat kalau jenis barang sudah banyak (Phase 5).
- **Uang tunai** yang ditemukan langsung masuk ke bayaran (Bagian 11), tidak memakai slot.

### 7.3 Menggeledah [USULAN, Phase 3]

- Laci, lemari dapur, meja kerja, dan kardus bisa digeledah: AKSI **GELEDAH**, tahan 1,5 detik, suara kecil 1 C per detik. Menggeledah dekat NPC berisiko.
- Barang yang sudah digeledah meninggalkan tanda (laci terbuka) yang bisa dilihat NPC (5.1 C).
- Isi lokasi memakai tabel tetap dengan sedikit acak, bukan kelangkaan Common sampai Special. Barang penting dijamin ada: tujuan kontrak selalu ada di salah satu titik kandidatnya, dan selalu ada minimal 1 botol di lokasi. Pemain harus selalu punya cara masuk akal untuk menyelesaikan kontrak.

---

## 8. KONDISI OPERATOR

- **Health**: berkurang saat tertangkap (5.3). Dipulihkan dengan perban: tahan 2 detik sambil diam, +35 (satu tangkapan) [USULAN].
- **Stamina**: hanya untuk sprint (4.2).
- **Senter tanpa baterai** [DIKUNCI untuk MVP]: senter tetap inti (bisa melihat, tapi terlihat), tapi tidak habis. Alasannya: senter sudah punya harga, kontrak pendek sudah punya tekanan waktu dari eskalasi, dan dengan aturan diulang dari awal kehabisan baterai terasa tidak adil. Baterai bisa kembali nanti sebagai kondisi kontrak tertentu atau pembeda perlengkapan.

---

## 9. NPC

Semua NPC memakai sistem persepsi yang sama (cahaya, suara, meter deteksi, Bagian 5). Yang berbeda adalah reaksi dan rutinitasnya.

| Tipe | Peran | Persepsi | Saat melihat pemain | Phase |
|---|---|---|---|---|
| **Penghuni** (sipil) | Pemilik rumah, keluarga, tamu | Standar, tanpa senter kecuali listrik mati | Berteriak, lari, melapor atau menelepon (5.7) | 3 |
| **Staf** (sipil) | Pembantu, sopir | Standar, hafal keadaan rumah (lebih cepat menyadari tanda, 5.1 C) | Sama dengan penghuni | 3 |
| **Satpam** | Penjaga lokasi | Seperti penjaga Phase 2, membawa senter dan radio | Mengejar, menangkap, lapor lewat radio | 3 (sudah ada) |
| **Target** | Orang yang dituju kontrak | Standar, kadang dikawal | Lari ke pengawal atau ruang aman | 4 |
| **Polisi** | Datang setelah dipanggil | Senter lebih kuat, laju meter ×1,3, mencari sistematis | Mengejar, menangkap (−50) | 3 |
| **Pengawal** | Melindungi target | Seperti satpam, lebih peka suara, sulit dialihkan | Mengejar | 5 |
| **Anjing** | Penjaga halaman | Penciuman, tidak terpengaruh gelap | Menggonggong (suara besar) | 5 |
| **CCTV** | Kamera | Kerucut pandang tetap atau berputar, dipantau dari ruang satpam | Satpam datang | 5 |

### 9.1 Rutinitas

- Tiap NPC sipil punya jadwal berulang: titik, aktivitas, durasi. Misalnya menonton TV 60 detik, ke dapur, ke kamar mandi, tidur. Rutinitas adalah informasi yang dibaca pemain.
- Aktivitas mengubah persepsi: NPC yang menonton TV menghadap TV, NPC yang tidur hanya bangun karena suara keras atau disorot senter.
- Rutinitas berubah saat eskalasi naik (5.6).

### 9.2 Parameter dan performa

Parameter per tipe: jarak pandang, sudut pandang, jarak dengar, kecepatan, durasi investigasi dan pencarian, reaksi (mengejar atau lari).

Target per lokasi: paling banyak 6–8 NPC aktif. NPC yang jauh dari pemain diperbarui lebih jarang. NPC sipil mungkin memakai rig yang lebih ringan dari pemain dan satpam (Bagian 15.4).

---

## 10. KONTRAK & LOKASI

### 10.0 Lokasi dirancang tangan, kondisi berubah [DIKUNCI]

Layout (dinding, ruangan, pintu, jalan masuk dan keluar, tempat sembunyi) dirancang manual. Yang berubah setiap kontrak:
- Kondisi: siang atau malam, listrik nyala atau mati (3.6).
- Letak barang kontrak (1 dari beberapa titik kandidat) dan isi laci.
- Jumlah dan jadwal penghuni, varian rute satpam.
- Pintu terkunci atau terbuka.

Satu lokasi dipakai untuk beberapa kontrak dengan tujuan dan kondisi berbeda.

### 10.1 Jenis kontrak

| Kontrak | Tujuan | Mekanik yang dibutuhkan | Phase |
|---|---|---|---|
| **Curi** | Ambil barang atau uang, lalu keluar | Menggeledah, brankas (kode, kunci, atau lockpick), barang kontrak | 3 |
| **Pasang penyadap** | Pasang alat di titik tertentu tanpa ketahuan | Interaksi lama di titik, tanpa jejak | 4 |
| **Ambil informasi** | Foto dokumen, salin data laptop, dengar percakapan | Kamera, laptop dengan kode | 4 |
| **Eliminasi** | Habisi target tanpa ketahuan | Target dengan jadwal, serangan senyap, tubuh, cara tidak langsung (racun, kecelakaan) | 4–5 |

Tiap kontrak punya 1 tujuan utama dan 0–2 **tujuan tambahan** (bonus): "jangan sampai polisi dipanggil", "tanpa korban", "ambil juga uang di brankas".

### 10.2 Lokasi

| Lokasi | Ukuran | Ciri | Phase |
|---|---|---|---|
| **Apartemen** (sudah ada) | Kecil, 10 ruangan | Satu satpam, satu penghuni, koridor sempit | 3 |
| **Rumah pejabat** | Sedang | Halaman, garasi, ruang kerja dengan brankas, pembantu, satpam, beberapa jalan masuk | 4 |
| **Kantor** | Sedang | Kartu akses, ruang server, CCTV, siang dengan karyawan | 5 |
| **Klub malam** | Besar | Keramaian di area publik, musik keras menutupi suara, ruang VIP | 5 |
| **Gudang pelabuhan** | Besar, luar ruangan | Kontainer, anjing, lampu sorot | 5 |

Lokasi luar ruangan butuh aset baru (aspal, rumput, pagar, mobil) dan aturan cahaya luar (lampu jalan, cahaya bulan).

### 10.3 Briefing dan intel

- Layar briefing: klien, tujuan, tujuan tambahan, bayaran dasar, kondisi lokasi, perlengkapan.
- **Intel**: sebagian diberikan klien, sebagian bisa dibeli dengan uang sebelum masuk (Phase 5): denah lokasi (layout terbuka di peta sebagai Explored), jadwal satpam, perkiraan letak barang. Intel mengurangi waktu menjelajah, tapi pemain tetap harus membaca situasi.
- Intel yang sudah dibuka tetap tersimpan saat kontrak diulang (5.3).
- Pemain memilih titik masuk dari titik yang tersedia.

### 10.4 Jalan masuk dan keluar

- Tiap lokasi punya minimal 2 titik masuk dan 2 titik keluar: pintu utama, pintu servis atau belakang, jendela, atap.
- Titik yang aman bisa menjadi berbahaya: saat polisi di lokasi, pintu utama dijaga, jadi pemain harus memakai jalan lain.
- Keluar sebelum tujuan selesai = kontrak dibatalkan, tanpa bayaran (Bagian 11).

### 10.5 Kontrak pertama: "Bukti di Lantai Tiga" (vertical slice, Phase 3) [USULAN]

- **Lokasi:** apartemen yang sudah ada.
- **Klien:** jurnalis yang ingin membongkar seorang pejabat.
- **Tujuan utama:** curi flashdisk berisi bukti dari apartemen milik orang kepercayaan pejabat itu. Flashdisk ada di 1 dari 3 titik (laci meja kerja, kotak di gudang, tas di kamar tidur), memakai sistem titik acak kunci 2C.
- **Tujuan tambahan:** ambil amplop uang (bonus), dan selesaikan tanpa polisi dipanggil.
- **NPC:** 1 satpam (penjaga Phase 2) dan 1 penghuni dengan rutinitas: ruang tamu (TV), dapur, kamar tidur. Penghuni punya HP yang ditaruh di meja saat menonton TV. Telepon rumah ada di ruang tamu, kotak telepon di laundry.
- **Kondisi:** malam listrik nyala (ruang tamu dan dapur berlampu), atau malam listrik mati. Sekring di laundry. Koridor sengaja dibiarkan gelap: koridor adalah jalur utama dan rute satpam, jadi kalau terang hampir tidak ada jalan aman dari titik masuk.
- **Masuk:** pintu servis di ujung selatan koridor (titik awal sekarang).
- **Keluar:** pintu servis, atau pintu utama di utara. Pintu utama terkunci; kuncinya ada di laci penghuni, atau dibuka dengan lockpick (tahan 4 detik, berbunyi). Ini mengganti objektif kunci dan pintu 2C.
- **Lemari, ranjang, dan botol** tetap.

---

## 11. HASIL KONTRAK & BAYARAN [USULAN]

Contoh layar hasil:

> **KONTRAK SELESAI — A**
> Bukti di Lantai Tiga · Apartemen, malam
> Waktu 06:12 · Eskalasi tertinggi: Curiga · Tertangkap 0× · Dilumpuhkan 1 · Tewas 0
> Bayaran $4.000 · Bonus amplop +$1.000 · Potongan −$200
> **Diterima $4.800**

**Rating:**
- **S**: eskalasi tidak pernah melewati Curiga, tidak ada korban, tidak tertangkap, semua tujuan tambahan selesai.
- **A**: eskalasi tidak melewati Waspada, tidak ada yang tewas selain target.
- **B**: polisi dipanggil, atau satu korban tewas selain target.
- **C**: selebihnya, tetapi tujuan utama selesai dan pemain keluar.
- **Dibatalkan**: pemain keluar sebelum tujuan utama selesai. Tidak ada bayaran.
- **Gagal**: health 0. Kontrak diulang dari awal, tanpa bayaran.

**Mata uang: dolar.** Di MVP bayaran tampil di layar hasil sebagai skor. Mulai Phase 5 uang dipakai untuk membeli perlengkapan dan intel (Bagian 12).

**Bayaran:** bayaran dasar × faktor rating (S 1,25 · A 1,0 · B 0,8 · C 0,6), ditambah bonus tujuan tambahan dan uang tunai yang ditemukan, dikurangi potongan:
- tiap NPC dilumpuhkan selain target −5%
- tiap NPC tewas selain target −30%
- tiap kali tertangkap −5%

Rating tidak mengutamakan kecepatan. Pemain yang pelan dan bersih mendapat nilai tertinggi.

---

## 12. OPERATOR & PROGRESSION [USULAN, Phase 5]

- **Uang** (dolar) dipakai membeli dan meningkatkan perlengkapan: lockpick lebih cepat, sepatu lebih senyap, penyadap, kamera, racun, seragam penyamaran.
- **Intel** dibeli sebelum kontrak (10.3). Pilihannya: bayar untuk informasi dan menerima bayaran bersih lebih kecil, atau masuk tanpa informasi.
- **Reputasi** naik dari rating. Reputasi membuka klien dan kontrak yang lebih sulit dan lebih mahal.
- **Daftar kontrak:** beberapa kontrak tersedia sekaligus dengan kondisi berbeda. Kontrak yang gagal atau dibatalkan bisa diambil lagi.
- **Spesialisasi operator** (setelah ada beberapa kontrak): misalnya lebih senyap, lebih cepat membuka kunci, atau lebih kuat melumpuhkan. Perbedaannya harus terasa sebagai gaya bermain, bukan syarat untuk menang.
- Save: localStorage (uang, reputasi, perlengkapan, kontrak selesai).

---

## 13. HUD & USER INTERFACE

| Komponen | Posisi |
|---|---|
| Health dan stamina | Kiri atas |
| Objektif kontrak | Tengah atas |
| **Tingkat eskalasi** (baru) | Tengah atas, di bawah objektif: ikon dan nama tingkat, warna makin merah, hitungan mundur polisi |
| Fixed joystick | Kiri bawah |
| Area "melihat sekitar" | Separuh kanan layar, di luar tombol |
| Indikator arah ancaman | Panah merah di samping karakter, menunjuk ke NPC yang sedang melihat pemain |
| Action buttons | Kanan bawah: JONGKOK, SENTER, LEMPAR selalu tampil. AKSI dan HABISI hanya muncul saat ada objek atau NPC dalam jangkauan |
| Quick slot | Sisi kanan |
| Ikon di atas NPC | "?" kuning, "!" merah, "?" abu-abu (5.5), ditambah ikon telepon dengan bar progres saat menelepon |

Tombol diskalakan dari sudut layar masing-masing, sehingga posisinya tetap menempel di tepi pada rasio layar apa pun. Ukuran acuan pada layar 1280×720 tetap dari mockup v3:

| Elemen | Ukuran |
|---|---|
| Tombol Interact (utama) | diameter ±145 px |
| Tombol lain (Crouch, Flashlight, Throw, Habisi) | diameter ±95 px |
| Joystick | diameter ±195 px |
| Quick slot | ±65 × 65 px |
| Teks HUD | 14–19 px |

Tambahan HUD Phase 3 (eskalasi, AKSI yang muncul dan hilang, HABISI, ikon telepon) dibuat sebagai mockup v5 sebelum diimplementasikan. Layar briefing dan layar hasil juga dibuat sebagai mockup dulu.

---

## 14. AUDIO DESIGN

Audio adalah sumber informasi gameplay, bukan hanya dekorasi. Semua informasi audio juga punya tanda visual (jejak kaki, lingkaran suara, ikon, teks), sehingga game tetap bisa dimainkan tanpa suara.

| Audio | Informasi |
|---|---|
| Langkah pemain dan NPC | Posisi dan aktivitas |
| Pintu, saklar, laci | Aktivitas di lokasi |
| Radio satpam | Satpam melapor, eskalasi naik |
| Teriakan dan ucapan singkat NPC ("Siapa di situ?") | Status NPC, juga tampil sebagai teks di atas kepala |
| Nada telepon dan percakapan | Seseorang sedang menelepon polisi |
| Sirene mendekat | Hitungan mundur polisi |
| TV, kulkas, dengung listrik | Suasana, dan suara yang bisa menutupi langkah |
| Musik latar | Berubah intensitas mengikuti tingkat eskalasi |

Audio spatial (stereo panning dan volume berdasarkan jarak) membantu memperkirakan arah suara. Audio dasar dikerjakan terpisah dari fase lain dan bisa disisipkan kapan saja (Bagian 16).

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

Sudah ada (Phase 1–2): Player Controller · Camera Follow · Visibility · Fog of War · Enemy AI · Sound Detection · Interaction · Checkpoint · Throw.

Baru di v2.0: sumber cahaya lokasi (lampu ruangan, saklar, sekring) di pipeline cahaya dan deteksi · tingkat eskalasi lokasi · NPC dengan rutinitas dan reaksi per tipe · saksi, laporan, telepon · polisi · serangan senyap dan tubuh · deteksi lingkungan · menggeledah · data kontrak (tujuan, kondisi, titik masuk dan keluar) · briefing dan hasil · save progression.

### 15.4 Target performa

- 60 FPS di browser ponsel kelas menengah. Mode 30 FPS untuk perangkat rendah.
- Visibility polygon dihitung ulang hanya saat pemain atau musuh bergerak.
- Musuh yang jauh diperbarui lebih jarang.
- Pooling untuk objek yang sering dibuat dan dihancurkan.
- **Banyak NPC (v2.0):** satu rig berisi ±25 gambar dan 5 pengecekan garis pandang per frame. Dengan 6–8 NPC, beban ini harus diukur di HP sejak Phase 3A. Opsi: rig ringan untuk NPC sipil, pengecekan visibilitas dibagi ke beberapa frame, NPC jauh diperbarui lebih jarang.
- **Lampu ruangan** dihitung sekali (statis) dan hanya digambar ulang saat lampu berubah.
- **Setelah audit 3A:** blur fog dan cahaya hangat dihitung sekali saat keduanya berubah, bukan setiap frame (filter pada objek yang tampil berjalan setiap frame). Cahaya penjaga tidak digambar ulang saat sorotannya tidak mungkin masuk area pandang pemain, dan perubahan yang hanya dari penjaga digambar ulang paling sering 30× per detik. Buffer jarak suara dipakai ulang (sebelumnya satu array 73 KB baru per langkah). Hasil headless: diam +33% FPS (10 → 13,3), frame p95 −45%; sambil memutar senter +12%.
- **Setelah playtest audit:** cahaya dan fog dibangun ulang paling sering 30× per detik saat pemain bergerak (menyalakan senter atau lampu tetap langsung). Resolusi render turun otomatis bertahap (2× → 1,5× → 1,25× → 1×) kalau FPS di bawah 50 selama 3 detik, dan tingkat yang berhasil diingat di HP itu. `?res=2` memaksa satu tingkat dan mematikan penurunan otomatis. Label FPS menampilkan tingkatnya. Cek garis pandang tidak lagi membuat array baru setiap panggilan.
- Jangan memanggil `Text.setColor` atau `setText` dengan nilai yang sama setiap frame. Phaser mengunggah ulang tekstur teks setiap kali (lihat `src/text.ts`).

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

**Arah baru (v2.0).** Phase 1–2 menghasilkan inti stealth (cahaya, suara, penjaga, sembunyi, botol). Mulai Phase 3 game diarahkan ke kontrak. Rencana Phase 3 lama (survival: baterai, looting, item medis) dilebur ke fase di bawah, tanpa baterai.

**Phase 3 — Kontrak pertama (vertical slice)**, di apartemen yang sudah ada (10.5). Tiap sub-fase satu PR, dengan mockup lebih dulu untuk perubahan visual.
- **3A: Lampu dan listrik.** Lampu ruangan sebagai sumber cahaya (fog dan deteksi), saklar, sekring, kondisi malam listrik nyala/mati. Pengukuran performa di HP.
  - Status 3A:
    - ✔ Ruang tamu dan dapur berlampu (`src/lights.ts`, data di `level.ts`). Di ruangan terang pemain terlihat dari 400 u di kerucut pandang penjaga (laju 70/detik), cahaya senter pemain di dinding tidak lagi dicurigai, dan penjaga di ruangan terang tampil penuh, bukan siluet.
    - ✔ Saklar di samping pintu (AKSI: MATIKAN / NYALAKAN, klik 1 C). Penjaga yang melihat ruangan yang seharusnya terang kini gelap menjadi curiga, berjalan ke saklar, dan menyalakannya lagi.
    - ✔ Sekring di laundry (AKSI: SEKRING / NYALAKAN). Semua lampu padam, penjaga langsung pergi ke panel dan menyalakannya lagi (±8 detik dari ruang tamu di uji).
    - ✔ Kondisi listrik padam lewat URL `?listrik=mati` sampai layar briefing dibuat di 3D.
    - ✔ Tombol AKSI hanya muncul saat ada objek dalam jangkauan (fade 0,15 detik), dan hanya digambar ulang saat labelnya berubah.
    - ✔ Uji otomatis jadi 64 pemeriksaan (ditambah: terlihat di ruangan terang, penjaga terang, AKSI tersembunyi, saklar, penjaga menyalakan lampu, sekring dan perbaikannya, listrik padam). Waktu JS per frame naik ±0,1 ms.
    - Belum: penghuni juga bereaksi terhadap lampu (3B), eskalasi saat umpan yang sama dipakai dua kali (3B).
- **3B: Penghuni, eskalasi, polisi.** NPC sipil dengan rutinitas, teriak dan lapor, telepon dan kotak telepon, tingkat eskalasi di HUD, polisi datang dan berpatroli. Deteksi lingkungan dasar (lampu, pintu).
- **3C: Serangan senyap dan tubuh.** Lumpuhkan dan habisi, gagal kalau ketahuan, seret, sembunyikan di lemari dan kolong ranjang, tubuh ditemukan.
- **3D: Kontrak.** Briefing, flashdisk dan amplop, menggeledah, perban, lockpick pintu utama, dua titik keluar, gagal dan ulang dari awal (checkpoint dihapus), layar hasil dengan rating dan bayaran dalam dolar.
- **Sisipan: audio dasar** (langkah, pintu, botol, telepon, sirene). Bisa dikerjakan di sela fase mana pun.
- Setelah 3D: playtest penuh di HP. Kalau kontrak pertama belum menyenangkan, perbaiki dulu sebelum menambah konten.

**Phase 4 — Lokasi kedua dan siang hari**
- Rumah pejabat (10.2): halaman, garasi, brankas, beberapa jalan masuk.
- Siang hari: zona publik dan terlarang, jadwal NPC yang lebih padat.
- Kontrak pasang penyadap dan ambil informasi. Target dengan jadwal untuk kontrak eliminasi.
- Pengalih lingkungan tambahan (6.2).

**Phase 5 — Progression dan konten**
- Uang, perlengkapan, reputasi, daftar kontrak (Bagian 12).
- Penyamaran (Bagian 18, keputusan 7).
- Lokasi dan NPC baru (pengawal, anjing, CCTV).

**Phase 6 — Polish & Release**
- Animasi, audio lengkap, UI final.
- Performance optimization.
- Bungkus dengan Capacitor, uji di perangkat Android.

---

## 17. MVP — KONTRAK PERTAMA

MVP adalah Phase 3: satu kontrak lengkap yang menunjukkan semua pilar.

Konten:
- 1 operator.
- 1 lokasi: apartemen.
- 1 kontrak: "Bukti di Lantai Tiga" (curi flashdisk), 2 kondisi (malam listrik nyala, malam listrik mati).
- NPC: 1 satpam, 1 penghuni, polisi.
- Cahaya: senter, lampu ruangan, saklar, sekring.
- Deteksi visual, suara, dan lingkungan. Eskalasi sampai polisi.
- Bersembunyi (lemari, ranjang, balik barang), botol, serangan senyap, tubuh.
- Menggeledah, perban, lockpick.
- Health dan aturan tertangkap. Health 0 = kontrak diulang dari awal.
- 2 titik keluar. Layar hasil dengan rating dan bayaran.

Skenario: operator masuk lewat pintu servis apartemen pada malam hari. Penghuni sedang menonton TV di ruang tamu yang terang, dan satpam berpatroli. Flashdisk ada di salah satu dari tiga tempat. Operator memilih: menunggu penghuni pergi tidur, mematikan sekring, atau melumpuhkan penghuni sebelum sempat menelepon. Setelah flashdisk didapat, ia keluar lewat pintu servis, atau lewat pintu utama dengan kunci atau lockpick.

Jika kontrak ini sudah menyenangkan, barulah diperluas.

---

## 18. KEPUTUSAN DESAIN YANG SUDAH DIKUNCI

| No | Pertanyaan | Keputusan | Alasan |
|---|---|---|---|
| 1 | Apakah pemain boleh melawan musuh? | **Serangan senyap dari belakang: melumpuhkan dan membunuh.** Tidak ada adu tembak. Membunuh selain target memotong bayaran besar (v2.0, mengganti "tidak ada combat") | Kontrak eliminasi membutuhkannya. Syarat "dari belakang, tanpa disadari" menjaga stealth sebagai inti |
| 2 | Konsekuensi saat tertangkap? | **Health berkurang + kesempatan kabur. Health 0 → kontrak gagal dan diulang dari awal** (v2.0, tanpa checkpoint). Polisi tidak menggagalkan kontrak, hanya membuat tujuan dan jalan keluar jauh lebih sulit | Cocok untuk operator bayaran. Kontrak awal dibuat pendek (5–8 menit) dan intel tersimpan, jadi mengulang tidak terlalu berat |
| 3 | Bentuk layout? | **Lokasi dirancang tangan, dengan kondisi yang berubah** (Bagian 10.0) | Stealth butuh garis pandang dan rute yang dirancang manual |
| 4 | Mode permainan? | **Single player saja** | Co-op memengaruhi hampir semua sistem dan melipatgandakan biaya |
| 5 | Perilaku kamera? | **Fixed top-down 90°, tidak berputar, + look-ahead halus.** Zoom dinamis sebagai polish | Pemain bisa mengingat layout. Sesuai referensi Bullet Echo |
| 6 | Struktur game? | **Kontrak dari klien** dengan loop: terima kontrak → masuk → tentukan pendekatan → menyusup → tujuan → perubahan situasi → keluar → hasil (v2.0) | Memberi alasan untuk masuk dan alasan untuk berhati-hati |
| 7 | Penyamaran? | **Masuk, tapi nanti** (Phase 5), setelah siang hari berjalan | Sangat berguna untuk siang hari, tapi butuh aset dan aturan tambahan |
| 8 | Kontrak pertama? | **Curi barang** di apartemen (10.5) | Memakai sistem yang sudah ada paling banyak, dan tidak butuh NPC target dengan jadwal |
| 9 | Tombol AKSI? | **Hanya muncul saat ada objek interaksi dalam jangkauan**, di posisi tetap | Layar lebih bersih, dan tombol yang muncul menjadi tanda bahwa ada yang bisa dilakukan |
| 10 | Baterai senter? | **Tidak ada di MVP.** Senter tetap | Senter sudah punya harga (terlihat). Baterai hanya menambah tekanan waktu kedua |
| 11 | Mata uang? | **Dolar.** Di MVP tampil sebagai skor di layar hasil, dipakai mulai Phase 5 | Memberi bobot pada potongan dan bonus, lalu menjadi dasar progression |

**Visi akhir:** DARK TRACE harus membuat pemain merasa selalu satu langkah dari bahaya, karena setiap suara, cahaya, pintu, dan keputusan bisa mengubah situasi di lokasi itu.

Kita ingin pemain berpikir: *"Bagaimana saya menyelesaikan kontrak ini tanpa ada yang tahu saya pernah di sini?"* Bukan: *"Berapa orang yang harus saya singkirkan?"*

---

## 19. PERTANYAAN TERBUKA

Sudah terjawab:
- Teknologi: TypeScript + Phaser 4. ✔
- Art direction: berwarna, muted/pudar. ✔
- Trace system: ya (Bagian 3.5). ✔
- Arah game: stealth berbasis kontrak (v2.0). ✔
- Serangan: melumpuhkan dan membunuh. ✔
- Penyamaran: nanti. ✔
- Polisi: tidak menggagalkan kontrak. ✔
- Kontrak pertama: curi barang. ✔
- Health 0: kontrak diulang dari awal. ✔
- Tombol AKSI hanya muncul dekat objek. ✔
- Baterai: tidak ada di MVP. ✔
- Mata uang: dolar, tampil di layar hasil. ✔
- Kontrak awal 5–8 menit, intel tersimpan saat mengulang. ✔
- Lokasi: dirancang tangan dengan kondisi berubah. ✔

Masih terbuka:
1. **Tombol serangan:** AKSI = LUMPUHKAN plus tombol kecil HABISI (5.8), atau satu tombol dengan pilihan lain? Perlu mockup.
2. **Nama dan cerita:** siapa operatornya, siapa yang memberi kontrak (perantara tetap atau klien berbeda-beda), dan kota fiksinya. Belum dibuat, cukup sebelum Phase 4.
3. **Jumlah NPC per lokasi:** 6–8 masih perlu dibuktikan di HP (Bagian 15.4).
4. **Aset baru:** NPC sipil, polisi, telepon, sekring, saklar, flashdisk, tubuh tergeletak. Semuanya lewat alur aset AI yang sama (15.5).
