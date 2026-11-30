# DESIGN BRIEF — "Karang Api" (best-survival-game-20261130-2200)

> Koordinator, Sel 1 Des 2026 ~06:10 WIB. Ditulis SEBELUM kode, dari
> LEADERBOARD_20261201.md + RULES.txt + PLAN.md. Builder membaca file ini
> + PLAN.md + skill survival-game-systems + game-feel-juice +
> programming-builder + verify-before-submit SEBELUM menulis entry.

## 1. Brief (1 paragraf)

**Karang Api** — terdampar di pulau vulkanik bernama Karang Api. Kumpulkan
kayu, batu, dan makanan; buat alat dan api; bangun markas sebelum malam
tiba, karena malam pulau itu milik para penghuni gelap. Satu hari game =
3 menit. Menang = bertahan 3 malam + selesaikan 12 kontrak Papan Tugas.
Kalah = HP habis — dan game menjelaskan SEBABNYA, menunjukkan replay
5 detik terakhir, dan membiarkanmu coba lagi dalam < 5 detik.

- Fantasi pemain: penyintas yang mengubah pulau asing menjadi rumah.
- Kata kerja: kumpulkan, buat, bangun, bertahan.
- Yang berulang tiap 30 detik: tebang/kumpulkan satu node, kelola lapar/energi.
- Yang berubah tiap 1–5 menit: siang → senja → malam (ancaman naik), kontrak
  baru terbuka, upgrade markas baru.
- Pemain yang lebih baik: menyiapkan api + makanan + perbaikan markas
  SEBELUM senja, bukan bereaksi saat malam.

## 2. Kontrak core loop

```
LOOP 30 DETIK:  lihat node terdekat → jalan ke sana → kumpulkan (alat tepat)
  → inventory bertambah (angka pop + suara) → lapar/energi turun sedikit
LOOP 3 MENIT (1 hari):  siang kumpul → senja bangun/perbaiki → malam bertahan
  → tidur (percepat waktu, lapar jalan terus) → hari baru, kontrak baru
LOOP SESI:  kontrak selesai → medali + unlock → markas naik tingkat →
  ancaman malam berikutnya lebih kuat → bertahan 3 malam = menang
LOOP KALAH:  HP 0 → layar "Kenapa kamu mati" (sebab + 1 saran) → death-cam
  replay 5 dtk → R = retry instan (state pulih < 5 dtk)
```

Keputusan desain yang mengikat (jangan diubah builder tanpa koordinator):

- Canvas 2D, tanpa library/engine vendor (semua kode sendiri → outline
  dossier 100% milik kita, kriteria juri 5). Tanpa request eksternal.
- Keyboard WASD/panah gerak, E kumpul/ambil, Q/1–4 hotbar + craft, B menu
  bangun, Space serang/menghindar, mouse klik node + tombol UI. R retry.
- RNG mulberry32 ber-seed (seed=1 untuk screenshot deterministik).
- Timestep tetap 1/60, akumulator max 0,1 dtk; kata kerja utama < ~100 ms.
- Audio: WebAudio synth sendiri (kumpul/serang/mati/malam), tombol mute.
  Tanpa file audio eksternal.
- Save: localStorage, data saja, field `version`, autosave tiap ganti hari.
  (Hosting makefun.gg memblokir cookie tapi localStorage bukan cookie;
  bila tidak jalan di hosting, game tetap playable — save bukan gerbang.)

## 3. Rencana tahapan (level plan)

1. **Ajar (siang hari 1):** spawn di pantai, 4 kontrak awal (api pertama,
   makan pertama, atap pertama, obor). Node kayu/batu/beri dekat spawn.
   Tidak ada musuh sebelum senja pertama.
2. **Uji (senja–malam hari 1):** 2 penghuni gelap datang dari hutan; api
   unggun = radius aman; obor = vision. Hujan bisa memadamkan api tanpa
   bahan bakar cadangan.
3. **Bertarung (hari 2):** kontrak tengah (sumur, dapur, pagar, bengkel);
   musuh 3–4, satu "penghuni besar" dengan weakpoint kepala (damage ×2).
4. **Klimaks (malam hari 3):** gelombang 6 musuh + penghuni besar; markas
   lengkap diuji (constraint putus di ambang beban — retak dulu sebagai
   peringatan). Bertahan sampai fajar = layar menang + medali emas.

## 4. Sistem (ringkas — detail di PLAN.md §3)

- **Dunia:** seed tetap, fBm 2 field (elevasi + kelembapan) → bioma
  pantai/hutan/kawah; flood-fill validasi dari spawn ke semua resource.
