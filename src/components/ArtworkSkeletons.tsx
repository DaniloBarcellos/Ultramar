import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import type { ReactNode } from 'react';

// Mesmas cores dos cartões, para o esqueleto não "piscar" ao trocar pela imagem.
export function AppSkeletonTheme({ children }: { children: ReactNode }) {
  return (
    <SkeletonTheme baseColor="#2A2D34" highlightColor="#3B4050" duration={1.3}>
      {children}
    </SkeletonTheme>
  );
}

export function FeaturedCardSkeleton() {
  return (
    <Skeleton
      height={144}
      borderRadius={16}
      containerClassName="block leading-none"
      aria-label="Carregando destaque"
    />
  );
}

const ROW_CARDS = 5;

// Mesmo formato da linha real: título da seção e capas 96x126.
export function CarouselRowSkeleton() {
  return (
    <div
      className="w-full space-y-2.5"
      aria-busy="true"
      aria-label="Carregando seção"
    >
      <Skeleton width={128} height={14} borderRadius={6} />
      <div className="-mr-5 pr-5 flex items-center gap-2.5 overflow-hidden pb-1">
        {Array.from({ length: ROW_CARDS }, (_, index) => (
          <div key={index} className="shrink-0 flex flex-col gap-1.5">
            <Skeleton
              width={96}
              height={126}
              borderRadius={12}
              containerClassName="block leading-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
