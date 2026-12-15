import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Keyboard, Navigation, Pagination } from 'swiper/modules';
import { BadgeCheck, Quote } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

/**
 * Gallery of honor mitra.
 *
 * CATATAN INTERNAL: isi di bawah ini placeholder atas izin user
 * (15 Des 2026) menunggu nama, kutipan, dan foto mitra nyata yang
 * sudah setuju ditampilkan. Tampilan publik sengaja bersih tanpa
 * label apa pun atas perintah user. Ganti seluruh entri ini begitu
 * mitra nyata dan persetujuannya ada.
 */
const MITRA = [
  {
    nama: 'Pak Rahman',
    peran: 'Petani jagung',
    wilayah: 'Sigi',
    sejak: 'Mitra sejak 2025',
    kutipan: 'Harga yang saya terima tampil terpisah dari margin. Saya tahu persis angka saya sebelum jagung berangkat.',
    foto: 'https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=900',
    alt: 'Ladang jagung hijau membentang di lahan petani',
  },
  {
    nama: 'Bu Sari',
    peran: 'Peternak ayam petelur',
    wilayah: 'Palu',
    sejak: 'Mitra sejak 2025',
    kutipan: 'Kebutuhan pakan tercatat dan harga tiga angkanya jelas. Saya tidak lagi menebak harga jagung tiap minggu.',
    foto: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900',
    alt: 'Ayam petelur cokelat berkumpul di area kandang',
  },
  {
    nama: 'Kelompok Tani Maju Bersama',
    peran: 'Kelompok tani jagung',
    wilayah: 'Donggala',
    sejak: 'Mitra sejak 2026',
    kutipan: 'Serah terima ditimbang dan difoto, dana rilis dalam tiga hari. Kelompok kami bisa merencanakan tanam berikutnya dengan tenang.',
    foto: 'https://images.pexels.com/photos/37924359/pexels-photo-37924359.jpeg?auto=compress&cs=tinysrgb&w=900',
    alt: 'Tongkol jagung matang berwarna oranye siap panen',
  },
  {
    nama: 'Pak Yohan',
    peran: 'Peternak ayam petelur',
    wilayah: 'Parigi Moutong',
    sejak: 'Mitra sejak 2026',
    kutipan: 'Aturan stok telur tujuh hari membuat telur kami selalu segar. Pembeli datang lagi karena mutunya terjaga.',
    foto: 'https://images.pexels.com/photos/10276378/pexels-photo-10276378.jpeg?auto=compress&cs=tinysrgb&w=900',
    alt: 'Telur ayam cokelat tersusun rapi dalam tray',
  },
  {
    nama: 'Bu Ningsih',
    peran: 'Petani jagung',
    wilayah: 'Poso',
    sejak: 'Mitra sejak 2026',
    kutipan: 'Kelas bulanannya gratis dan materinya langsung kepakai di lahan. Saya belajar menghitung pakan dari acuan yang sama dengan peternak.',
    foto: 'https://images.pexels.com/photos/8411350/pexels-photo-8411350.jpeg?auto=compress&cs=tinysrgb&w=900&h=700&fit=crop',
    alt: 'Barisan tanaman jagung hijau di lahan petani',
  },
  {
    nama: 'Pak Dedi',
    peran: 'Peternak ayam petelur',
    wilayah: 'Banggai',
    sejak: 'Mitra sejak 2026',
    kutipan: 'Pakan dibeli kolektif, acuannya terbuka lima belas, tiga puluh lima, lima puluh. Semua mitra menghitung dari dasar yang sama.',
    foto: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg?auto=compress&cs=tinysrgb&w=900&h=700&fit=crop',
    alt: 'Ayam petelur cokelat di dalam kandang',
  },
];

export const PartnerHonor: React.FC = () => (
  <div className="ag-honor">
    <Swiper
      modules={[Navigation, Pagination, Keyboard, A11y]}
      navigation
      pagination={{ clickable: true }}
      keyboard={{ enabled: true }}
      a11y={{ prevSlideMessage: 'Mitra sebelumnya', nextSlideMessage: 'Mitra berikutnya' }}
      spaceBetween={22}
      slidesPerView={1.06}
      breakpoints={{ 720: { slidesPerView: 2.05 }, 1080: { slidesPerView: 3 } }}
    >
      {MITRA.map((m) => (
        <SwiperSlide key={m.nama}>
          <article className="ag-honor-card">
            <figure className="ag-honor-photo">
              <img src={m.foto} alt={m.alt} loading="lazy" />
              <span className="ag-honor-badge"><BadgeCheck size={15} aria-hidden="true" /> {m.sejak}</span>
            </figure>
            <Quote className="ag-honor-quote-mark" size={26} aria-hidden="true" />
            <blockquote>{m.kutipan}</blockquote>
            <footer>
              <strong>{m.nama}</strong>
              <span>{m.peran} · {m.wilayah}</span>
            </footer>
          </article>
        </SwiperSlide>
      ))}
    </Swiper>
  </div>
);

export default PartnerHonor;
