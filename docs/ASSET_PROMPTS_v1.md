# DARK TRACE — Prompt Aset Gambar (Nano Banana 3 / Google Flow)

Tujuan: membuat ulang aset di `docs/mockups/visual_mockup_v1.png` dengan gambar AI, lalu membandingkan hasilnya dengan versi kode.

## Pengaturan Flow

| Grup | Aspect ratio | Resolusi | Background transparan |
|---|---|---|---|
| A–G (karakter, furnitur, item) | 1:1 | 1K | **ON** |
| H (lantai) | 1:1 | 2K | **OFF** |

## Urutan kerja

1. **Buat B1 (sofa) dulu.** Generate beberapa variasi, pilih satu yang paling cocok. Ini menjadi **style master**.
2. Untuk semua furnitur dan item lainnya (B2–G1), **lampirkan style master sebagai reference image**, lalu tambahkan kalimat ini di akhir prompt:
   `Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.`
3. Karakter: buat **A1 (pemain)** dulu. Untuk **A2 (penjaga)**, lampirkan A1 sebagai reference image, lalu tambahkan:
   `Match the art style, proportions, scale and camera angle of the character in image 1 exactly. Only the outfit is different.`
4. Lantai (H) dibuat terpisah tanpa reference image.
5. Kalau hasilnya hampir benar, pakai edit dengan kalimat "keep" (contoh: `Make the blanket darker, #4F3B3B. Keep everything else identical.`), jangan generate ulang dari nol.
6. Simpan setiap file dengan nama yang tertulis (misalnya `B1_sofa_3seat.png`), lalu upload ke repo GitHub di folder `assets/raw/`.

Catatan: prompt sengaja ditulis dalam bahasa Inggris karena istilah teknis kamera ("orthographic", "overhead") lebih konsisten diikuti model.

---

## A. Karakter

