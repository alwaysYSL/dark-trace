# DARK TRACE

Game mobile top-down tactical stealth berbasis kontrak. Single player, landscape, TypeScript + Phaser 4.

**Main di browser:** https://alwaysysl.github.io/dark-trace/ (diperbarui otomatis setiap ada push ke `main`).

## Kontrol prototipe (Phase 1)

| Aksi | Ponsel | Keyboard |
|---|---|---|
| Gerak | Joystick tetap di kiri bawah | WASD / panah |
| Melihat sekitar (putar senter + intip dengan kamera) | Geser di separuh kanan layar | Klik-tahan dan geser mouse di separuh kanan |
| Senter on/off | Tombol SENTER | F |
| Fullscreen + kunci landscape (Android) | Tombol ⛶ kanan atas | – |

## Isi repo

| Path | Isi |
|---|---|
| `src/` | Kode game (Phaser 4). `level.ts` = layout apartemen, `visibility.ts` = raycast dan fog of war, `scenes/` = game dan HUD |
| `docs/GDD_DARK_TRACE_v2.0.md` | Game Design Document |
| `docs/ASSET_PROMPTS_v1.md` | Prompt Nano Banana 3 untuk semua aset gambar |
| `docs/ASSET_PROMPTS_RIG_v1.md` | Prompt untuk rig karakter: pose netral, layer decomposition, kaki, barang yang dipegang |
| `docs/ASSET_PROMPTS_PHASE3_v1.md` | Prompt aset Phase 3: penghuni, polisi, tubuh, telepon, barang kontrak, perabot yang digeledah |
| `docs/mockups/` | Mockup visual (v1, v2, v3) dan contact sheet aset |
| `docs/playtest/` | Screenshot dari playtest otomatis |
| `assets/raw/` | Gambar asli dari Google Flow (2048×2048), tidak ikut di-build |
| `assets/sprites/`, `assets/textures/` | Aset siap pakai yang dimuat game (`assets/sprites/rig/` = bagian tubuh karakter) |
| `tools/process_assets.py` | Memproses `assets/raw/` → `assets/sprites/` + `assets/textures/` (butuh Pillow) |
| `tools/process_rig.py` | Memotong layer rig di `assets/raw/rig/`, menghitung sendi, menulis `assets/sprites/rig/` + `assets/rig/rig.json` (butuh Pillow + numpy) |
| `tools/rig_preview.cjs` | Pratinjau close-up pose rig ke `docs/playtest/10_rig_preview.png` (butuh Playwright) |
| `tools/render_mockup.js` | Merender mockup HTML ke PNG, contoh `node tools/render_mockup.js v3` (butuh Playwright) |
| `tools/playtest_shots.cjs` | Playtest otomatis: memainkan rute singkat dari `dist/` dan menyimpan screenshot (butuh Playwright) |

## Menjalankan secara lokal

```
npm install
npm run dev      # server pengembangan
npm run build    # typecheck + build ke dist/
```

## Menambah atau mengganti aset

1. Simpan gambar di `assets/raw/` dengan nama dari `docs/ASSET_PROMPTS_v1.md` (misalnya `B1_sofa_3seat.png`).
2. Jalankan `python tools/process_assets.py`.
3. Jalankan `npm run build`.
