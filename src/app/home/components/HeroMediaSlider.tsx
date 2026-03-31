'use client';

import Image from 'next/image';

interface HeroMediaSliderProps {
  images: string[];
  currentSlide: number;
  visibleIndexes: number[];
}

export function HeroMediaSlider({ images, currentSlide, visibleIndexes }: HeroMediaSliderProps) {
  return (
    <div className="home-hero__media" aria-hidden="true">
      {images.map((image, index) => {
        if (!visibleIndexes.includes(index)) return null;
        return (
          <div key={`${image}-${index}`} className={`home-hero__slide${index === currentSlide ? ' is-active' : ''}`}>
            <Image
              src={image}
              alt={`SeaLand featured experience ${index + 1}`}
              fill
              priority={index === 0}
              sizes="100vw"
              quality={90}
              style={{ objectFit: 'cover', objectPosition: 'center' }}
            />
          </div>
        );
      })}
    </div>
  );
}
