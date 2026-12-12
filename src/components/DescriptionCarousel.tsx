import { useRef, useState, type PointerEvent } from 'react';
import type { OnboardingSlide } from '../data/onboarding-slides';

// Distância mínima (px) para o arraste virar troca de slide.
const SWIPE_THRESHOLD = 40;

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

  const startRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const [dragX, setDragX] = useState<number>(0);

  const handlePointerDown = (event: PointerEvent<HTMLElement>): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startRef.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>): void => {
    const start = startRef.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    // Só acompanha o dedo quando o gesto é mais horizontal que vertical.
    if (Math.abs(dx) > Math.abs(event.clientY - start.y)) setDragX(dx);
  };

  const finishSwipe = (event: PointerEvent<HTMLElement>): void => {
    const start = startRef.current;
    if (!start || start.id !== event.pointerId) return;
    startRef.current = null;
    if (dragX <= -SWIPE_THRESHOLD) handleNext();
    else if (dragX >= SWIPE_THRESHOLD) handlePrevious();
    setDragX(0);
  };

  const cancelSwipe = (): void => {
    startRef.current = null;
    setDragX(0);
  };

  const activeSlide = slides[currentIndex];

  return (
    <section
      aria-label="Descrição do aplicativo"
      aria-roledescription="carrossel"
      className="w-full flex items-center justify-between gap-2 my-auto select-none touch-pan-y"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishSwipe}
      onPointerCancel={cancelSwipe}
      onPointerLeave={finishSwipe}
    >
      <button
        type="button"
        onClick={handlePrevious}
        aria-label="Texto anterior"
        className="p-2 text-[#E9E8FF]/40 hover:text-[#4273B8] transition-colors text-xl font-light select-none cursor-pointer"
      >
        &lt;
      </button>

      <div
        className={`flex-1 min-h-[210px] flex flex-col items-center justify-center text-center px-3 ${
          dragX === 0 ? 'transition-transform duration-200' : ''
        }`}
        style={{
          transform: `translateX(${dragX * 0.5}px)`,
          opacity: 1 - Math.min(Math.abs(dragX) / 300, 0.4),
        }}
      >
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