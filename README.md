# RanForma

RanForma adalah workspace lokal untuk merancang design system. Warna, tipografi, layout, komponen, motion, preview, inspector dan export memakai satu model token. Tampilan aplikasi menggunakan bahasa Inggris. Tidak perlu akun, backend, AI API, API key, atau layanan font.

## Menjalankan

Gunakan Node.js 24.15 atau lebih baru dalam seri 24 dan npm. Rentang lain yang didukung tooling ada di [package.json](package.json). Jalankan dari root project.

```sh
npm ci
npm run dev
```

Buka alamat yang dicetak Vite. Gunakan origin yang sama setiap kali membuka proyek. Perbedaan hostname, port, profil atau browser berarti ruang penyimpanan berbeda. Gunakan localhost atau HTTPS untuk Clipboard dan UUID. Untuk hosting statis, arahkan URL aplikasi ke index.html agar deep link dapat dimuat ulang.

## Alur penggunaan

1. Pilih **Create project**, salah satu dari lima kartu preset atau **Browse projects**. **Neutral** memakai baseline warna abu-abu lembut dengan radius dan motion yang berbeda dari preset Minimal. Keduanya sudah berisi nilai token editable untuk warna, type, layout dan motion. **My projects** di `/projects` menyediakan pencarian, filter proyek berbintang dan draft, versi terakhir, rename, duplicate, hapus dengan konfirmasi, backup dan import. Proyek disimpan di browser ini, jadi unduh backup sebelum membersihkan data situs.
2. Pilih **Design DNA** untuk membuat alternatif. Kunci kelompok yang ingin dipertahankan. **Use generated tokens** memperbarui kelompok terpilih dan menyimpannya otomatis. Ikuti saran dari Overview untuk memeriksa tema aktif dan menyimpan versi. **Create new project** membuat salinan independen.
3. Di **Color**, pilih primitive dan ubah lewat picker atau kolom nilai. Gunakan **Set color** untuk input teks. Atur peran kedua tema melalui **Themes**. Tambahkan brand preset dari palet dan pemetaan tema. Gunakan **Library** untuk memuat favorit. Gambar lokal dibatasi 6 MiB dan disampel menjadi 96 × 96 piksel. Hanya warna yang dipilih masuk ke proyek.
4. Atur skala lewat **Typography** dan **Layout**, lalu coba **Components** dan **Motion**. Override komponen dapat dikembalikan dengan **Reset to global**. Pin peran tipografi saat mengubah skala. Tambahkan recipe komponen beserta state, atur kolom per breakpoint dan bandingkan preset motion. Coba hasilnya di **Live preview**.
5. Jalankan **UX Inspector** pada template atau katalog yang dipilih. Matikan simulasi sebelum scan. Tinjau saran kontras, lalu periksa ulang setelah perubahan. Periksa keyboard, urutan fokus, isi dan makna status secara manual.
6. Token yang valid tersimpan otomatis setelah jeda singkat. Status penyimpanan dan toast memberi tahu hasilnya. Nilai yang belum valid akan ditahan sampai diperbaiki atau dibuang. Undo dan redo tersedia di toolbar atau Ctrl/Cmd + Z dan Ctrl/Cmd + Shift + Z di luar input. Riwayat menyimpan 50 langkah selama sesi.
7. **Developer export** menggunakan nilai preview termasuk perubahan yang sedang disimpan. Pilih kategori, tema dan format lalu **Copy** atau **Download**. CSS memakai data-theme atau kelas dark. Referensi warna memakai ID yang stabil. JSON mempertahankan struktur token. Adapter framework memetakan sebagian nilai, lihat [catatan QA](QA.md).
8. **Backup** menghasilkan JSON proyek v2 berisi token, tema, bintang, halaman default, versi, laporan, brand dan preset motion. **Import backup** menerima v1 dan v2 hingga 8 MiB. Impor membuat ID baru dan mempertahankan proyek lama. Koleksi palet favorit tersimpan terpisah. Gunakan **Versions** untuk menyimpan hingga 12 snapshot token, membandingkan kelompok dan memulihkan pilihan secara otomatis.

