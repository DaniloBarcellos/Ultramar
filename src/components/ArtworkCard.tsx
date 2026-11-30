export type ArtworkCardVariant = 'featured' | 'carousel';

export interface ArtworkCardItem {
  id: string;
  colorHex: string;
  title: string;
  description: string;
  ownerId: string;
  ownerName: string;
  // Imagens grandes; vazio ou ausente = usa imageUrl.
  fullImageUrls?: string[];
  rating?: number;
  imageUrl?: string;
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
  const dimensionsClass =
    variant === 'featured'
      ? 'w-full h-36 rounded-2xl'
      : 'w-[96px] h-[126px] rounded-xl shrink-0';

  const formattedRating =
    item.rating !== undefined
      ? Number.isInteger(item.rating)
        ? String(item.rating)
        : item.rating.toFixed(1)
      : '–';

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={item.title}
      style={{ backgroundColor: item.colorHex }}
      className={`relative ${dimensionsClass} border border-[#E9E8FF]/15 hover:border-[#467DD1] active:scale-[0.98] transition-all cursor-pointer shadow-sm overflow-hidden`}
    >
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <span
        style={{
            WebkitTextStroke: '0.8px #000000'
          }}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 text-white text-xs font-extrabold leading-none tracking-tight drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)]"
        >
          {formattedRating}
      </span>
    </button>
  );
}