- **Siang/malam:** 1 hari = 180 dtk; malam = aggression naik + vision
  menyempit ke radius api; api butuh bahan bakar; tidur percepat waktu.
- **Meter saling mengunci:** lapar turun 60–70%/hari aktif; energi turun
  saat gather/craft; HP turun kalau lapar habis/diserang; pulih hanya
  kalau lapar terisi + istirahat. Sebab tiap penurunan terbaca di HUD.
- **Crafting:** resep = data; proficiency 0–100% per resep berat; batch
  hemat logistik; aktivitas bisa dijeda/dilanjutkan (resume tidak menagih
  stamina 2×).
- **Musuh:** FSM patroli/kejar/serang/lari + A* + steering; aggression/
  morale; vision siang/malam beda; stuck 3 dtk → repath; weakpoint.
- **Bangun:** 20 item; composite sederhana (bukan matter-js — tanpa vendor);
  constraint putus di ambang beban, retak/goyang dulu; preview hijau/merah;
  hanya di tanah valid.
- **Inventory:** slot terbatas + stack, hotbar 4–6, alat bertingkat
  kayu→batu→besi membuka node baru.
- **Jobs:** 12 kontrak (4 awal / 4 tengah / 4 akhir), medali
  perunggu/perak/emas by waktu, papan tugas di HUD.
- **Game feel (tier kecil/sedang):** trauma shake cap 1,0; hit-stop 40–150 ms;
  easeOutBack; squash-stretch; flash; knockback; angka pop; partikel pool;
  vignette HP rendah; kamera follow deadzone + look-ahead; aksesibilitas
  (kurangi shake/flash).
- **Test hooks:** `window.__GAME_DIAGNOSTICS__` +
  `window.__GAME_TEST_HOOKS__` (`seed()`, `setState(name)`) + bot playtest
  Playwright: framesAdvanced / distanceTravelled / stepOfFirstScore /
  softlockWindows / time-to-first-fail / 0 console error.

## 5. Screenshot (kriteria juri 1 — PALING PENTING)

4 shot, 1280×720, ≤256 KiB tiap file, via `game/src/shots.js`
(state deterministik, query `?shot=<nama>&seed=1`, pola starter shots.json):

| File | Shot | Yang HARUS terlihat (cek sebelum submit) |
|---|---|---|
| `1-start.png` | `start` | Siang, karakter di pantai, HUD health+hunger penuh, inventory kecil, node kayu/batu, papan kontrak |
| `2-play.png` | `play` | Senja, karakter menebang + api unggun (built) + pagar setengah jadi, 1 musuh mendekat di tepi vision |
| `3-night.png` | `night` | **COVER (pertama by nama)** — malam, markas diserang 3 musuh, api unggun + obor menyala, HUD health turun + hunger rendah, inventory penuh hasil gather, toolbar build |
| `4-dawn.png` | `end` | Fajar hari 3, markas lengkap (menara api + kebun + gudang), papan kontrak 12/12, medali, "Bertahan 3 Malam" |

Catatan: nama file menentukan urutan cover — cover = pertama by nama.
`3-night.png` sengaja BUKAN cover by nama? TIDAK — cover adalah file
pertama by nama, jadi `1-start.png` adalah cover di contact sheet (besar
di atas). Agar cover = adegan malam TERBAIK, beri nama: `1-night.png`
(cover, malam diserang), `2-start.png` (siang), `3-play.png` (senja),
`4-dawn.png` (fajar). Keputusan: **cover = malam** — ancaman + api +
HUD lengkap dalam satu gambar adalah yang paling membedakan di pairwise.

Ambil via Playwright chromium-1255 (`~/.cache/ms-playwright`) atau
`/opt/meta-chromium/chrome` headless; serve lokal `node serve.ts`.
Cek tiap file: dimensi + byte + HUD terbaca (pngquant bila >256 KiB,
jangan sampai HUD tidak terbaca).

## 6. Layout repo (entry — HARUS persis ini)

