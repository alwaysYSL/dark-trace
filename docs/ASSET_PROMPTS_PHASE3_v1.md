# DARK TRACE — Prompt Aset Phase 3 (Nano Banana 3 / Google Flow)

Aset untuk kontrak pertama "Bukti di Lantai Tiga" (GDD v2.0, Bagian 10.5 dan 16): penghuni, polisi, tubuh tergeletak, barang kontrak, perlengkapan, dan perabot yang bisa digeledah.

Aturan dan gaya sama dengan `ASSET_PROMPTS_v1.md` (furnitur, barang) dan `ASSET_PROMPTS_RIG_v1.md` (rig karakter). Prompt sengaja ditulis dalam bahasa Inggris karena istilah kamera lebih konsisten diikuti model.

## Kebutuhan per sub-fase

| Sub-fase | Aset | Wajib? |
|---|---|---|
| 3A (sudah selesai) | Saklar dan panel sekring | Tidak. Sudah digambar dengan kode. J1 dan J2 opsional kalau ingin versi gambar |
| 3B | Penghuni (R), polisi (C), telepon rumah, kotak telepon, HP | **Ya** |
| 3C | Tubuh tergeletak penghuni dan penjaga | **Ya** |
| 3D | Flashdisk, amplop uang, perban, lockpick, meja kerja dan nakas (tertutup dan terbuka), kardus terbuka | **Ya** |

## Pengaturan Flow

| Jenis | Rasio | Resolusi | Transparan | Reference image |
|---|---|---|---|---|
| Karakter, pose referensi | 1:1 | 2K | ON | `A1_player.png` (gaya), lihat tiap prompt |
| Rig (neutral, decomposition, relaxed, lengan menggantung, kaki) | 1:1 | 2K / 1K | ON | Sama seperti `ASSET_PROMPTS_RIG_v1.md` |
| Tubuh tergeletak | 1:1 | 2K | ON | Pose referensi karakternya |
| Furnitur dan barang | 1:1 | 1K | ON | `B1_sofa_3seat.png` (style master) |

Untuk semua furnitur dan barang, lampirkan `assets/raw/B1_sofa_3seat.png` sebagai image 1 dan tambahkan kalimat ini di akhir prompt (sudah ditulis di setiap prompt di bawah):
`Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.`

## Upload

- Karakter dan rig: `assets/raw/rig/` dengan nama persis seperti tertulis (`R_neutral.png`, `R_torso.png`, ...).
- Pose referensi, tubuh, furnitur, barang: `assets/raw/`.
- Layer decomposition: unduh setiap layer **berukuran kanvas penuh, jangan di-crop**.
- Setelah upload, `tools/process_rig.py` dan `tools/process_assets.py` saya perluas untuk karakter R dan C.

---

## A. Penghuni (R): orang kepercayaan pejabat

Pria 40-an di rumahnya pada malam hari: kaus dan kardigan rumahan, tanpa topi. Harus terbaca berbeda dari pemain (hijau zaitun) dan satpam (biru, topi) di gelap: warna hangat-pudar dan kepala dengan rambut tipis.

