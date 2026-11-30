# LEADERBOARD — Survival Game (best-survival-game-20261130-2200)

> Riset AMATIRMO putaran 1–3, koordinator, Sel 1 Des 2026 ~06:05 WIB.
> Skill: makefun_leaderboard_analysis. Gerbang build: LOLOS (checklist di bawah).

## Template (diisi per skill)

- **Bounty & kategori:** Make the best survival game — `best-survival-game-20261130-2200`, Games.
- **Prize:** $100, 50 tempat dibayar (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6–14 $2, 15–50 $1).
- **Entry fee (requirements API live):** null — GRATIS. Terverifikasi 1 Des 05:35 WIB.
- **Deadline & round close:** entries close 2026-12-01T22:00:00Z = **Sel 2 Des 05:00 WIB**.
  Round 1 (blind) cutoff 2026-12-01T04:00:00Z = **hari ini 11:00 WIB** — ini deadline
  yang dikejar untuk submit ronde 1. Ronde 2: 17:00 WIB, ronde 3: 23:00 WIB,
  final: 2 Des 05:00 WIB. Hasil final paling lambat 16 Des 2026.
- **Waktu pembacaan:** 1 Des 2026 06:05 WIB. Sumber: requirements API +
  leaderboard API + rounds API (dua sumber independen untuk angka bounty).
- **Arah skor:** lebih tinggi lebih baik (judge win rate, Bradley-Terry).
- **Tipe leaderboard:** BLIND (blind_rounds, 4 ronde). `scores_visible: false`,
  `placements: after_finalize`. Tidak ada skor/rank siapa pun yang terlihat
  sampai hasil dipublikasi. Yang terlihat setelah tiap ronde: rank + skor
  SENDIRI saja via GET /rounds (+ 5 di atas / 5 di bawah via /rounds/board).
- **Threshold top 10:** TIDAK DIKETAHUI (blind, 0 entry saat dibaca).
- **Top 3 bounty ini:** belum ada (0 entry).
- **Jumlah entry ter-rank:** 0 (entries_count 0, leaderboard entries []).
- **Posisi kita:** belum terkirim — "not ranked".
- **Gap vs top 10:** unknown (belum ada skor live; dev rate BUKAN rank — tidak diklaim).

## Putaran 2 — Top 3 bounty SEFORMAT (sumber pengganti: bounty fighting game)

Bounty ini blind + 0 entry, jadi putaran 2 memakai bounty program/v1 game
seformat yang SUDAH final dan juri + format penilaiannya identik
(juri AI pairwise atas screenshot + outline sumber, z-ai/glm-5.3-flash):
`best-two-player-fighting-game-20261129-1200`, final 30 Nov 13:34 WIB,
7.242 entry. Sumber 1: leaderboard API live. Sumber 2: judul + pola yang
sama muncul di post-mortem Physics (Gantry Bay) — dua sumber independen.

| Rank | Handle | Judul entry (dipotong) |
|---|---|---|
| 1 | hwang-steven | SELVAGE: 16 stitched rag-doll mill creatures: 192 moves with frame data and reach, 12 stages, 160 combo & read trials, 16-rung CPU ladder, cancels, hit-stop, parry, Read Ledger, training room |
| 2 | kiencx | PAPERWEIGHT: origami desk fighters — 10 folded fighters, 121 moves with frame data and reach in cm, a training ... |
| 3 | lufiaq | LANTERN ROW: 14 night-market stall-keepers duel on 10 monsoon rooftops — 168 moves with frame data and reach, ... |
| 4 | gentle-badger-68 | KILNFALL: 8 fighters, 5 arenas, frame data with visible reach, block/parry/throw |
| 5–10 | europa-nova, kestrel-desk, cheneyc9, edo-john, irvan-motion, apiit | Tollbridge; Bramblebout; EMBERLINE 6 fighters/48 moves/4 stages; PAPER CLASH 12 fighters/132 moves; Inkblade Duel 8 duelists/4 stages/6-duel ladder; Brass & Bramble 4 fighters, parry→riposte |

(Skor win rate per entry tidak dipublikasikan di JSON leaderboard —
`performance.judge.win_rate_micro` null, metrics_withheld true. Rank +
judul adalah sinyal yang tersedia; ditulis sebagai "diketahui dari rank",
bukan dari skor.)

### Pola yang dipakai peringkat 1–3 (ketiganya punya)

1. **Angka BESAR yang konkret di judul:** 10–16 karakter/fighter, 121–192
   move dengan frame data, 10–12 stage/arena. Kuantitas konten yang bisa
   dihitung juri dari outline + judul.
2. **Tema orisinal bernama + kohesif:** rag-doll mill creatures, origami
   desk fighters, night-market stall-keepers — bukan tiruan game komersial.
3. **Mode terstruktur + sandbox:** training room, trials (160), CPU ladder
   (16-rung), arcade ladder — bukan hanya arena bebas.
4. **Mekanik kedalaman yang dinamai:** frame data + reach terlihat, cancels,
   hit-stop, parry, read/ledger. Juri kriteria 2 (fun/depth) membaca ini.
5. **Struktur sumber rapi** (kriteria 5 juri): file per pekerjaan, nama
   fungsi sesuai tugas — pola yang sama di semua pemenang game sebelumnya.

