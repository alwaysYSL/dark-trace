# DARK TRACE — Prompt Aset Rig Karakter (Nano Banana 3 / Google Flow)

Tujuan: memecah pemain dan penjaga menjadi bagian tubuh yang bisa digerakkan dari kode (rig 2D), ditambah barang yang bisa dipegang. Lihat GDD Bagian 4.1b.

## Aturan arah (penting)

Sama seperti sprite sekarang: **karakter menghadap ke tepi kanan gambar.** Dilihat dari atas, lengan **kiri** karakter berada di sisi **atas** gambar, dan lengan **kanan** di sisi **bawah**.

## Pengaturan Flow

| Langkah | Rasio | Resolusi | Transparan | Thinking |
|---|---|---|---|---|
| 1. Pose netral | 1:1 | 2K | ON | medium |
| 2. Layer decomposition | sama dengan gambar langkah 1 | sama | ON | **high** (supaya posisi layer tidak bergeser) |
| 3. Kaki | 1:1 | 1K | ON | medium |
| 4. Barang | 1:1 | 1K | ON | medium |

## Urutan kerja

1. **Pemain, pose netral (P_neutral):** lampirkan `assets/raw/A1_player.png` sebagai image 1.
2. **Pemain, decomposition:** jalankan Layer decomposition pada hasil langkah 1. Unduh setiap layer sebagai PNG **berukuran kanvas penuh, jangan di-crop**. Posisi layer di kanvas dipakai untuk menghitung titik sambungan.
3. **Penjaga, pose netral (G_neutral):** lampirkan `assets/raw/A2_guard.png` sebagai image 1 dan `P_neutral` sebagai image 2, lalu decomposition seperti langkah 2.
4. **Kaki:** satu kaki per karakter. Kaki satunya cukup dicerminkan di kode.
5. **Barang:** senter, kaleng, dan radio. Botol memakai `G1_glass_bottle.png` yang sudah ada.
6. Upload ke repo di folder `assets/raw/rig/` dengan nama yang tertulis.

Kalau fitur Layer decomposition tidak tersedia di akun Flow Anda, pakai prompt cadangan di bagian paling bawah.

---

## 1. Pemain — pose netral

