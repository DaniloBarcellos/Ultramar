import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArtworkCard, type ArtworkCardItem } from '../components/ArtworkCard';
import {
  CarouselRowSkeleton,
  FeaturedCardSkeleton,
} from '../components/ArtworkSkeletons';
import { LazyCarouselRow } from '../components/LazyCarouselRow';
import { ARTWORK_CATEGORIES } from '../data/new-artwork-options';
import { fetchArtists, type DbUserAccount } from '../services/api';
import {
  fetchAllArtworks,
  fetchCategoryArtworks,
  fetchDiscoverSections,
  type ApiArtwork,
  type DiscoverSection,
} from '../services/artworks';

interface DiscoverScreenProps {
  scrollContainerRef: RefObject<HTMLElement | null>;
  blurContent?: boolean;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
  onSelectArtist: (artist: DbUserAccount) => void;
}

const SKELETON_ROWS = 4;
const NO_FILTER = 'limpar';
const FILTER_OPTIONS: readonly string[] = [NO_FILTER, ...ARTWORK_CATEGORIES];

// Busca sem diferenciar maiúsculas nem acentos.
const toSearchText = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function DiscoverScreen({
  scrollContainerRef,
  blurContent = true,
  onSelectArtwork,
  onSelectArtist,
}: DiscoverScreenProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [artists, setArtists] = useState<DbUserAccount[]>([]);
  const [sections, setSections] = useState<DiscoverSection[]>([]);
  const [featuredWork, setFeaturedWork] = useState<ApiArtwork | null>(null);
  const [isLoadingSections, setIsLoadingSections] = useState<boolean>(true);
  const [hasSectionsError, setHasSectionsError] = useState<boolean>(false);
  const [sectionsAttempt, setSectionsAttempt] = useState<number>(0);
  const [selectedFilter, setSelectedFilter] = useState<string>(NO_FILTER);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState<boolean>(false);
  // null no lugar das obras: a consulta falhou.
  const [categoryResult, setCategoryResult] = useState<{
    category: string;
    works: ApiArtwork[] | null;
  } | null>(null);
  const [searchableWorks, setSearchableWorks] = useState<ApiArtwork[] | null>(
    null
  );
  const hasRequestedWorksRef = useRef<boolean>(false);

  useEffect(() => {
    fetchArtists()
      .then((data) =>
        setArtists(
          data.filter((u) => u.account_type === 2 || u.account_type === 3)
        )
      )
      .catch((err) => console.error('Erro ao carregar artistas:', err));
  }, []);

  useEffect(() => {
    fetchDiscoverSections()
      .then((loaded) => {
        setSections(loaded);
        const works = loaded.flatMap((section) => section.artworks);
        setFeaturedWork(works[Math.floor(Math.random() * works.length)] ?? null);
      })
      .catch((err) => {
        console.error('Erro ao carregar seções:', err);
        setHasSectionsError(true);
      })
      .finally(() => setIsLoadingSections(false));
  }, [sectionsAttempt]);

  const handleRetrySections = (): void => {
    setHasSectionsError(false);
    setIsLoadingSections(true);
    setSectionsAttempt((prev) => prev + 1);
  };

  useEffect(() => {
    if (selectedFilter === NO_FILTER) return;
    let isCurrent = true;

    fetchCategoryArtworks(selectedFilter)
      .catch((err) => {
        console.error('Erro ao filtrar por categoria:', err);
        return null;
      })
      .then((works) => {
        if (isCurrent) setCategoryResult({ category: selectedFilter, works });
      });

    return () => {
      isCurrent = false;
    };
  }, [selectedFilter]);

  // As obras da busca só são baixadas quando alguém usa a busca.
  const loadSearchableWorks = (): void => {
    if (hasRequestedWorksRef.current) return;
    hasRequestedWorksRef.current = true;
    fetchAllArtworks()
      .then(setSearchableWorks)
      .catch((err) => {
        console.error('Erro ao carregar obras para a busca:', err);
        // Continua achando artistas; a próxima tecla tenta de novo.
        setSearchableWorks([]);
        hasRequestedWorksRef.current = false;
      });
  };

  const normalizedQuery = toSearchText(searchQuery.trim());
  const hasQuery = normalizedQuery.length > 0;
  const matchesQuery = (text: string | null): boolean =>
    toSearchText(text ?? '').includes(normalizedQuery);

  const filteredArtists = hasQuery
    ? artists.filter((artist) => matchesQuery(artist.name))
    : [];
  const filteredWorks = hasQuery
    ? (searchableWorks ?? []).filter(
        (work) => matchesQuery(work.title) || matchesQuery(work.tag)
      )
    : [];

  const isFiltering = selectedFilter !== NO_FILTER;
  const isLoadingCategory =
    isFiltering && categoryResult?.category !== selectedFilter;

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

  const handleSelectWork = (item: ArtworkCardItem): void =>
    onSelectArtwork({ ...item, id: item.id.split('__')[0] });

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
            onFocus={loadSearchableWorks}
            onChange={(event) => {
              loadSearchableWorks();
              setSearchQuery(event.target.value);
            }}
            placeholder="Buscar artista, obra ou tag..."
            aria-label="Buscar artista, obra ou tag"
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

        {hasQuery && (
          <div className="rounded-2xl bg-[#242426] border border-[#E9E8FF]/20 shadow-xl overflow-hidden">
            {filteredArtists.length + filteredWorks.length === 0 ? (
              <p className="px-4 py-3 text-xs text-[#E9E8FF]/60">
                {searchableWorks
                  ? `Nenhum resultado para "${searchQuery}".`
                  : 'Buscando...'}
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
                {filteredWorks.map((work) => (
                  <button
                    key={work.art_id}
                    type="button"
                    onClick={() =>
                      handleSelectWork(mapDbArtworkToCard(work, 'search'))
                    }
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#467DD1]/15 transition-colors text-left cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#2A2D34] overflow-hidden shrink-0">
                      <img
                        src={work.images[0]}
                        alt=""
                        loading="lazy"
                        className={`w-full h-full object-cover ${
                          work.is_sensitive && blurContent ? 'blur-sm' : ''
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#E9E8FF] truncate">
                        {work.title}
                      </p>
                      <p className="text-[11px] text-[#E9E8FF]/60 truncate">
                        {[work.tag, artistNames.get(work.artist_id)]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Some com o filtro ligado: o destaque pode ser de outra categoria. */}
      {isFiltering ? null : isLoadingSections ? (
        <FeaturedCardSkeleton />
      ) : (
        featuredWork && (
          <ArtworkCard
            item={mapDbArtworkToCard(featuredWork, 'featured')}
            variant="featured"
            onSelect={handleSelectWork}
          />
        )
      )}

      <div className="relative flex items-center justify-between pt-1">
        <h1 className="text-base font-bold text-[#4273B8]">
          {isFiltering ? selectedFilter : 'Categorias'}
        </h1>

        <button
          type="button"
          onClick={() => setIsFilterMenuOpen((prev) => !prev)}
          aria-label="Filtrar por categoria"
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
        {(isFiltering ? isLoadingCategory : isLoadingSections) ? (
          Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <CarouselRowSkeleton key={index} />
          ))
        ) : isFiltering ? (
          categoryResult?.works?.length ? (
            <div className="flex flex-wrap gap-2.5">
              {categoryResult.works.map((work) => (
                <ArtworkCard
                  key={work.art_id}
                  item={mapDbArtworkToCard(work, 'filter')}
                  onSelect={handleSelectWork}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#4273B8]/65">
              {categoryResult?.works
                ? 'Nenhuma obra nesta categoria ainda.'
                : 'Não foi possível carregar as obras.'}
            </p>
          )
        ) : hasSectionsError ? (
          <div className="flex flex-col items-start gap-2">
            <p role="alert" className="text-xs text-[#4273B8]">
              Não foi possível carregar as obras.
            </p>
            <button
              type="button"
              onClick={handleRetrySections}
              className="px-4 py-2 rounded-full bg-[#4273B8] hover:bg-[#36619E] text-[#E9E8FF] text-xs font-medium transition-colors cursor-pointer"
            >
              Tentar de novo
            </button>
          </div>
        ) : sections.length === 0 ? (
          <p className="text-xs text-[#4273B8]/65">
            Nenhuma obra para mostrar agora.
          </p>
        ) : (
          sections.map((section) => (
            <LazyCarouselRow
              key={section.id}
              title={section.title}
              items={section.artworks.map((work) =>
                mapDbArtworkToCard(work, section.id)
              )}
              onSelectCard={handleSelectWork}
            />
          ))
        )}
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