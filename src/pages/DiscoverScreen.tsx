import { useState, type RefObject } from 'react';
import { ArtworkCard, type ArtworkCardItem } from '../components/ArtworkCard';
import { ArtworkCarouselRow } from '../components/ArtworkCarouselRow';
import {
  DISCOVER_SECTIONS,
  FEATURED_DISCOVER_CARD,
  FILTER_OPTIONS
} from '../data/discover-sections';

interface DiscoverScreenProps {
  scrollContainerRef: RefObject<HTMLElement | null>;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
}

export function DiscoverScreen({
  scrollContainerRef,
  onSelectArtwork
}: DiscoverScreenProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('limpar');
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState<boolean>(false);

  const visibleSections =
    selectedFilter === 'limpar'
      ? DISCOVER_SECTIONS
      : DISCOVER_SECTIONS.filter((section) => section.title === selectedFilter);

  const handleSelectFilter = (option: string): void => {
    setSelectedFilter(option);
    setIsFilterMenuOpen(false);
  };

  const handleScrollToTop = (): void => {
    scrollContainerRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  return (
    <div className="w-full flex flex-col gap-4 pb-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Buscar usuário..."
          aria-label="Buscar usuário"
          className="flex-1 h-10 px-4 rounded-full bg-[#242426] border border-[#E9E8FF]/15 text-sm text-[#E9E8FF] placeholder-[#E9E8FF]/40 focus:outline-none focus:border-[#467DD1]"
        />

        <button
          type="button"
          aria-label="Pesquisar"
          className="w-11 h-10 rounded-full border border-[#E9E8FF]/20 hover:border-[#467DD1] flex items-center justify-center text-[#467DD1] transition-colors cursor-pointer shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="20" y1="20" x2="16.2" y2="16.2" />
          </svg>
        </button>
      </div>

      <ArtworkCard
        item={FEATURED_DISCOVER_CARD}
        variant="featured"
        onSelect={onSelectArtwork}
      />

      <div className="relative flex items-center justify-between pt-1">
        <h1 className="text-base font-bold text-[#4273B8]">
          {selectedFilter === 'limpar' ? 'Título' : selectedFilter}
        </h1>

        <button
          type="button"
          onClick={() => setIsFilterMenuOpen((prev) => !prev)}
          aria-label="Filtrar seções"
          aria-expanded={isFilterMenuOpen}
          className="px-3.5 py-1.5 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#467DD1] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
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
          <span>F</span>
        </button>

        {isFilterMenuOpen && (
          <div
            role="listbox"
            className="absolute right-0 top-10 z-30 w-48 max-h-60 overflow-y-auto custom-scrollbar rounded-2xl bg-[#242426] border border-[#E9E8FF]/20 shadow-xl py-1.5"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = selectedFilter === option;

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleSelectFilter(option)}
                  className={`w-full text-left px-4 py-2 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#4273B8] text-[#E9E8FF] font-semibold'
                      : 'text-[#E9E8FF]/85 hover:bg-[#E9E8FF]/10'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5">
        {visibleSections.map((section) => (
          <ArtworkCarouselRow
            key={section.id}
            title={section.title}
            items={section.cards}
            onSelectCard={onSelectArtwork}
          />
        ))}
      </div>

      <div className="pt-4 flex justify-center">
        <button
          type="button"
          onClick={handleScrollToTop}
          className="px-5 py-2.5 rounded-full border border-[#4273B8] text-[#4273B8] hover:bg-[#4273B8] hover:text-[#E9E8FF] text-xs font-medium transition-colors cursor-pointer"
        >
          Volte para o topo
        </button>
      </div>
    </div>
  );
}