### P_neutral.png
*(image 1 = A1_player.png)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. The same survivor as in image 1: short messy dark brown hair (#2A2420), worn olive-green jacket (#5C6650), small dark canvas backpack (#3D3A33) on the back. Neutral rig pose for animation: the character faces right, toward the right edge of the image. Both arms are stretched straight out to the sides, away from the body, the left arm pointing toward the top edge and the right arm toward the bottom edge, with a clear gap between each arm and the torso. Elbows straight, hands empty and loosely closed as if gripping something. Legs are hidden under the body. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text, no objects. Match the art style, proportions, colors and camera angle of image 1 exactly. Only the arm pose is different.
```

### Decomposition pemain
*(jalankan pada P_neutral.png)*
```
Decompose this top-down character sprite into 6 aligned transparent layers on the original canvas: Layer 1 ONLY the torso with the shoulders and the backpack, with the shoulder joints fully reconstructed where the arms attach; Layer 2 ONLY the head with the hair; Layer 3 ONLY the left upper arm from shoulder to elbow (the arm toward the top edge); Layer 4 ONLY the left forearm and hand from elbow to fingertips; Layer 5 ONLY the right upper arm from shoulder to elbow (the arm toward the bottom edge); Layer 6 ONLY the right forearm and hand from elbow to fingertips. Reconstruct the hidden parts at every joint (under the head, at the shoulders, at the elbows) so each layer is complete on its own, with a slightly rounded end at each joint. Keep every layer at its exact original position and size. No shadows, no background.
```
Simpan sebagai: `P_torso.png`, `P_head.png`, `P_arm_upper_L.png`, `P_arm_lower_L.png`, `P_arm_upper_R.png`, `P_arm_lower_R.png`.

---

## 2. Penjaga — pose netral

### G_neutral.png
*(image 1 = A2_guard.png, image 2 = P_neutral.png)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. The same security guard as in image 1: dark navy peaked cap (#232A35) with the short brim pointing right, slate-blue security uniform (#3F4A5A) with dark shoulder straps, a radio clipped to the left shoulder. Neutral rig pose for animation, exactly like the pose in image 2: the guard faces right, both arms stretched straight out to the sides, the left arm toward the top edge and the right arm toward the bottom edge, with a clear gap between each arm and the torso. Elbows straight, hands empty and loosely closed as if gripping something. Legs hidden under the body. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text, no objects. Match the art style, colors and outfit of image 1 and the pose, scale and position of image 2 exactly.
```

### Decomposition penjaga
*(jalankan pada G_neutral.png)*
```
Decompose this top-down character sprite into 6 aligned transparent layers on the original canvas: Layer 1 ONLY the torso with the shoulders, shoulder straps and the radio on the shoulder, with the shoulder joints fully reconstructed where the arms attach; Layer 2 ONLY the head with the peaked cap; Layer 3 ONLY the left upper arm from shoulder to elbow (the arm toward the top edge); Layer 4 ONLY the left forearm and hand from elbow to fingertips; Layer 5 ONLY the right upper arm from shoulder to elbow (the arm toward the bottom edge); Layer 6 ONLY the right forearm and hand from elbow to fingertips. Reconstruct the hidden parts at every joint (under the head, at the shoulders, at the elbows) so each layer is complete on its own, with a slightly rounded end at each joint. Keep every layer at its exact original position and size. No shadows, no background.
```
Simpan sebagai: `G_torso.png`, `G_head.png`, `G_arm_upper_L.png`, `G_arm_lower_L.png`, `G_arm_upper_R.png`, `G_arm_lower_R.png`.

---

## 3. Kaki

### P_leg.png
*(image 1 = P_neutral.png)*
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A single leg of the survivor in image 1, seen from above as it steps forward from under the body: worn dark grey-brown trousers (#3A3631) from the hip, ending in a scuffed dark brown boot (#2E2821) with the toe pointing right. The leg lies straight and horizontal, hip end on the left (slightly rounded, where it joins the body), boot on the right. Flat stylized illustration, simple clean shapes, subtle fabric and leather texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. One leg only, centered with generous empty margin, isolated on a transparent background. No body, no floor, no text. Match the art style, line weight and scale of image 1 exactly.
```

### G_leg.png
*(image 1 = G_neutral.png)*
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A single leg of the security guard in image 1, seen from above as it steps forward from under the body: dark navy uniform trousers (#2A3140) from the hip, ending in a black-blue work boot (#222733) with the toe pointing right. The leg lies straight and horizontal, hip end on the left (slightly rounded, where it joins the body), boot on the right. Flat stylized illustration, simple clean shapes, subtle fabric and leather texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. One leg only, centered with generous empty margin, isolated on a transparent background. No body, no floor, no text. Match the art style, line weight and scale of image 1 exactly.
```

---

## 4. Barang yang dipegang

Untuk ketiga prompt ini, lampirkan `P_neutral.png` sebagai image 1 supaya skalanya cocok dengan tangan.

### I1_flashlight.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A compact black metal flashlight lying flat, pointing right: textured grip on the left, wider head with the lens on the right, a small rubber switch on top, scuffs on the paint. Sized to fit in the hand of the character in image 1. Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no glow, no light beam, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No hand, no floor, no text, no logos. Match the art style and scale of image 1.
```

### I2_tin_can.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. An empty dented tin can lying on its side, opening toward the right, dull grey metal (#8A8F8F) with a faded blank paper label in muted red (#6A4F45), rusty rim. Sized to fit in the hand of the character in image 1. Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no glare, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No hand, no floor, no text, no logos. Match the art style and scale of image 1.
```

### I3_radio.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. A black handheld two-way radio lying flat, antenna pointing right, a small speaker grille and two knobs on top, worn rubber edges. Sized to fit in the hand of the character in image 1. Flat stylized illustration, simple clean shapes, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No hand, no floor, no text, no logos. Match the art style and scale of image 1.
```

---

## Cadangan: tanpa Layer decomposition

Kalau Layer decomposition tidak tersedia, generate setiap bagian secara terpisah. Lampirkan `P_neutral.png` (atau `G_neutral.png`) sebagai image 1, lalu pakai template ini. Ganti `[BAGIAN]` dengan salah satu teks di tabel.

```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. ONLY [BAGIAN] of the character in image 1, cut out cleanly on its own, with the hidden parts at the joints reconstructed and a slightly rounded end at each joint. Keep exactly the same orientation, size, colors and art style as in image 1. Flat even lighting from straight above, no cast shadow. Isolated on a transparent background, generous empty margin. No other body parts, no floor, no text.
```

| File | [BAGIAN] |
|---|---|
| `_torso` | the torso with the shoulders (and the backpack / the radio on the shoulder) |
| `_head` | the head (with the hair / with the peaked cap) |
| `_arm_upper_L` | the left upper arm from shoulder to elbow, the arm toward the top edge |
| `_arm_lower_L` | the left forearm and hand from elbow to fingertips, the arm toward the top edge |
| `_arm_upper_R` | the right upper arm from shoulder to elbow, the arm toward the bottom edge |
| `_arm_lower_R` | the right forearm and hand from elbow to fingertips, the arm toward the bottom edge |

Dengan cara ini posisi tiap bagian tidak lagi sama dengan kanvas aslinya, jadi titik sambungan akan saya tentukan sendiri dari bentuk gambarnya.
