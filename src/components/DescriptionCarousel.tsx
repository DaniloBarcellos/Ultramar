import { useState } from 'react';
import type { OnboardingSlide } from '../data/onboarding-slides';

interface DescriptionCarouselProps {
  slides: readonly OnboardingSlide[];
}

export function DescriptionCarousel({ slides }: DescriptionCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const handlePrevious = (): void => {
    setCurrentIndex((prevIndex) =>
      prevIndex === 0 ? slides.length - 1 : prevIndex - 1
    );
  };

  const handleNext = (): void => {
    setCurrentIndex((prevIndex) =>
      prevIndex === slides.length - 1 ? 0 : prevIndex + 1
    );
  };

  const activeSlide = slides[currentIndex];

  return (
    <section
      aria-label="Descrição do aplicativo"
      className="w-full flex items-center justify-between gap-2 my-auto"
    >
      <button
        type="button"
        onClick={handlePrevious}
        aria-label="Texto anterior"
        className="p-2 text-[#E9E8FF]/40 hover:text-[#4273B8] transition-colors text-xl font-light select-none cursor-pointer"
      >
        &lt;
      </button>

      <div className="flex-1 min-h-[210px] flex flex-col items-center justify-center text-center px-3">
        <h2 className="text-lg font-semibold text-[#4273B8] mb-3">
          {activeSlide.highlight}
        </h2>
        <p className="text-base leading-relaxed text-[#E9E8FF]">
          {activeSlide.body}
        </p>

        <div className="flex items-center gap-1.5 mt-6">
          {slides.map((slide, index) => (
            <span
              key={slide.id}
              className={`h-1.5 rounded-full transition-all ${
                index === currentIndex
                  ? 'w-4 bg-[#4273B8]'
                  : 'w-1.5 bg-[#E9E8FF]/20'
              }`}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleNext}
        aria-label="Próximo texto"
        className="p-2 text-[#E9E8FF]/40 hover:text-[#4273B8] transition-colors text-xl font-light select-none cursor-pointer"
      >
        &gt;
      </button>
    </section>
  );
}