### A3_resident.png — pose referensi
*(image 1 = A1_player.png)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. A middle-aged man at home at night, seen from above: top of the head with short thinning dark grey hair (#3A3633) and a small bald spot, shoulders in a faded mustard-brown knitted cardigan (#7A6545) over a dull cream t-shirt (#B8AE98) visible at the collar. No backpack, no hat. The character faces right, toward the right edge of the image. Both arms hang relaxed at the sides, hands empty. Flat stylized illustration, simple clean shapes, subtle knitted fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text. Match the art style, proportions, scale and camera angle of the character in image 1 exactly. Only the person and the outfit are different.
```

### R_neutral.png
*(image 1 = A3_resident.png, image 2 = assets/raw/rig/P_neutral.png)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. The same man as in image 1: short thinning dark grey hair (#3A3633), faded mustard-brown knitted cardigan (#7A6545) over a dull cream t-shirt (#B8AE98). Neutral rig pose for animation, exactly like the pose in image 2: he faces right, both arms stretched straight out to the sides, the left arm toward the top edge and the right arm toward the bottom edge, with a clear gap between each arm and the torso. Elbows straight, hands empty and loosely closed. Legs hidden under the body. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text, no objects. Match the art style, colors and outfit of image 1 and the pose, scale and position of image 2 exactly.
```

### Decomposition penghuni
*(jalankan pada R_neutral.png)*
```
Decompose this top-down character sprite into 6 aligned transparent layers on the original canvas: Layer 1 ONLY the torso with the shoulders and the cardigan collar, with the shoulder joints fully reconstructed where the arms attach; Layer 2 ONLY the head with the hair; Layer 3 ONLY the left upper arm from shoulder to elbow (the arm toward the top edge); Layer 4 ONLY the left forearm and hand from elbow to fingertips; Layer 5 ONLY the right upper arm from shoulder to elbow (the arm toward the bottom edge); Layer 6 ONLY the right forearm and hand from elbow to fingertips. Reconstruct the hidden parts at every joint (under the head, at the shoulders, at the elbows) so each layer is complete on its own, with a slightly rounded end at each joint. Keep every layer at its exact original position and size. No shadows, no background.
```
Simpan sebagai: `R_torso.png`, `R_head.png`, `R_arm_upper_L.png`, `R_arm_lower_L.png`, `R_arm_upper_R.png`, `R_arm_lower_R.png`.

### R_relaxed.png
*(image 1 = R_neutral.png, image 2 = assets/raw/rig/P_relaxed.png)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic. The same man as in image 1, in the same relaxed standing pose as the character in image 2: facing right, both arms hanging down at the sides close to the body, hands empty and loosely closed. Keep the head, torso, colors, scale and position exactly as in image 1. Flat even lighting from straight above, no cast shadow. Isolated on a transparent background. No floor, no text.
```

### R_arm_hang_L.png dan R_arm_hang_R.png
*(image 1 = R_relaxed.png, image 2 = assets/raw/rig/P_arm_hang_L.png atau P_arm_hang_R.png)*
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. ONLY the [left arm, the one toward the top edge | right arm, the one toward the bottom edge] of the man in image 1, hanging down at his side, cut out on its own exactly like the arm in image 2: shoulder cap, knitted cardigan sleeve, cuff and loosely closed fist. Keep exactly the same position, size, colors and art style as in image 1. Flat even lighting from straight above, no cast shadow. Isolated on a transparent background. No other body parts, no floor, no text.
```
Pilih salah satu teks di dalam kurung siku untuk tiap file.

### R_leg.png
*(image 1 = R_neutral.png, image 2 = assets/raw/rig/P_leg.png)*
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A single leg of the man in image 1, seen from above as it steps forward from under the body, in the same layout as image 2: loose faded grey-brown home trousers (#4A443C) from the hip, ending in a worn dark brown house slipper (#3A2E24) with the toe pointing right. The leg lies straight and horizontal, hip end on the left (slightly rounded, where it joins the body), slipper on the right. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. One leg only, centered with generous empty margin, isolated on a transparent background. No body, no floor, no text. Match the art style, line weight and scale of image 1 and the layout of image 2 exactly.
```

---

## B. Polisi (C)

Dua polisi datang setelah dipanggil (GDD 5.6). Harus langsung terbaca sebagai ancaman yang berbeda dari satpam: seragam lebih gelap, rompi, topi lapangan, senter lebih besar.

### A4_police.png — pose referensi
*(image 1 = A2_guard.png)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. A police officer seen from above: a dark charcoal-navy field cap (#1E232B) with a short brim pointing right, shoulders in a dark navy police uniform (#262D3A) under a black tactical vest (#1A1C20) with a small muted reflective strip across the back (#8A8C82), a radio on the left shoulder. The officer faces right, toward the right edge of the image. Both arms reach forward to the right, hands holding a large black police flashlight pointing right. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text, no badges with readable text. Match the art style, proportions, scale and camera angle of the character in image 1 exactly. Only the outfit is different.
```

### C_neutral.png, decomposition, C_relaxed.png, C_arm_hang_L/R.png, C_leg.png
Pakai prompt penghuni di atas, dengan dua perubahan:
- Ganti deskripsi orang dan pakaian dengan: `a police officer: dark charcoal-navy field cap (#1E232B) with the short brim pointing right, dark navy police uniform (#262D3A) under a black tactical vest (#1A1C20) with a small muted reflective strip, a radio clipped to the left shoulder`.
- Decomposition layer 1: `ONLY the torso with the shoulders, the tactical vest and the radio on the shoulder`. Layer 2: `ONLY the head with the field cap`.
- Kaki: `dark navy uniform trousers (#232A36), ending in a black tactical boot (#18191C)`.

Simpan dengan awalan `C_` (`C_torso.png`, `C_head.png`, ...).

### I9_police_flashlight.png
*(image 1 = assets/raw/rig/I1_flashlight.png)*
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A long heavy black police flashlight lying flat, pointing right, about one and a half times as long as the flashlight in image 1: ribbed metal grip on the left, wide head with the lens on the right, scuffed paint. Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no glow, no light beam, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No hand, no floor, no text, no logos. Match the art style and scale of image 1 exactly.
```

---

## C. Tubuh tergeletak (3C)

Satu gambar utuh per karakter, bukan rig. Dipakai untuk NPC yang pingsan atau tewas, dan saat diseret (diputar di kode). Tidak ada darah: game ini tentang profesional yang bersih, dan gaya visualnya pudar.

### R_body.png
*(image 1 = A3_resident.png)*
```
Top-down game sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. The same man as in image 1 lying unconscious face down on the floor, seen from above: his head toward the right edge of the image turned slightly to one side, one arm stretched forward past the head, the other arm bent at his side, legs straight toward the left edge with one knee slightly bent, his house slippers on his feet. Same mustard-brown knitted cardigan (#7A6545) and grey-brown trousers. No blood, no injuries. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. Body centered with generous empty margin, isolated on a transparent background. No floor, no text. Match the art style, colors and scale of image 1 exactly.
```

### G_body.png
*(image 1 = A2_guard.png)*
Prompt sama dengan `R_body.png`, ganti kalimat pakaian dengan: `The same security guard as in image 1, with his peaked cap fallen off next to his head, slate-blue uniform (#3F4A5A), dark navy trousers and black-blue work boots. His flashlight lies on the floor next to his open hand, switched off.`

---

## D. Telepon dan HP (3B)

### J3_phone_table.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. A small narrow wooden console table placed against a wall, dark worn wood (#4A3D31), on top: an old beige landline telephone (#B5A88C) with a coiled cord and the handset on its cradle, a small notepad and a pen. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### J4_phone_box.png
Kotak sambungan telepon di dinding laundry. Kabelnya bisa dipotong (GDD 5.7).
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A small grey plastic telephone junction box mounted on a wall, seen from above as a short thick rectangle (#7E8079) with a hinged lid, two thin black phone cables (#1E1E1E) coming out of its bottom side and running down. Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No wall, no floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### J4_phone_box_cut.png
*(image 1 = J4_phone_box.png)*
```
The same telephone junction box as in image 1, with its lid hanging open and both black cables cut: the cut ends stick out a little with bare copper tips (#9A6B45). Keep everything else identical: position, size, colors, style, transparent background.
```

### I4_smartphone.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A modern smartphone lying face up, dark grey case (#2C2E30), the screen switched off and dark with a faint reflection, a small crack in one corner. Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No hand, no floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## E. Barang kontrak dan perlengkapan (3D)

Semua barang kecil memakai template di bawah. Lampirkan `B1_sofa_3seat.png` sebagai image 1, lalu ganti `[OBJEK]` dengan deskripsi di tabel.

```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. [OBJEK] Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No hand, no floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

| File | [OBJEK] |
|---|---|
| `I5_flash_drive.png` | `A small black USB flash drive lying flat with its metal connector pointing right and a short red lanyard loop (#8A3C34) at the other end.` |
| `I6_cash_envelope.png` | `A thick worn brown paper envelope (#8A7356), flap open, a stack of folded banknotes in muted green-grey (#7E8A6E) sticking out of it.` |
| `I7_bandage.png` | `A rolled cream elastic bandage (#C9BFA6), partly unrolled toward the right, with a small metal clip.` |
| `I8_lockpick.png` | `A small set of two thin metal lockpicks (#8C8F8C) with dark rubber handles, laid side by side, tips pointing right.` |
| `J1_wall_switch.png` (opsional) | `A small old cream plastic light switch plate (#D8D2C2) with a single rocker switch, seen straight from above as a thin short rectangle.` |
| `J2_fuse_panel.png` (opsional) | `A small grey metal fuse box mounted on a wall (#5D6266), lid open, a row of four black circuit breaker switches inside, seen from above as a short wide rectangle.` |

---

## F. Perabot yang bisa digeledah (3D)

Setiap perabot butuh dua gambar: tertutup, lalu terbuka (tanda yang bisa dilihat NPC, GDD 5.1 C). Gambar terbuka dibuat dari gambar tertutup dengan edit "keep", supaya posisinya sama persis.

### K1_work_desk.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. A dark wooden office desk (#4A3D31), worn and scratched, on top: a closed laptop (#3A3C3E), a desk lamp switched off, a few stacked folders and loose papers. Along the bottom edge (the side where a person would sit) two closed drawers with small metal handles are just visible. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No chair, no floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### K1_work_desk_open.png
*(image 1 = K1_work_desk.png)*
```
The same desk as in image 1, after someone searched it in a hurry: both drawers pulled out toward the bottom edge, papers half out of them, a folder lying open on the desk and two sheets on the edge. Keep everything else identical: position, size, colors, style, transparent background.
```

### K2_nightstand.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surface is visible, no sides. A small square wooden bedside table (#5A4A3A), worn, on top: a small reading lamp switched off, an alarm clock and a glass of water. One closed drawer on the bottom edge with a small round knob. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### K2_nightstand_open.png
*(image 1 = K2_nightstand.png)*
```
The same bedside table as in image 1, with its drawer pulled out toward the bottom edge and its contents messed up: a few papers, a pen and an empty pill box. Keep everything else identical: position, size, colors, style, transparent background.
```

### F1_cardboard_box_open.png
*(image 1 = assets/raw/F1_cardboard_box.png)*
```
The same cardboard box as in image 1, opened: the top flaps folded back outward, seen from above so the inside is visible, a few crumpled papers and old cables inside. Keep the same position, size, colors, style and transparent background.
```

---

## Ringkasan file

| Folder | File |
|---|---|
| `assets/raw/` | `A3_resident.png`, `A4_police.png`, `R_body.png`, `G_body.png`, `J3_phone_table.png`, `J4_phone_box.png`, `J4_phone_box_cut.png`, `I4_smartphone.png`, `I5_flash_drive.png`, `I6_cash_envelope.png`, `I7_bandage.png`, `I8_lockpick.png`, `K1_work_desk.png`, `K1_work_desk_open.png`, `K2_nightstand.png`, `K2_nightstand_open.png`, `F1_cardboard_box_open.png`, opsional `J1_wall_switch.png`, `J2_fuse_panel.png` |
| `assets/raw/rig/` | `R_neutral.png`, `R_torso.png`, `R_head.png`, `R_arm_upper_L.png`, `R_arm_lower_L.png`, `R_arm_upper_R.png`, `R_arm_lower_R.png`, `R_relaxed.png`, `R_arm_hang_L.png`, `R_arm_hang_R.png`, `R_leg.png`, file yang sama dengan awalan `C_`, `I9_police_flashlight.png` |
