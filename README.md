# DARK TRACE

Game mobile top-down tactical stealth survival. Single player, landscape, dibuat dengan TypeScript + Phaser 4 (rencana).

## Isi repo

| Path | Isi |
|---|---|
| `docs/GDD_DARK_TRACE_v1.1.md` | Game Design Document |
| `docs/ASSET_PROMPTS_v1.md` | Prompt Nano Banana 3 untuk semua aset gambar |
| `docs/mockups/` | Mockup visual (v1, v2 kode, v2 AI) dan contact sheet aset |
| `assets/raw/` | Gambar asli dari Google Flow (2048×2048) |
| `assets/sprites/` | Sprite siap pakai: margin dipotong, sisi terpanjang 512 px |
| `assets/textures/` | Tekstur lantai siap pakai, 1024×1024 |
| `tools/process_assets.py` | Memproses `assets/raw/` → `assets/sprites/` + `assets/textures/` (butuh Pillow) |
| `tools/render_mockup.js` | Merender `docs/mockups/mockup_<versi>.html` ke PNG, contoh `node tools/render_mockup.js v3` (butuh Playwright) |

## Menambah atau mengganti aset

1. Simpan gambar di `assets/raw/` dengan nama dari `docs/ASSET_PROMPTS_v1.md` (misalnya `B1_sofa_3seat.png`).
2. Jalankan `python tools/process_assets.py`.
3. Jalankan `node tools/render_mockup.js v3` untuk melihat hasilnya di mockup.