```
karang-api-survival-20261201/          (repo GitHub BARU, dibuat SETELAH 2026-11-30T22:00:00Z)
  main.ts                 # ditulis builder DARI NOL, stdlib saja (jangan salin starter!)
                          # salin game/ + screenshots/ ke /output, tulis dossier.json via buildDossier
  serve.ts                # server lokal untuk play-test (tulis sendiri, sederhana)
  LICENSE                 # MIT (teks MIT starter BOLEH — lisensi, bukan kode entry)
  README.md               # 3 badge live make.fun (template requirements) + deskripsi + cara jalan
  shots.json              # daftar shot (ikuti pola starter)
  game/
    index.html            # ≤1 MiB, semua ref lokal/data:, tanpa request eksternal
    src/config.js         # konstanta: dunia, meter, warna, harga
    src/random.js         # mulberry32 + weightedPick (SATU sumber acak)
    src/input.js          # keyboard + mouse
    src/world.js          # grid, fBm, bioma, flood-fill, node resource
    src/daynight.js       # jam game, fase, api/bahan bakar, hujan
    src/survival.js       # lapar/energi/HP + efek generik + sebab terbaca
    src/inventory.js      # slot/stack/hotbar, item sebagai data
    src/crafting.js       # resep data, proficiency, batch, aktivitas
    src/gather.js         # node HP, alat tepat, build grid-snap
    src/enemies.js        # FSM, A*, steering, aggression/morale, weakpoint
    src/basecamp.js       # graf upgrade markas (requires/provides/excludes)
    src/jobs.js           # 12 kontrak + medali + papan tugas
    src/save.js           # save berversi, atomik, migrasi, autosave
    src/feel.js           # trauma shake, hit-stop, tween, partikel, audio synth
    src/camera.js         # follow, deadzone, look-ahead, clamp, zoom punch
    src/hud.js            # HUD event-driven, layar, settings aksesibilitas
    src/deathcam.js       # ring buffer 5 dtk, layar kematian + saran + replay
    src/shots.js          # state scripted untuk 4 screenshot (?shot=)
    src/render.js         # gambar canvas + HUD (satu-satunya yang menggambar)
    src/main.js           # loop utama, state machine, test hooks
  screenshots/
    1-night.png  2-start.png  3-play.png  4-dawn.png
  vendor/
    makefun-game.ts       # salinan kit TANPA UBAH (byte-identik, SHA dc671875…)
  tests/                  # node --test, test-first per PLAN.md §5 (di repo, bukan di game/)
    *.test.mjs            # import modul dari ../game/src/*.js
  docs/                   # LEADERBOARD + DESIGN_BRIEF (salinan kerja; bukan gerbang)
```

## 7. Gerbang selesai (builder lapor dengan angka, bukan kata sifat)

- [ ] `npm test` (atau `node --test tests/*.test.mjs`) hijau penuh — angka tercatat.
- [ ] Bot playtest Playwright: distanceTravelled > 0, skor pertama < 60 dtk,
      softlockWindows = 0, 0 console/page error — metrik tercatat.
- [ ] `MAKEFUN_OUTPUT_DIR=out node main.ts` 2× → byte-identik (sha256 dossier.json sama).
- [ ] Gate lokal: game/ ≤993 entri / ≤48 MiB; index.html ≤1 MiB; semua ref
      lokal/data:; screenshots 4 file ≤256 KiB, 1280×720; dossier ≤1,5 MiB.
- [ ] Panel juri (subagent juri, bukan builder): LAYAK SUBMIT atau perbaikan
      tercatat + diperbaiki + juri ulang (maks 2 ronde; bila jenuh → tes
      langsung/grader sim/AMATIRMO).
- [ ] Verifikator (subagent lain): jalankan ulang SEMUA tes + main.ts 2×
      pada konten yang SUDAH di-commit; angka dibandingkan dengan angka builder.
- [ ] 16 gerbang check lokal (via `node cli/makefun.mjs check` di kit, bila
      bisa tanpa flag) — atau daftar manual dari RULES.txt bila check butuh
      bundle (bundle = tugas parent).
- [ ] Checklist pemenang §LEADERBOARD 8/8 centang.
- [ ] Repo publik chnasa/karang-api-survival-20261201, commit+push, README
      badge + About (website bounty + topic makefun) terisi.
- [ ] TIDAK ADA kode starter yang disalin (kecuali LICENSE MIT + vendor
      makefun-game.ts yang memang harus byte-identik). Scaffold pre-buka di
      ~/workspace/bounties/survival-20261201/src/ JANGAN disalin — tulis baru
      di sesi builder (thinking_reproduces ≥30%, main.ts ≥1 baris authored).

## 8. Batas & larangan

- Jangan tempel kode GPL/AGPL, starter, atau entry lain (pola saja, kata sendiri).
- Jangan pakai `eval`/`new Function`/dynamic import dari env secret.
- Jangan sentuh akun X. Jangan beli engagement/bot. Hanya gratis.
- Security flag baru → BERHENTI di langkah itu, laporkan nama file/langkah
  persis ke koordinator. Jangan lanjut tanpa persetujuan pakdhe.
- Deadline kejar: **submit ronde 1 sebelum 11:00 WIB hari ini.**
  Bila jam 09:30 belum playable end-to-end: potong juice (feel) dulu,
  potong musuh besar + cuaca dulu — Complete di atas Polish — submit safe
  entry, rework di ronde 2 (17:00 WIB).
