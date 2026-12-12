import { useState } from 'react';
import Skeleton from 'react-loading-skeleton';

export type ArtworkCardVariant = 'featured' | 'carousel';

export interface ArtworkCardItem {
  id: string;
  colorHex: string;
  title?: string;
  rating?: number;
  imageUrl?: string;
  isBlurred?: boolean;
  // Só nas obras reais; as de exemplo não têm.
  details?: {
    images: string[];
    subtitle: string;
    description: string;
    artistId: string;
    artistName: string;
  };
}

interface ArtworkCardProps {
  item: ArtworkCardItem;
  variant?: ArtworkCardVariant;
  onSelect: (item: ArtworkCardItem) => void;
}

export function ArtworkCard({
  item,
  variant = 'carousel',
  onSelect
}: ArtworkCardProps) {
  // Guarda qual endereço terminou de carregar: trocar de obra volta ao esqueleto.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isImageLoaded = Boolean(item.imageUrl) && loadedUrl === item.imageUrl;
  const isImagePending =
    Boolean(item.imageUrl) && !isImageLoaded && failedUrl !== item.imageUrl;
  const isFeatured = variant === 'featured';

  const dimensionsClass =
    variant === 'featured'
      ? 'w-full h-36 rounded-2xl'
      : 'w-[96px] h-[126px] rounded-xl shrink-0';

  const formattedRating =
    item.rating !== undefined
      ? Number.isInteger(item.rating)
        ? String(item.rating)
        : item.rating.toFixed(1)
      : '4.5';

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={item.title ?? `Abrir item ${item.id}`}
      style={{ backgroundColor: item.colorHex }}
      className={`relative ${dimensionsClass} border border-[#E9E8FF]/15 hover:border-[#467DD1] active:scale-[0.98] transition-all cursor-pointer shadow-sm overflow-hidden`}
    >
      {isImagePending && (
        <Skeleton
          containerClassName="absolute inset-0 block leading-none"
          height="100%"
          borderRadius={0}
        />
      )}

      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.title ?? 'Obra de arte'}
          // O destaque aparece logo de cara; o resto só baixa perto da tela.
          loading={isFeatured ? 'eager' : 'lazy'}
          fetchPriority={isFeatured ? 'high' : 'auto'}
          decoding="async"
          onLoad={() => setLoadedUrl(item.imageUrl ?? null)}
          onError={() => setFailedUrl(item.imageUrl ?? null)}
          className={`relative w-full h-full object-cover transition-opacity duration-300 ${
            isImageLoaded ? 'opacity-100' : 'opacity-0'
          } ${item.isBlurred ? 'blur-md scale-105' : ''}`}
        />
      )}

      <span
        style={{
          WebkitTextStroke: '0.8px #000000'
        }}
        className="absolute z-10 bottom-2 left-1/2 -translate-x-1/2 text-white text-xs font-extrabold leading-none tracking-tight drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)]"
      >
        {formattedRating}
      </span>
    </button>
  );
}