import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Keyboard, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

export interface CarouselPhoto { src: string; alt: string; caption: string; }

/** Carousel foto kemitraan (Swiper): geser di ponsel, tombol dan indikator jelas. */
export const PhotoCarousel: React.FC<{ photos: CarouselPhoto[] }> = ({ photos }) => (
  <div className="ag-carousel">
    <Swiper
      modules={[Navigation, Pagination, Keyboard, A11y]}
      navigation
      pagination={{ clickable: true }}
      keyboard={{ enabled: true }}
      a11y={{ prevSlideMessage: 'Foto sebelumnya', nextSlideMessage: 'Foto berikutnya' }}
      spaceBetween={18}
      slidesPerView={1.08}
      breakpoints={{ 720: { slidesPerView: 1.6 }, 1080: { slidesPerView: 2.15 } }}
    >
      {photos.map((p) => (
        <SwiperSlide key={p.src}>
          <figure className="ag-carousel-slide">
            <img src={p.src} alt={p.alt} loading="eager" />
            <figcaption>{p.caption} <em>Foto ilustrasi</em></figcaption>
          </figure>
        </SwiperSlide>
      ))}
    </Swiper>
  </div>
);
export default PhotoCarousel;
