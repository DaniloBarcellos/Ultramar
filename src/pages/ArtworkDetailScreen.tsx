import { useEffect, useRef, useState } from 'react';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import { ReportArtworkModal } from '../components/ReportArtworkModal';
import {
  fetchMyArtworkState,
  isDemoArtwork,
  rateArtwork,
  reportArtwork,
  setFavorite,
  type ReportReason
} from '../services/artworks';

interface ArtworkDetailScreenProps {
  artwork: ArtworkCardItem;
  // null = visitante, que só navega.
  userId: string | null;
  isDarkTheme: boolean;
  onBack: () => void;
  onOpenOwnerProfile: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

export function ArtworkDetailScreen({
  artwork,
  userId,
  isDarkTheme,
  onBack,
  onOpenOwnerProfile
}: ArtworkDetailScreenProps) {
  const images =
    artwork.fullImageUrls && artwork.fullImageUrls.length > 0
      ? artwork.fullImageUrls
      : artwork.imageUrl
        ? [artwork.imageUrl]
        : [];
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [rating, setRating] = useState<number>(0);
  const [isFavorited, setIsFavorited] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [isReported, setIsReported] = useState<boolean>(false);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let isStale = false;
    fetchMyArtworkState(userId, artwork.id)
      .then((state) => {
        if (isStale) return;
        setRating(state.stars);
        setIsFavorited(state.isFavorited);
        setIsReady(true);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!isStale) setErrorMessage('Não foi possível carregar sua avaliação.');
      });
    return () => {
      isStale = true;
    };
  }, [userId, artwork.id]);

  // Mostra a mudança só depois que o banco confirmou.
  const save = async (
    action: (currentUserId: string) => Promise<void>
  ): Promise<void> => {
    if (!userId || isSaving) return;
    setIsSaving(true);
    try {
      await action(userId);
      setErrorMessage(null);
    } catch (error) {
      console.error(error);
      setErrorMessage('Não foi possível salvar. Tente de novo.');
    } finally {
      setIsSaving(false);
    }
  };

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

  const handleRate = (stars: number): void => {
    void save(async (id) => {
      await rateArtwork(id, artwork.id, stars);
      setRating(stars);
    });
  };

  const handleToggleFavorite = (): void => {
    void save(async (id) => {
      await setFavorite(id, artwork.id, !isFavorited);
      setIsFavorited(!isFavorited);
    });
  };

  const handleSelectReportReason = (reason: ReportReason): void => {
    setIsReportModalOpen(false);
    void save(async (id) => {
      await reportArtwork(id, artwork.id, reason);
      setIsReported(true);
    });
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
              backgroundColor: artwork.colorHex,
              transform: `scale(${zoomScale})`
            }}
            className="w-full h-full transition-transform duration-150 origin-center flex items-center justify-center"
          >
            {images.length > 0 ? (
              <img
                src={images[imageIndex]}
                alt={artwork.title}
                draggable={false}
                className="w-full h-full object-contain"
              />
            ) : (
              <div
                className="w-28 h-28 rounded-full border border-white/20 pointer-events-none"
                aria-hidden="true"
              />
            )}
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={() => setImageIndex((imageIndex + 1) % images.length)}
              aria-label="Próxima imagem"
              className="absolute bottom-4 left-4 z-20 bg-[#1A1A1A]/75 border border-[#E9E8FF]/20 rounded-full px-3 py-1 text-[11px] text-[#E9E8FF] cursor-pointer"
            >
              {imageIndex + 1}/{images.length} ›
            </button>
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
                {artwork.title}
              </h1>
            </div>

            <button
              type="button"
              onClick={onOpenOwnerProfile}
              className="text-xs font-medium text-[#4273B8] hover:text-[#467DD1] underline-offset-2 hover:underline pt-1 shrink-0 cursor-pointer"
            >
              {artwork.ownerName}
            </button>
          </div>

          <div className="space-y-1">
            <p
              className={`w-full p-3 rounded-xl border text-xs leading-relaxed text-[#4273B8] break-words ${
                isDarkTheme
                  ? 'bg-[#242426] border-[#E9E8FF]/15'
                  : 'bg-[#FFFFFF] border-[#1A1A1A]/15'
              }`}
            >
              {artwork.description || 'Sem descrição.'}
            </p>
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs text-center text-[#EF4444]">
              {errorMessage}
            </p>
          )}

          {!userId && (
            <p className="text-xs text-center text-[#4273B8]">
              Entre com o Google, na aba de perfil, para avaliar e favoritar.
            </p>
          )}

          {userId && (
          <div className="flex items-center justify-center gap-4 pt-1">
            {artwork.ownerId !== userId && (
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
                    disabled={!isReady || isSaving}
                    onClick={() => handleRate(starValue)}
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
            )}

            <button
              type="button"
              disabled={!isReady || isSaving}
              onClick={handleToggleFavorite}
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

          )}

          {userId && artwork.ownerId !== userId && !isDemoArtwork(artwork.id) && (
          <div className="flex flex-col items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="px-7 py-2 rounded-full bg-[#B91C1C] hover:bg-[#991B1B] active:scale-[0.98] text-[#E9E8FF] text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              denunciar
            </button>

            {isReported && (
              <p className="text-xs font-medium text-[#EF4444] text-center">
                Denúncia enviada
              </p>
            )}
          </div>
          )}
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