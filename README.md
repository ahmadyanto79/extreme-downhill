# EXTREME DOWNHILL — 3D Mountain Bike Racing

Game balapan sepeda gunung 3D ekstrem menuruni jalur berbahaya dengan visual 3D tajam, rival balap AI, 8 pilihan lintasan, 3 sepeda downhill, kustomisasi pembalap lengkap, serta optimasi mobile landscape & kontrol desktop.

## Fitur Utama
- **8 Pilihan Lintasan**:
  1. **Desert Canyon** — Ngarai pasir, kaktus, bukit pasir, & 3 lompatan jurang.
  2. **Snow Mountain** — Pegunungan bersalju, tikungan tajam, & jalur es licin.
  3. **Green Mountain** — Lembah hijau & rangkaian lompatan berirama tinggi.
  4. **Dark Forest** — Hutan lebat berlumpur, akar/batang kayu, genangan air, & lampu depan sinematik.
  5. **Extreme Rocky Trail** — Punggung tebing curam, batu besar, & lompatan ekstrem.
  6. **Volcano Ridge** — Jalur obsidian & retakan lava panas menyala yang harus dilompati.
  7. **Bamboo Waterfall Valley** — Hutan bambu, jembatan kayu sungai, & batu lumut licin.
  8. **Redwood Bike Park** — Sirkuit kejuaraan dengan papan North-Shore & gerbang slalom.
- **16 Pembalap Sekaligus & Gerbang Start Downhill**: Bersaing melawan **15 pembalap rival AI** di atas platform start kayu lengkap dengan palang mekanis & lampu start *Merah–Kuning–Hijau*, indikator posisi `#1/16`, dan papan peringkat finish.
- **Karakter Realistis & Animasi Alam**: Semua pembalap memiliki wajah detail (mata ber-iris, alis, hidung, bibir/mulut, dan telinga), pepohonan & rumput bergoyang ditiup angin, serta permukaan tanah bertekstur FBM & *bump map* realistis.
- **3 Sepeda Downhill**: **Downhill Pro**, **Enduro Beast**, dan **Extreme Rider** dengan model 3D serta statistik Kecepatan, Handling, Stabilitas, dan Suspensi berbeda.
- **Karakter & Gear Pro Downhill**: Pilihan karakter pria/wanita, nomor punggung balap, warna kulit, gaya rambut, *Downhill Racing Suit* / *Jersey MTB*, *Tas Hydropack*, *Neck Brace*, sarung tangan, sepatu flat MTB, dan 3 jenis helm + warna lensa goggle.
- **8 Trik Gaya Udara & Fisika Realistis**: *Tailwhip*, *No-Hander*, *Barspin*, *Tabletop*, *One-Hander Nac*, *360 Spin*, *Superman*, dan *Backflip*, ditambah *Wheelie*, suspensi bergerak, dan partikel permukaan.

## Build Aplikasi via GitHub Actions

Repositori ini sudah dilengkapi 2 workflow otomatis di `.github/workflows/`:

1. **Build Android APK** (`.github/workflows/build-android.yml`)
   - Otomatis berjalan saat `push` ke branch `main`/`master` atau dapat dijalankan manual di tab **Actions → Build Android APK → Run workflow**.
   - Menghasilkan artifact **`EXTREME-DOWNHILL-Android-APK`** berisi file `app-debug.apk` (siap langsung di-install di HP Android!) dan `app-release-unsigned.apk`.

2. **Deploy Web / PWA ke GitHub Pages** (`.github/workflows/deploy-web.yml`)
   - Otomatis mem-build versi web dan men-deploy ke GitHub Pages (aktifkan **Settings → Pages → Source: GitHub Actions** pada repo GitHub).

## Build Lokal

```bash
# Install dependensi
npm install

# Jalankan mode pengembangan web
npm run dev

# Build bundle produksi web
npm run build

# Sinkronisasi & build Android Debug APK secara lokal
npm run android:apk
```