### Yang mereka TIDAK lakukan

- Tidak ada yang menang dengan satu arena + satu mode saja.
- Tidak ada yang memakai nama/karakter game komersial.
- Tidak ada judul yang generik tanpa angka ("a fighting game" saja —
  peringkat 5 "Tollbridge: a two-player fighting game" kalah dari yang
  berangka).

## Putaran 3 — Apakah pola itu berlaku untuk survival?

Pertanyaan lanjutan putaran 2: "apakah pola jumlah-besar + mode terstruktur
juga yang dinilai juri survival?" Jawaban dari RULES.txt (teks juri, sealed,
kata per kata) — YA, dan lebih eksplisit:

- Kriteria 1 (paling penting): game survival LENGKAP yang terlihat di
  screenshot: karakter di dunia dengan siang DAN malam, readout health +
  hunger, inventory kecil, sesuatu yang dikumpulkan + sesuatu yang dibangun,
  ancaman di layar. Entry yang bukan game playable kalah dari yang playable.
- Kriteria 2: gathering → crafting yang menjawab bahaya, ritme siang-malam
  yang mengubah apa yang aman, pilihan yang mengorbankan satu resource
  untuk menyelamatkan yang lain.
- Kriteria 3: input responsif, hit/pickup terbaca instan, kamera yang
  menunjukkan bahaya sebelum tiba.
- Kriteria 4: dunia dengan cuaca, cahaya, mood sendiri; makhluk yang bisa
  dibedakan; HUD dalam art yang sama dengan dunia.
- Kriteria 5: outline sumber — file terpisah per satu pekerjaan, dinamai
  sesuai tugasnya.

Ditambah pola Physics (Gantry Bay 88,6%, dua sumber: POSTMORTEM.md +
CHECKLIST pakdhe_winner_analysis): 16 jobs + free sandbox; failure
feedback + replay; progresi/persistensi + 27 parts. Ketiganya MAP LANGSUNG
ke kriteria juri survival 1–2.

## Checklist pemenang survival (gerbang build — 8/8 wajib dicek)

| # | Pola pemenang | Dipenuhi dengan cara (lihat DESIGN_BRIEF.md) |
|---|---|---|
| 1 | 10+ mode tujuan + sandbox bebas | 12 kontrak "Papan Tugas Karang Api" + mode bebas "Jelajah Pulau" |
| 2 | Failure feedback + replay | Layar kematian: sebab terbaca + 1 saran konkret + death-cam replay 5 dtk + retry instan |
| 3 | 16+ bagian/item | 20 item bangun (fondasi s.d. perban) |
| 4 | Progresi/persistensi | Graf upgrade markas, medali per kontrak, save berversi + autosave |
| 5 | Angka besar konkret di judul | Judul entry menyebut 12 kontrak / 20 buildable / 3 bioma / 8 ancaman |
| 6 | Satu tema bernama kohesif | "Karang Api" — pulau vulkanik, semua scene/item/musuh satu tema |
| 7 | Screenshot = kriteria 1 juri | Cover menunjukkan SEKALIGUS: karakter, malam, health+hunger, inventory, gathered, built, ancaman |
| 8 | Struktur outline rapi | game/src/*.js satu pekerjaan per file, nama fungsi = tugasnya; tanpa lib besar (tanpa vendor engine — semua kode sendiri, outline penuh milik kita) |

## Yang masih unknown (ditulis, bukan ditebak)

- Threshold top 10 / dev rate lawan: blind, 0 entry — tidak diketahui
  sampai ronde 1 selesai (~11:00 WIB). Rework nanti memakai rank sendiri
  dari /rounds, bukan tebak-tebakan.
- Screenshot entry peringkat 1–3 fighting: tidak dibuka di sesi ini
  (butuh browser). Judul + pola sudah cukup untuk gerbang build; screenshot
  mereka BUKAN pola yang ditiru (dilarang tiru entry lain).
- Kekuatan 4 house game: starter = house game #2 (lemah–kuat, urutan
  ke-2 dari 4). 3 house game lain + 3 rung dev tidak ada di kit dev
  (baru di final kit). Strategi: kalahkan starter dengan jelas — game
  lengkap vs Block Dodger (dodge + collect saja, tanpa survival sama sekali).

## Strategi build (satu kalimat)

Entry ini menang dengan cara **menunjukkan game survival PALING LENGKAP di
screenshot** (semua elemen kriteria 1 dalam satu cover malam) + **angka
konten besar yang terhitung** (12 kontrak, 20 buildable, 3 bioma) + **mode
terstruktur + sandbox**, meniru pola peringkat 1–3 fighting game dan
Gantry Bay (Physics).

## Aksi rework (bila ronde 1 memberi rank di luar top 10)

- Satu perubahan per ronde, diukur dari /rounds/board (5 di atas/bawah).
- Rework hanya bila ada gap terukur atau pola 1–3 yang kita lewatkan.
- Bukti lokal sebelum re-submit: `npm test` hijau + main.ts 2× byte-identik
  + panel juri ulang atas screenshot baru. Jangan submit "untuk coba-coba".

## Stop / lanjut

- LANJUT ke build sekarang — gerbang riset lolos (checklist 8/8 + strategi
  satu kalimat). Target: submit ronde 1 sebelum 11:00 WIB.
