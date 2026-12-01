import { useEffect, useRef, useState } from 'react';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import { ReportArtworkModal } from '../components/ReportArtworkModal';
import {
  fetchIsFavorited,
  fetchMyRating,
  rateArtwork,
  setArtworkFavorited
} from '../services/artworks';

interface ArtworkDetailScreenProps {
  artwork: ArtworkCardItem;
  currentUserId?: string;
  isDarkTheme: boolean;
  onBack: () => void;
  onOpenOwnerProfile: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const PLACEHOLDER_DESCRIPTION =
  'Descrição de até 500 caracteres sobre esta arte.';

export function ArtworkDetailScreen({
  artwork,
  currentUserId,
  isDarkTheme,
  onBack,
  onOpenOwnerProfile
}: ArtworkDetailScreenProps) {
  const safeArtwork: ArtworkCardItem =
    typeof artwork === 'string'
      ? { id: artwork, colorHex: '#264653', title: 'Título' }
      : {
          id: artwork?.id ?? 'artwork-default',
          colorHex: artwork?.colorHex ?? '#264653',
          title: artwork?.title ?? 'Título',
          rating: artwork?.rating,
          isBlurred: artwork?.isBlurred,
          details: artwork?.details
        };

  const details = safeArtwork.details;
  const images = details?.images ?? [];
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [failedImages, setFailedImages] = useState<readonly string[]>([]);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const currentImage = images[imageIndex];
  const isHidden = Boolean(safeArtwork.isBlurred) && !isRevealed;

  const [zoomScale, setZoomScale] = useState<number>(1);
  const [rating, setRating] = useState<number>(0);
  const [isSavingRating, setIsSavingRating] = useState<boolean>(false);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [isFavorited, setIsFavorited] = useState<boolean>(false);
  const [isSavingFavorite, setIsSavingFavorite] = useState<boolean>(false);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [selectedReportReason, setSelectedReportReason] = useState<
    string | null
  >(null);

  const zoomAreaRef = useRef<HTMLDivElement | null>(null);

  // Listener nativo: o onWheel do React é passivo e ignora preventDefault,
  // então Ctrl + roda também daria zoom na página inteira.
  useEffect(() => {
    const zoomArea = zoomAreaRef.current;
    if (!zoomArea) return;

    const handleWheelZoom = (event: WheelEvent): void => {
      if ((!event.ctrlKey && !event.altKey) || event.deltaY === 0) {
        return;
      }

      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.2 : -0.2;
      setZoomScale((prev) =>
        Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2)))
        )
      );
    };

    zoomArea.addEventListener('wheel', handleWheelZoom, { passive: false });
    return () => zoomArea.removeEventListener('wheel', handleWheelZoom);
  }, []);

  const handleStepZoom = (delta: number): void => {
    setZoomScale((prev) =>
      Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))))
    );
  };

  // As obras de exemplo não existem no banco.
  const ratedArtId = details ? safeArtwork.id : null;

  useEffect(() => {
    if (!ratedArtId || !currentUserId) return;
    let isCurrent = true;

    fetchMyRating(ratedArtId, currentUserId)
      .then((saved) => {
        // Se a pessoa já clicou, vale o clique.
        if (isCurrent) setRating((prev) => prev || saved);
      })
      .catch((err) => console.error(err));
    fetchIsFavorited(ratedArtId, currentUserId)
      .then((saved) => {
        if (isCurrent) setIsFavorited((prev) => prev || saved);
      })
      .catch((err) => console.error(err));

    return () => {
      isCurrent = false;
    };
  }, [ratedArtId, currentUserId]);

  const handleRate = async (value: number): Promise<void> => {
    if (!ratedArtId) {
      setRating(value);
      return;
    }
    if (!currentUserId) {
      setRatingError('Entre com uma conta para avaliar.');
      return;
    }
    if (isSavingRating) return;

    const previous = rating;
    setRating(value);
    setRatingError(null);
    setIsSavingRating(true);
    try {
      await rateArtwork(ratedArtId, currentUserId, value);
    } catch {
      setRating(previous);
      setRatingError('Não foi possível salvar a nota. Tente de novo.');
    } finally {
      setIsSavingRating(false);
    }
  };

  const handleToggleFavorite = async (): Promise<void> => {
    if (!ratedArtId) {
      setIsFavorited((prev) => !prev);
      return;
    }
    if (!currentUserId) {
      setFavoriteError('Entre com uma conta para favoritar.');
      return;
    }
    if (isSavingFavorite) return;

    const next = !isFavorited;
    setIsFavorited(next);
    setFavoriteError(null);
    setIsSavingFavorite(true);
    try {
      await setArtworkFavorited(ratedArtId, currentUserId, next);
    } catch (error) {
      setIsFavorited(!next);
      setFavoriteError(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o favorito.'
      );
    } finally {
      setIsSavingFavorite(false);
    }
  };

  const handleStepImage = (delta: number): void => {
    setImageIndex((prev) => (prev + delta + images.length) % images.length);
    setZoomScale(1);
  };

  const handleSelectReportReason = (reason: string): void => {
    setSelectedReportReason(reason);
    setIsReportModalOpen(false);
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className="absolute top-11 left-5 z-30 w-9 h-9 rounded-full bg-[#1A1A1A]/75 hover:bg-[#1A1A1A] border border-[#E9E8FF]/30 text-[#E9E8FF] flex items-center justify-center transition-colors cursor-pointer shadow-md"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div
          ref={zoomAreaRef}
          onDoubleClick={() => setZoomScale((prev) => (prev > 1 ? 1 : 2))}
          className="relative w-full h-full min-h-full overflow-hidden select-none shrink-0"
        >
          <div
            style={{
              backgroundColor: safeArtwork.colorHex,
              transform: `scale(${zoomScale})`
            }}
            className="w-full h-full transition-transform duration-150 origin-center flex items-center justify-center"
          >
            {!currentImage ? (
              <div
                className="w-28 h-28 rounded-full border border-white/20 pointer-events-none"
                aria-hidden="true"
              />
            ) : failedImages.includes(currentImage) ? (
              <p className="px-6 text-center text-xs text-[#E9E8FF]">
                Não foi possível carregar a imagem.
              </p>
            ) : (
              <img
                key={currentImage}
                src={currentImage}
                alt={safeArtwork.title ?? ''}
                draggable={false}
                onError={() =>
                  setFailedImages((prev) => [...prev, currentImage])
                }
                className={`absolute inset-0 w-full h-full object-contain ${
                  isHidden ? 'blur-2xl' : ''
                }`}
              />
            )}
          </div>

          {currentImage && isHidden && (
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-48 px-4 py-2.5 rounded-2xl bg-[#1A1A1A]/80 border border-[#E9E8FF]/30 text-xs text-[#E9E8FF] cursor-pointer"
            >
              Conteúdo sensível. Toque para ver.
            </button>
          )}

          {images.length > 1 && (
            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-[#1A1A1A]/75 border border-[#E9E8FF]/20 rounded-full px-2.5 py-1 text-[11px] text-[#E9E8FF]">
              <button
                type="button"
                onClick={() => handleStepImage(-1)}
                onDoubleClick={(event) => event.stopPropagation()}
                aria-label="Imagem anterior"
                className="px-1.5 hover:text-[#467DD1] cursor-pointer font-bold"
              >
                ‹
              </button>
              <span className="min-w-[30px] text-center">
                {imageIndex + 1}/{images.length}
              </span>
              <button
                type="button"
                onClick={() => handleStepImage(1)}
                onDoubleClick={(event) => event.stopPropagation()}
                aria-label="Próxima imagem"
                className="px-1.5 hover:text-[#467DD1] cursor-pointer font-bold"
              >
                ›
              </button>
            </div>
          )}

          <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 bg-[#1A1A1A]/75 border border-[#E9E8FF]/20 rounded-full px-2.5 py-1 text-[11px] text-[#E9E8FF]">
            <button
              type="button"
              onClick={() => handleStepZoom(-0.25)}
              aria-label="Diminuir zoom"
              className="px-1.5 hover:text-[#467DD1] cursor-pointer font-bold"
            >
              -
            </button>
            <span className="min-w-[36px] text-center">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleStepZoom(0.25)}
              aria-label="Aumentar zoom"
              className="px-1.5 hover:text-[#467DD1] cursor-pointer font-bold"
            >
              +
            </button>
          </div>
        </div>

        <div
          className={`w-full px-6 pt-5 pb-10 border-t flex flex-col gap-5 ${
            isDarkTheme
              ? 'bg-[#1A1A1A] border-[#E9E8FF]/15 text-[#E9E8FF]'
              : 'bg-[#F4F5FA] border-[#1A1A1A]/15 text-[#1A1A1A]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#4273B8] leading-tight">
                {safeArtwork.title ?? 'Título'}
              </h1>
              <p className="text-sm font-medium text-[#4273B8]/90 mt-0.5">
                {details ? details.subtitle : 'Subtítulo'}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenOwnerProfile}
              className="text-xs font-medium text-[#4273B8] hover:text-[#467DD1] underline-offset-2 hover:underline pt-1 shrink-0 cursor-pointer"
            >
              {details ? details.artistName : 'Nome owner'}
            </button>
          </div>

          <div className="space-y-1">
            <p
              className={`w-full p-3 rounded-xl border text-xs leading-relaxed text-[#4273B8] break-words whitespace-pre-line ${
                isDarkTheme
                  ? 'bg-[#242426] border-[#E9E8FF]/15'
                  : 'bg-[#FFFFFF] border-[#1A1A1A]/15'
              }`}
            >
              {details
                ? details.description || 'Sem descrição.'
                : PLACEHOLDER_DESCRIPTION}
            </p>
          </div>

          <div className="flex items-center justify-center gap-4 pt-1">
            <div
              role="radiogroup"
              aria-label="Avaliação de 1 a 5 estrelas"
              className="flex items-center gap-1.5"
            >
              {[1, 2, 3, 4, 5].map((starValue) => {
                const isFilled = starValue <= rating;

                return (
                  <button
                    key={starValue}
                    type="button"
                    onClick={() => void handleRate(starValue)}
                    aria-label={`${starValue} estrela${starValue > 1 ? 's' : ''}`}
                    aria-pressed={isFilled}
                    className="p-0.5 transition-transform active:scale-90 cursor-pointer"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill={isFilled ? '#FACC15' : 'none'}
                      stroke="#FACC15"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-7 h-7"
                    >
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void handleToggleFavorite()}
              aria-label="Favoritar arte"
              aria-pressed={isFavorited}
              className="w-10 h-10 rounded-xl border border-[#467DD1] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill={isFavorited ? '#467DD1' : 'none'}
                stroke="#467DD1"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>

          {favoriteError && (
            <p role="alert" className="text-xs text-[#EF4444] text-center">
              {favoriteError}
            </p>
          )}

          {ratingError && (
            <p role="alert" className="text-xs text-[#EF4444] text-center">
              {ratingError}
            </p>
          )}

          <div className="flex flex-col items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="px-7 py-2 rounded-full bg-[#B91C1C] hover:bg-[#991B1B] active:scale-[0.98] text-[#E9E8FF] text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              denunciar
            </button>

            {selectedReportReason && (
              <p className="text-xs font-medium text-[#EF4444] text-center">
                {selectedReportReason}
              </p>
            )}
          </div>
        </div>
      </div>

      <ReportArtworkModal
        isOpen={isReportModalOpen}
        isDarkTheme={isDarkTheme}
        onClose={() => setIsReportModalOpen(false)}
        onSelectReason={handleSelectReportReason}
      />
    </div>
  );
}