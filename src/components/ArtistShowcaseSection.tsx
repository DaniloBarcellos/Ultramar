import { useState } from 'react';
import type { ArtworkCardItem } from './ArtworkCard';
import { ArtistWorkCard } from './ArtistWorkCard';

interface ArtistShowcaseSectionProps {
  title: string;
  items: readonly ArtworkCardItem[];
  isDarkTheme: boolean;
  isOwnerView: boolean;
  hasFilter?: boolean;
  layout?: 'carousel' | 'grid';
  medalColors?: readonly string[];
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
}

export function ArtistShowcaseSection({
  title,
  items,
  isDarkTheme,
  isOwnerView,
  hasFilter = false,
  layout = 'carousel',
  medalColors,
  onSelectArtwork,
}: ArtistShowcaseSectionProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  return (
    <section className="space-y-2">
      <div className="relative flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#4273B8]">{title}</h2>

        {hasFilter && (
          <>
            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-label={`Filtrar ${title}`}
              aria-expanded={isFilterOpen}
              className="p-1.5 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#467DD1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
              >
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
            </button>

            {isFilterOpen && (
              <div
                className={`absolute right-0 top-8 z-30 w-44 rounded-2xl border p-3 shadow-xl text-xs ${
                  isDarkTheme
                    ? 'bg-[#242426] border-[#E9E8FF]/20 text-[#E9E8FF]/70'
                    : 'bg-[#FFFFFF] border-[#1A1A1A]/20 text-[#1A1A1A]/70'
                }`}
              >
                Nenhuma classificação disponível ainda.
              </div>
            )}
          </>
        )}
      </div>

      {layout === 'carousel' ? (
        <div className="-mr-5 pr-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {items.map((item) => (
            <ArtistWorkCard
              key={item.id}
              item={item}
              isHorizontalCarousel={true}
              isOwnerView={isOwnerView}
              onSelect={onSelectArtwork}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {items.map((item, index) => (
            <ArtistWorkCard
              key={item.id}
              item={item}
              medalColorHex={medalColors?.[index]}
              isHorizontalCarousel={false}
              isOwnerView={isOwnerView}
              onSelect={onSelectArtwork}
            />
          ))}
        </div>
      )}
    </section>
  );
}