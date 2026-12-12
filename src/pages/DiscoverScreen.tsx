import { useEffect, useMemo, useState, type RefObject } from 'react';
import { ArtworkCard, type ArtworkCardItem } from '../components/ArtworkCard';
import {
  CarouselRowSkeleton,
  FeaturedCardSkeleton,
} from '../components/ArtworkSkeletons';
import { LazyCarouselRow } from '../components/LazyCarouselRow';
import {
  DISCOVER_SECTIONS,
  FEATURED_DISCOVER_CARD,
  FILTER_OPTIONS,
} from '../data/discover-sections';
import { fetchArtists, type DbUserAccount } from '../services/api';
import { fetchAllArtworks, type ApiArtwork } from '../services/artworks';

interface DiscoverScreenProps {
  scrollContainerRef: RefObject<HTMLElement | null>;
  blurContent?: boolean;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
  onSelectArtist: (artist: DbUserAccount) => void;
}

const CARDS_PER_SECTION = 6;
const SKELETON_ROWS = 4;

function shuffleArtworks(items: ApiArtwork[]): ApiArtwork[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function DiscoverScreen({
  scrollContainerRef,
  blurContent = true,
  onSelectArtwork,
  onSelectArtist,
}: DiscoverScreenProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [artists, setArtists] = useState<DbUserAccount[]>([]);
  const [dbArtworks, setDbArtworks] = useState<ApiArtwork[]>([]);
  const [randomSeed, setRandomSeed] = useState<number>(0);
  const [selectedFilter, setSelectedFilter] = useState<string>('limpar');
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState<boolean>(false);
  const [isLoadingArtworks, setIsLoadingArtworks] = useState<boolean>(true);
  // Sorteio feito uma vez ao carregar: antes era refeito a cada tecla na busca,
  // trocando as capas e baixando imagens de novo.
  const [sectionWorks, setSectionWorks] = useState<Record<string, ApiArtwork[]>>({});

  useEffect(() => {
    fetchArtists()
      .then((data) =>
        setArtists(
          data.filter((u) => u.account_type === 2 || u.account_type === 3)
        )
      )
      .catch((err) => console.error('Erro ao carregar artistas:', err));

    fetchAllArtworks()
      .then((works) => {
        setDbArtworks(works);
        setSectionWorks(
          Object.fromEntries(
            DISCOVER_SECTIONS.map((section) => [
              section.id,
              shuffleArtworks(works).slice(0, CARDS_PER_SECTION),
            ])
          )
        );
        setRandomSeed((prev) => prev + 1);
      })
      .catch((err) => console.error('Erro ao carregar artes:', err))
      .finally(() => setIsLoadingArtworks(false));
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredArtists =
    normalizedQuery.length > 0
      ? artists.filter((artist) =>
          artist.name.toLowerCase().includes(normalizedQuery)
        )
      : [];

  const visibleSections =
    selectedFilter === 'limpar'
      ? DISCOVER_SECTIONS
      : DISCOVER_SECTIONS.filter((section) => section.title === selectedFilter);

  const artistNames = useMemo(
    () => new Map(artists.map((artist) => [artist.user_id, artist.name])),
    [artists]
  );

  const mapDbArtworkToCard = (
    work: ApiArtwork,
    suffix: string
  ): ArtworkCardItem => ({
    id: `${work.art_id}__${suffix}`,
    title: work.title,
    colorHex: '#2A2D34',
    rating: work.rating_avg,
    imageUrl: work.images[0],
    isBlurred: work.is_sensitive && blurContent,
    details: {
      images: work.images,
      subtitle: [work.tag, ...work.categories].filter(Boolean).join(' · '),
      description: work.description,
      artistId: work.artist_id,
      artistName: artistNames.get(work.artist_id) ?? '',
    },
  });

  // Card em destaque usa uma arte real aleatória se existir no banco
  const featuredCard: ArtworkCardItem =
    dbArtworks.length > 0
      ? mapDbArtworkToCard(
          dbArtworks[randomSeed % dbArtworks.length],
          'featured'
        )
      : FEATURED_DISCOVER_CARD;

  const handleSelectFilter = (option: string): void => {
    setSelectedFilter(option);
    setIsFilterMenuOpen(false);
  };

  const handleScrollToTop = (): void => {
    scrollContainerRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <div className="w-full flex flex-col gap-4 pb-4">
      <div className="relative flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar artista..."
            aria-label="Buscar artista"
            className="flex-1 h-10 px-4 rounded-full bg-[#242426] border border-[#E9E8FF]/15 text-sm text-[#E9E8FF] placeholder-[#E9E8FF]/40 focus:outline-none focus:border-[#467DD1]"
          />

          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="w-10 h-10 rounded-full border border-[#E9E8FF]/20 hover:border-[#467DD1] flex items-center justify-center text-xs text-[#E9E8FF]/70 cursor-pointer shrink-0"
            >
              ✕
            </button>
          )}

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

        {normalizedQuery.length > 0 && (
          <div className="rounded-2xl bg-[#242426] border border-[#E9E8FF]/20 shadow-xl overflow-hidden">
            {filteredArtists.length === 0 ? (
              <p className="px-4 py-3 text-xs text-[#E9E8FF]/60">
                Nenhum artista encontrado para "{searchQuery}".
              </p>
            ) : (
              <div className="divide-y divide-[#E9E8FF]/10">
                {filteredArtists.map((artist) => (
                  <button
                    key={artist.user_id}
                    type="button"
                    onClick={() => onSelectArtist(artist)}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[#467DD1]/15 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#A7E8BD] text-[#1A1A1A] font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                        {artist.avatar_url ? (
                          <img
                            src={artist.avatar_url}
                            alt={artist.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          artist.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#E9E8FF] truncate">
                          {artist.name}
                        </p>
                        <p className="text-[11px] text-[#E9E8FF]/60 truncate">
                          {artist.account_type === 3
                            ? 'Acervo / Domínio Público'
                            : `${(artist.stats_summary?.followers ?? 0).toLocaleString('pt-BR')} seguidores`}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs text-[#467DD1] font-medium shrink-0 ml-2">
                      Ver perfil →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isLoadingArtworks ? (
        <FeaturedCardSkeleton />
      ) : (
        <ArtworkCard
          item={featuredCard}
          variant="featured"
          onSelect={(item) =>
            onSelectArtwork({ ...item, id: item.id.split('__')[0] })
          }
        />
      )}

      <div className="relative flex items-center justify-between pt-1">
        <h1 className="text-base font-bold text-[#4273B8]">
          {selectedFilter === 'limpar' ? 'Categorias' : selectedFilter}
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
        {isLoadingArtworks
          ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <CarouselRowSkeleton key={index} />
            ))
          : visibleSections.map((section) => {
            const sectionCards: readonly ArtworkCardItem[] =
              dbArtworks.length > 0
                ? (sectionWorks[section.id] ?? []).map((work, idx) =>
                    mapDbArtworkToCard(work, `${section.id}-${idx}`)
                  )
                : section.cards;

            return (
              <LazyCarouselRow
                key={section.id}
                title={section.title}
                items={sectionCards}
                onSelectCard={(item) =>
                  onSelectArtwork({ ...item, id: item.id.split('__')[0] })
                }
              />
            );
            })}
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