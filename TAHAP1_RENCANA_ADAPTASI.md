# Rencana Adaptasi Platform SAUDAGRO Tahap 1 — Peta Sistem, ERD & Reuse

Disusun 9 Des 2026. Keputusan pengurus dikunci oleh Dareean (pengurus/co-founder) — "gas".
Acuan: `RANCANGAN_WEB_TAHAP1.md` (disetujui 10 Okt 2026) + kode lama
(`~/workspace/saudagro-repo/saudagro-master`, repo Dareean/saudagro 9 Okt 2026)
+ kode Tahap B live (`saudagro-master-fixed.zip`, saudagro.vercel.app).

## 1. Tiga keputusan pengurus — DIKUNCI 9 Des 2026

| # | Keputusan | Yang dikunci | Sumber |
|---|---|---|---|
| 1 | Auto-rilis dana | **3 hari** setelah barang tiba tanpa konfirmasi terima dari peternak. Jam dihitung sejak serah terima tercatat (timbang + berita acara + foto). Pengingat ke peternak di hari ke-2. | Rekomendasi B di draf 3 keputusan |
| 2 | Sengketa | **Ketua (Aida) memutus, maks 7 hari kalender** sejak sengketa diajukan. Dareean memverifikasi bukti. Dana tetap ditahan sampai ada putusan. | Rekomendasi A di draf 3 keputusan |
| 3 | Harga referensi | **Mingguan**, dari harga petani Sigi + harga pasar Palu. Ditetapkan admin, disetujui Ketua. | Rekomendasi di draf 3 keputusan |

Keputusan §8 lain (rancangan Tahap 1) yang masih terbuka:
- **(4) Sanksi bila peternak memesan di bawah komitmen** — belum ada usulan, perlu diputus pengurus.
- **(5) Titik serah terima definitif** — usulan dokumen: saat jagung ditimbang & diterima dengan berita acara + foto (tanggung jawab kelompok tani berakhir di situ). Diambil sebagai acuan, menunggu pengesahan.
- **(6) Ambang batas kriteria lanjut/berhenti uji coba** — ditetapkan SEBELUM pilot.

## 2. Catatan Gerbang A (jujur, jangan dilewat)

Rancangan Tahap 1 §0: web baru dibangun **setelah Gerbang A terlewati** (ada ruang
penghematan nyata > margin, dan kepastian regulasi perantara dana jelas). §7: fungsi
"tahan dana" adalah risiko hukum terbesar — verifikasi apakah menampung dana pihak
ketiga butuh izin; "Jangan sentuh dana mitra sebelum Gerbang A."

Posisi dokumen ini: peta sistem, ERD, dan rencana adaptasi di bawah ini adalah
**pekerjaan desain** (langkah 1–3 alur project), bukan coding dan bukan menyentuh dana
nyata. Alur dana dirancang **portabel** (§7): status DITAHAN tidak mengasumsikan
rekening SAUDAGRO — bila verifikasi mengharuskan penyedia pembayaran berizin, yang
diganti hanya modul penampung dana, bukan alur pesanan. Dana mitra nyata tetap tidak
disentuh sampai Gerbang A + verifikasi regulasi selesai. Keputusan lanjut ke coding
tetap di pengurus.

## 3. Peta sistem (Tahap 1)

```mermaid
flowchart TB
    subgraph PUBLIK [Publik - sudah live Tahap B]
        L["/ - Landing"]
        D["/daftar - Pendaftaran mitra"]
    end
    subgraph AUTH [Auth - BARU]
        M["/masuk - No HP + OTP via WA/SMS"]
        V["/verifikasi - Verifikasi mitra"]
    end
    subgraph TANI [Dasbor Kelompok Tani - ADAPTASI]
        T["/tani - Ringkasan lot, pesanan masuk, dana"]
        TL["/tani/lot - Kelola lot"]
        TP["/tani/pesanan - Konfirmasi, kirim"]
        TD["/tani/dana - Dana diterima/menunggu"]
    end
    subgraph TERNAK [Dasbor Peternak - ADAPTASI]
        P["/peternak - Ringkasan komitmen, harga efektif"]
        PK["/peternak/komitmen - Buat/kelola komitmen"]
        PC["/peternak/katalog - Penawaran lot, harga 3 angka"]
        PO["/peternak/pesanan/:id - Konfirmasi Terima, sengketa"]
    end
    subgraph BERSAMA [Bersama - BARU]
        H["/harga - Harga referensi + riwayat"]
        S["/sengketa - Daftar & detail sengketa"]
        PR["/profil - Data mitra, status verifikasi"]
    end
    subgraph ADMIN [Admin SAUDAGRO - ADAPTASI]
        AV["/admin/verifikasi - Antrean verifikasi mitra"]
        AK["/admin/konsolidasi - Papan konsolidasi TERPENTING"]
        AD["/admin/dana - Monitor dana ditahan/dilepas"]
        AH["/admin/harga - Tetapkan harga referensi"]
        AI["/admin/indikator - 6 indikator uji coba"]
    end
    subgraph BE [Backend - BARU: Supabase]
        SA["Supabase Auth - HP/OTP, peran mitra"]
        DB[("Postgres + RLS - data per mitra")]
        EF["Edge Function - auto-rilis 3 hari + pengingat hari ke-2"]
    end
    PUBLIK --> AUTH
    AUTH --> TANI
    AUTH --> TERNAK
    AUTH --> ADMIN
    TANI --> BE
    TERNAK --> BE
    ADMIN --> BE
    BERSAMA --> BE
    EF --> DB
```