## Halaman dan inspeksi

- Pilih Dashboard untuk Analytics, Projects atau Commerce. Coba periode berbeda, pindahkan tugas atau telusuri pesanan. Landing page menyediakan Enterprise, Creative dan Editorial dengan navigasi bagian dan FAQ. Authentication, E-commerce dan LMS tersedia di Other screens.
- Atur lebar otomatis atau 160–1920 px, ganti teks dan urutan bagian. Pengaturan halaman tersimpan otomatis sebagai default proyek. Mengganti varian mengatur ulang judul dan deskripsi. Interaksi contoh memakai data lokal sementara.
- Bandingkan tema, brand atau revisi dengan halaman yang sama. **Expand** memperbesar halaman. Gunakan **View tools** untuk mengatur tampilan di dialog atau layar kecil. **Inspect** membawa pilihan ke Inspector. Proyek menyimpan delapan laporan terbaru, hingga 200 temuan axe per laporan. Snapshot dan laporan dapat menyertakan nilai draft saat diambil.

## Pertukaran token

Gunakan nama dan grup warna unik per jalur. Alias menunjuk langsung ke warna dasar. Masukan OKLCH opak di luar sRGB dengan lightness 0–1 dan chroma hingga 0,5 mempertahankan nilai OKLCH untuk preview dan CSS yang mendukungnya. Perhitungan kontras, simulasi, gradien dan DTCG memakai nilai cadangan sRGB.

[exchange.ts](src/exchange.ts) mengekspor sebagian [format DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/) untuk [warna](https://www.designtokens.org/tr/2025.10/color/), ukuran huruf, spacing, radius dan durasi. Impor menerima profil warna RanForma hingga 512 KiB dengan palet sRGB opak bergrup dan minimal satu pemetaan tema lengkap. Satu tema mengisi kedua mode. Stop gradien kembali ke primary dan accent. Tinjau hasil preview sebelum mengganti warna.

## Pemulihan

Tunggu **Saved locally** sebelum menutup tab. Undo dan redo hanya tersedia selama sesi. RanForma mencoba memulihkan draft valid terakhir melalui sessionStorage saat memuat ulang proyek yang tersimpan di tab yang sama. Pilih pulihkan atau abaikan sebelum melanjutkan. IndexedDB dapat hilang jika data situs dihapus. Simpan backup terpisah. Saat penyimpanan gagal, coba Retry atau unduh backup. Jika tab lain sudah menulis revisi baru, simpan backup versi ini, muat ulang lalu import sebagai proyek lain untuk membandingkan.

## Struktur

- [model.ts](src/model.ts) mendefinisikan schema Zod, preset, ID warna, unit dan hubungan tema. Nama peran tetap agar perubahan urutan palet tidak memutus referensi.
- [ui.tsx](src/ui.tsx) menyediakan primitive form bersama. Pemilih memakai Radix Select dengan nama aksesibel, indikator opsi aktif, menu portaled, navigasi keyboard dan penutupan lewat Escape. Select native tetap digunakan di contoh komponen serta halaman preview.
- [store.ts](src/store.ts) menangani draft dan riwayat per ID, antrean transaksi Dexie, versi backup dan favorit. [Workspace.tsx](src/Workspace.tsx) mengatur navigasi serta memuat studio sesuai kebutuhan.
- [Sample.tsx](src/Sample.tsx) dan [sample.css](src/sample.css) membatasi efek token di contoh. [FullPages.tsx](src/FullPages.tsx), [Preview.tsx](src/Preview.tsx) dan [Inspector.tsx](src/Inspector.tsx) menggunakan renderer yang sama.
- [generate.ts](src/generate.ts) menghasilkan teks tanpa mengeksekusi kode pengguna. Framework tujuan tidak menjadi dependency aplikasi.

## Verifikasi

```sh
npm run typecheck
npm run build
npm run lint
npm run format:check
npm test
npm audit
npm run preview
```

Lihat [QA.md](QA.md) untuk hasil aktual, cakupan, trade-off dan pemeriksaan yang tersisa.
