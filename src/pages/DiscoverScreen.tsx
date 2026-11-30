import { useEffect, useMemo, useState, type FormEvent, type RefObject } from 'react';
import { ArtworkCard, type ArtworkCardItem } from '../components/ArtworkCard';
import { ArtworkCarouselRow } from '../components/ArtworkCarouselRow';
import { buildDiscoverSections } from '../data/discover-sections';
import {
  fetchPublishedArtworks,
  searchArtists,
  type ArtistSummary,
  type DiscoverArtwork
} from '../services/artworks';

interface DiscoverScreenProps {
  scrollContainerRef: RefObject<HTMLElement | null>;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
  onSelectArtist: (artistId: string) => void;
}

export function DiscoverScreen({
  scrollContainerRef,
  onSelectArtwork,
  onSelectArtist
}: DiscoverScreenProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('limpar');
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState<boolean>(false);

  // null = ainda carregando / busca não feita.
  const [artworks, setArtworks] = useState<DiscoverArtwork[] | null>(null);
  const [artists, setArtists] = useState<ArtistSummary[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isStale = false;
    fetchPublishedArtworks()
      .then((items) => {
        if (!isStale) setArtworks(items);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!isStale) setErrorMessage('Não foi possível carregar as artes.');
      });
    return () => {
      isStale = true;
    };
  }, []);

  const sections = useMemo(
    () => buildDiscoverSections(artworks ?? []),
    [artworks]
  );
  const filterOptions = ['limpar', ...sections.map((section) => section.title)];
  const visibleSections =
    selectedFilter === 'limpar'
      ? sections
      : sections.filter((section) => section.title === selectedFilter);
  const featured = sections[0]?.cards[0];

  const handleSearch = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    if (!searchQuery.trim()) {
      setArtists(null);
      return;
    }
    try {
      setArtists(await searchArtists(searchQuery));
      setErrorMessage(null);
    } catch (error) {
      console.error(error);
      setErrorMessage('Não foi possível buscar.');
    }
  };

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
      <form
        onSubmit={(event) => void handleSearch(event)}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Buscar artista..."
          aria-label="Buscar artista"
          className="flex-1 h-10 px-4 rounded-full bg-[#242426] border border-[#E9E8FF]/15 text-sm text-[#E9E8FF] placeholder-[#E9E8FF]/40 focus:outline-none focus:border-[#467DD1]"
        />

        <button
          type="submit"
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
      </form>

      {errorMessage && (
        <p role="alert" className="text-xs text-[#EF4444]">
          {errorMessage}
        </p>
      )}

      {artists && (
        <div className="flex flex-col gap-1">
          {artists.length === 0 && (
            <p className="text-xs text-[#4273B8]">Nenhum artista encontrado.</p>
          )}
          {artists.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => onSelectArtist(artist.id)}
              className="text-left px-4 py-2 rounded-xl border border-[#467DD1]/40 text-sm text-[#4273B8] cursor-pointer"
            >
              {artist.name}
            </button>
          ))}
        </div>
      )}

      {!artworks && !errorMessage && (
        <p role="status" className="text-xs text-[#4273B8]">
          Carregando...
        </p>
      )}
      {artworks?.length === 0 && (
        <p className="text-xs text-[#4273B8]">Nenhuma arte publicada ainda.</p>
      )}

      {featured && (
        <ArtworkCard
          item={featured}
          variant="featured"
          onSelect={onSelectArtwork}
        />
      )}

      <div className="relative flex items-center justify-between pt-1">
        <h1 className="text-base font-bold text-[#4273B8]">
          {selectedFilter === 'limpar' ? 'Descobrir' : selectedFilter}
        </h1>

        <button
          type="button"
          onClick={() => setIsFilterMenuOpen((prev) => !prev)}
          aria-label="Filtrar seções"
          aria-expanded={isFilterMenuOpen}
          className="p-2 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#467DD1] flex items-center justify-center transition-colors cursor-pointer"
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
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
        </button>

        {isFilterMenuOpen && (
          <div
            role="listbox"
            className="absolute right-0 top-10 z-30 w-48 max-h-60 overflow-y-auto custom-scrollbar rounded-2xl bg-[#242426] border border-[#E9E8FF]/20 shadow-xl py-1.5"
          >
            {filterOptions.map((option) => {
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
            key={section.title}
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