Alur dana (state machine, rancangan §4b) — dikunci N=3 hari:
`DIBUAT -> DANA_DITERIMA (DITAHAN) -> DIKIRIM -> DITERIMA -> DANA_DILEPAS`,
cabang `SENGKETA` (dana tetap ditahan, putusan maks 7 hari) dan `BATAL`
(dana kembali ke peternak). Auto-rilis oleh Edge Function bila tidak ada
Konfirmasi Terima dalam 3 hari setelah serah terima tercatat.

## 4. ERD (Supabase / Postgres — Tahap 1)

```mermaid
erDiagram
    mitra ||--o{ lot : "daftarkan"
    mitra ||--o{ komitmen : "buat (peternak)"
    mitra ||--o{ pesanan : "peternak & kelompok tani"
    lot ||--o{ pesanan : "dipasok dari"
    komitmen ||--o{ pesanan : "dipenuhi oleh"
    pesanan ||--o{ pengiriman : "dikirim"
    pesanan ||--|| serah_terima : "diterima"
    pesanan ||--|| dana : "dananya"
    pesanan ||--o{ sengketa : "disengketakan"
    harga_referensi ||--o{ pesanan : "acuan harga"
    mitra {
        uuid id PK
        text jenis "kelompok_tani | peternak | admin"
        text nama
        text hp
        text kabupaten
        text kecamatan
        text desa
        text status_verifikasi "menunggu | terverifikasi | ditolak"
        text kapasitas "luas lahan / jumlah ayam"
        timestamptz dibuat_pada
    }
    lot {
        uuid id PK
        uuid mitra_id FK "kelompok tani"
        text kode
        text asal
        date tanggal_panen
        numeric kadar_air
        numeric kuantitas_kg
        numeric sisa_kg
        text lokasi_gudang
        text jadwal_tersedia
        text status "aktif | habis"
    }
    komitmen {
        uuid id PK
        uuid peternak_id FK
        numeric volume_kg
        text jadwal
        text spesifikasi_mutu
        text status "aktif | terpenuhi | batal"
    }
    pesanan {
        uuid id PK
        text kode
        uuid komitmen_id FK
        uuid lot_id FK
        uuid peternak_id FK
        uuid kelompok_tani_id FK
        numeric kuantitas_kg
        numeric harga_petani
        numeric margin "maks 5%"
        numeric harga_total
        text status "DIBUAT | DITAHAN | DIKIRIM | DITERIMA | DILEPAS | SENGKETA | BATAL"
        timestamptz dibuat_pada
    }
    pengiriman {
        uuid id PK
        uuid pesanan_id FK
        date tanggal_kirim
        text pengangkut
        text foto_url
        text status
    }
    serah_terima {
        uuid id PK
        uuid pesanan_id FK
        timestamptz tanggal
        numeric berat_timbang_kg
        text berita_acara_url
        text foto_url
        numeric kadar_air_periksa
        text kebersihan_periksa
    }
    dana {
        uuid id PK
        uuid pesanan_id FK
        numeric jumlah
        text status "DITERIMA | DITAHAN | DILEPAS | DIKEMBALIKAN"
        timestamptz tanggal
    }
    sengketa {
        uuid id PK
        uuid pesanan_id FK
        text jenis "mutu | jumlah | keterlambatan"
        text bukti_foto_url
        text status "DIAJUKAN | DIPROSES | DIPUTUS"
        text putusan
        uuid diputus_oleh FK "admin/ketua"
        timestamptz tanggal_putusan
    }
    harga_referensi {
        uuid id PK
        numeric harga_per_kg
        date berlaku_dari
        uuid ditetapkan_oleh FK
        uuid disetujui_oleh FK
        timestamptz dibuat_pada
    }
```

Catatan ERD:
- Setiap pesanan wajib terhubung ke lot dan kedua mitra (keterlacakan, rancangan §6).
- RLS: mitra hanya melihat data miliknya; admin melihat semua.
- `dana.status` tidak mengasumsikan rekening SAUDAGRO (§7 — portabel ke penyedia
  pembayaran berizin bila diperlukan).
- Tidak ada tabel telur, UMKM, kontrak B2B, atau komisi di Tahap 1.

## 5. Rencana reuse — kode lama → Tahap 1