### A1_player.png
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. A lone survivor seen from above: top of the head with short messy dark brown hair (#2A2420), shoulders in a worn olive-green jacket (#5C6650), a small dark canvas backpack (#3D3A33) on the back. The character faces right, toward the right edge of the image. Both arms reach forward to the right, hands together holding a small black flashlight pointing right. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text.
```

### A2_guard.png
*(lampirkan A1 sebagai reference image)*
```
Top-down game character sprite for a 2D stealth game, seen from directly overhead at exactly 90 degrees, orthographic, no perspective. A security guard seen from above: a dark navy peaked cap (#232A35) covering the head, with the short cap brim pointing right, shoulders in a slate-blue security uniform (#3F4A5A) with dark shoulder straps, a radio clipped to one shoulder. The guard faces right, toward the right edge of the image. Both arms reach forward to the right, hands holding a black flashlight pointing right. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. Character centered with generous empty margin, isolated on a transparent background. No floor, no text. Match the art style, proportions, scale and camera angle of the character in image 1 exactly. Only the outfit is different.
```

---

## B. Ruang tamu

### B1_sofa_3seat.png — STYLE MASTER
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. An old worn three-seat fabric sofa, faded olive green (#56645A) with a slightly darker frame (#47534A), three seat cushions with visible seams, backrest along the top edge and armrests on the left and right, a few stains and creases. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos.
```

### B2_sofa_2seat.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. An old worn two-seat fabric loveseat, faded olive green (#56645A) with a slightly darker frame (#47534A), two seat cushions, backrest along the top edge and armrests on the left and right, one cushion slightly crooked. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### B3_coffee_table.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surface is visible, no sides or legs. A rectangular low wooden coffee table, dark worn walnut (#4A3D31) with scratches and faint cup rings, on top: an empty mug, a few scattered papers and a closed magazine. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### B4_rug.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, flat. A rectangular worn area rug lying flat, faded brick red (#6A4F45) with a darker border (#5A423A) and a simple faded beige geometric pattern, slightly frayed fringe on the short edges, a small dark stain near one corner. Flat stylized illustration, simple clean shapes, subtle woven texture. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### B5_tv_stand.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. A long low wooden TV cabinet, dark worn walnut (#4A3D31), with a thin black flat-screen TV standing on it seen from above as a thin dark bar along the cabinet, a small game console and a tangle of cables beside it. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### B6_floor_lamp.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective. A floor lamp seen from above: a round faded beige fabric lampshade (#6B6152) with the small dark bulb opening visible in the center, switched off. Flat stylized illustration, simple clean shapes, subtle fabric texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### B7_potted_plant.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective. A potted plant seen from above: a round brown clay pot rim (#5A4A3C) partly hidden by long leaves spreading outward in a star shape, dull green leaves (#4F6248 and #3E4D39), a few leaves dry and brown at the tips. Flat stylized illustration, simple clean shapes, subtle texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## C. Dapur

### C1_kitchen_counter.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. A long straight kitchen counter, about four times wider than deep, dull grey stone countertop (#5D5A53). On the left: a single steel sink basin with a faucet along the top edge and a few dirty dishes. On the right: a black four-burner gas stove top with one old pot. A cutting board and a few jars in between. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no wall, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### C2_dining_set.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides or legs. A small rectangular wooden dining table (#4A3D31) with four simple wooden chairs (#5A4C3E), one on each side, each chair's backrest on the side away from the table, one chair pushed slightly askew. On the table: a plate, a glass and a folded cloth. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One furniture group only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## D. Kamar mandi

### D1_bathtub.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible. A rectangular bathtub with rounded corners, long side vertical, off-white ceramic rim (#B8B9B2), empty dull grey basin inside (#9AA0A0) with a drain, a steel faucet at the top end, faint stains and a little grime along the inner edge. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no reflections, no water, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### D2_toilet.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible. A toilet seen from above: rectangular cistern tank at the top, oval bowl below with the seat lid open, off-white ceramic (#B8B9B2), dull grey inside the bowl (#9AA0A0), slightly grimy. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no reflections, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### D3_bathroom_sink.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible. A small rectangular bathroom washbasin, off-white ceramic (#B8B9B2) with an oval basin (#9AA0A0), a steel faucet along the top edge, a bar of soap and a toothbrush cup on the rim. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no reflections, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no wall, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## E. Kamar tidur

### E1_double_bed.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surfaces are visible, no sides. A double bed, long side vertical, headboard along the top edge, dark wooden frame (#3F3A34), two grey-white pillows (#A29D93) at the top, an off-white sheet (#8C8880), and a messy dull maroon blanket (#5F4747) pulled back and crumpled over the lower two thirds. Flat stylized illustration, simple clean shapes, subtle fabric texture with folds, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### E2_wardrobe.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the flat top surface is visible, no sides or doors. A tall wardrobe seen from above: a long narrow rectangle of dark worn wood (#3F3A34) with visible wood grain, dust and a thin center line, a cardboard box and a folded blanket resting on top. Flat stylized illustration, simple clean shapes, subtle worn texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## F. Gudang

### F1_cardboard_box.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surface is visible, no sides. A closed square cardboard box, dull tan cardboard (#7A6A50), a strip of worn brown packing tape across the middle (#625540), dented corners and a few scuffs. Flat stylized illustration, simple clean shapes, subtle cardboard texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos, no printed labels. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

### F2_wooden_crate.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic, no perspective: only the top surface is visible, no sides. A square wooden shipping crate lid made of parallel planks, weathered grey-brown wood (#6B5E4E), two darker cross battens, visible nail heads and splintered edges. Flat stylized illustration, simple clean shapes, subtle wood grain texture, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no highlights, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos, no stencil markings. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## G. Item

### G1_glass_bottle.png
```
Top-down game asset for a 2D stealth game, viewed from directly overhead at exactly 90 degrees, orthographic. An empty glass bottle lying on its side, neck pointing right, dull dark green glass (#4F6A55), no label, slightly dusty, faint semi-transparent glass look. Flat stylized illustration, simple clean shapes, soft darker edges instead of black outlines. Muted, desaturated colors. Flat even lighting from straight above, no glare, no glow, no cast shadow. One object only, centered with generous empty margin, isolated on a transparent background. No floor, no text, no logos. Match the art style, texture, level of detail and color saturation of image 1 exactly. Do not copy the object in image 1.
```

---

## H. Lantai (transparan OFF, 2K)

### H1_floor_wood.png
```
Seamless tileable top-down floor texture for a 2D game, viewed from directly overhead, orthographic, perfectly flat. Old worn wooden floorboards running horizontally, planks of varying lengths with staggered joints, muted brown (#5F5244 and #544838), visible grain, scratches, faint dirt in the seams. Stylized but subtle, low contrast, flat even lighting with no gradient, no vignette, no shadows, no highlights. The texture fills the entire square edge to edge and tiles seamlessly on all four sides. No objects, no rugs, no text.
```

### H2_floor_bathroom_tile.png
```
Seamless tileable top-down floor texture for a 2D game, viewed from directly overhead, orthographic, perfectly flat. Old bathroom floor of square ceramic tiles in a checkerboard pattern of two muted grey-greens (#7D8584 and #6A7271), thin dirty grout lines, a few cracked tiles and faint water stains. Stylized but subtle, low contrast, flat even lighting with no gradient, no vignette, no shadows, no reflections. The texture fills the entire square edge to edge and tiles seamlessly on all four sides. No objects, no text.
```

### H3_floor_kitchen_tile.png
```
Seamless tileable top-down floor texture for a 2D game, viewed from directly overhead, orthographic, perfectly flat. Old kitchen floor of large square vinyl tiles in a dull grey-olive (#6F7468 and #676C61), slightly uneven color between tiles, worn scuffs, faint grime along the seams. Stylized but subtle, low contrast, flat even lighting with no gradient, no vignette, no shadows, no reflections. The texture fills the entire square edge to edge and tiles seamlessly on all four sides. No objects, no text.
```

### H4_floor_carpet.png
```
Seamless tileable top-down floor texture for a 2D game, viewed from directly overhead, orthographic, perfectly flat. Short-pile wall-to-wall carpet in a muted blue-grey (#4B5557), fine fiber noise, a few slightly darker worn patches and faint stains. Stylized but subtle, very low contrast, flat even lighting with no gradient, no vignette, no shadows. The texture fills the entire square edge to edge and tiles seamlessly on all four sides. No objects, no pattern, no text.
```

### H5_floor_herringbone.png
```
Seamless tileable top-down floor texture for a 2D game, viewed from directly overhead, orthographic, perfectly flat. Old herringbone parquet floor of small rectangular wooden blocks, muted greyish brown (#6B5E4E) with slight variation per block, worn finish, dust in the joints. Stylized but subtle, low contrast, flat even lighting with no gradient, no vignette, no shadows, no highlights. The texture fills the entire square edge to edge and tiles seamlessly on all four sides. No objects, no text.
```
