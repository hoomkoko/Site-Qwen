'use client';

import Image from 'next/image';

interface HeroMediaSliderProps {
  images: string[];
  currentSlide: number;
  visibleIndexes: number[];
}

export function HeroMediaSlider({ images, currentSlide, visibleIndexes }: HeroMediaSliderProps) {
  return (
    <div
      className="home-hero-media absolute inset-0 -z-3 bg-gradient-to-br from-[#0c2d48] via-[#1a3a5c] to-[#0f3460]"
      aria-hidden="true"
    >
      {images.map((image, index) => {
        if (!visibleIndexes.includes(index)) return null;
        return (
          <div
            key={`${image}-${index}`}
            className={`home-hero-media__slide absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-in-out ${
              index === currentSlide ? 'scale-100 opacity-100' : 'scale-[1.025] opacity-0'
            }`}
          >
            <Image
              src={image}
              alt={`SeaLand featured experience ${index + 1}`}
              fill
              priority={index === 0}
              sizes="100vw"
              quality={90}
              className="home-hero-media__image object-cover object-center"
            />
          </div>
        );
      })}
    </div>
  );
}