Sumber: `~/workspace/saudagro-repo/saudagro-master/src` (repo Dareean/saudagro 9 Okt).

### 5a. Dipakai ulang / diadaptasi

| File lama | Jadi apa di Tahap 1 | Yang diubah |
|---|---|---|
| `FarmerDashboard.tsx` | Dasbor Kelompok Tani (`/tani`, `/tani/lot`, `/tani/pesanan`, `/tani/dana`) | Buang telur/UMKM; sambung ke Supabase (bukan `seedData`/`localStorage`); tambah kelola lot + input pengiriman + dana |
| `AdminDashboard.tsx` | Dasbor Admin (`/admin/*`) | Buang telur/UMKM/B2B; tambah papan konsolidasi, monitor dana, harga referensi, indikator uji coba |
| `AuthModal.tsx` | Login (`/masuk`, `/verifikasi`) | Ganti auth palsu (`localStorage`) dengan Supabase Auth (HP + OTP via WA/SMS) |
| `MarketplaceCorn.tsx` | Katalog lot (`/peternak/katalog`) | Buang komisi; tampilkan harga 3 angka (petani + margin maks 5% + total); filter lokasi, harga, kadar air, jadwal |
| `CornListing` (type) | Entitas `lot` | Sesuaikan field ke ERD §4 (kuantitas, kadar air, tanggal panen, gudang, jadwal) |
| `TransactionOrder` (type) | Entitas `pesanan` | Ganti komisi 3% dengan margin maks 5%; ganti `OrderStatus` dengan state machine dana Tahap 1; tambah tautan lot + komitmen |
| `Sidebar.tsx`, `TopHeader.tsx` | Kerangka layout semua dasbor | Dipakai ulang, sedikit penyesuaian peran |
| `AnimatedTrendChart.tsx` | `/admin/indikator` | Dipakai untuk tren sederhana 6 indikator uji coba (bukan analitik mewah) |

### 5b. Dihapus (tidak ada di Tahap 1)

| File / konsep lama | Alasan |
|---|---|
| `EggFarmerDashboard.tsx`, `UMKMDashboard.tsx` | Tidak ada peran peternak telur / UMKM di Tahap 1 |
| `MarketplaceEggs.tsx`, `EggListing` | Tidak ada alur telur di Tahap 1 |
| `B2BContractsView.tsx`, `ContractDetailsModal.tsx` | Tidak ada kontrak B2B di Tahap 1 |
| Peran `EGG_FARMER`, `UMKM_BUYER` | Hanya 3 peran: kelompok tani, peternak, admin |
| `commissionRate` / `commissionFee` (3% jagung, 5% telur) | Diganti margin maks 5% yang transparan (bukan komisi) |
| `PaymentMethod` qris / va / cod | Tahap 1 = transfer tercatat manual + penyedia pembayaran berizin bila perlu (§5: tanpa payment gateway sendiri) |
| `AppContext` + `seedData` + `localStorage` | Diganti Supabase (Auth + Postgres + RLS). Data palsu tidak dipakai lagi |
| `simulatePayment`, negosiasi harga di `TransactionOrder` | Alur Tahap 1: harga dari referensi bersama, bayar → tahan → rilis (tanpa simulasi) |

### 5c. Dibangun baru

- Backend Supabase: Auth (HP/OTP), 9 tabel ERD §4, RLS per mitra, Edge Function
  auto-rilis 3 hari + pengingat hari ke-2.
- Alur pemesanan 9 langkah (rancangan §4a) + state machine dana (§4b).
- Alur sengketa (`/sengketa`: DIAJUKAN → DIPROSES → DIPUTUS, putusan maks 7 hari).
- Papan konsolidasi (`/admin/konsolidasi`) — layar terpenting Tahap 1.
- Komitmen pesanan (`/peternak/komitmen`) + harga referensi (`/harga`, `/admin/harga`).
- Serah terima: Konfirmasi Terima + foto + berita acara (titik serah terima §8.5).

## 6. Langkah berikut (alur project)

1. **Prototipe UI** — mockup/brief layar utama Tahap 1 (papan konsolidasi, katalog
   lot 3 angka, detail pesanan + Konfirmasi Terima, monitor dana). Rancangan §3
   adalah peta halamannya.
2. **Persetujuanmu** atas dokumen ini + prototipe UI (langkah 4 alur project).
3. **Coding** — tarik komponen lama (§5a), hapus yang §5b, bangun backend + alur
   baru (§5c), mulai dari auth + dasbor tani/peternak, lalu admin/konsolidasi.
4. **Verifikasi** — build lolos, RLS mengisolasi data per mitra, auto-rilis
   teruji di lokal (dry-run, tanpa dana nyata), baru deploy.

Yang TIDAK dilakukan sebelum Gerbang A + verifikasi regulasi (§7): menyentuh dana
mitra nyata. Pengembangan dan pengujian jalan di lokal / data fiktif dulu.
