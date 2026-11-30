import type { ArtworkCardItem } from './ArtworkCard';

interface ArtistWorkCardProps {
  item: ArtworkCardItem;
  medalColorHex?: string;
  isHorizontalCarousel?: boolean;
  isOwnerView: boolean;
  onSelect: (artwork: ArtworkCardItem) => void;
}

export function ArtistWorkCard({
  item,
  medalColorHex,
  isHorizontalCarousel = true,
  isOwnerView,
  onSelect,
}: ArtistWorkCardProps) {
  const formattedRating =
    item.rating !== undefined
      ? Number.isInteger(item.rating)
        ? String(item.rating)
        : item.rating.toFixed(1)
      : '4.5';

  return (
    <div
      style={{ backgroundColor: item.colorHex }}
      className={`relative ${
        isHorizontalCarousel
          ? 'w-[96px] h-[126px] shrink-0'
          : 'w-full h-[126px]'
      } rounded-xl border border-[#E9E8FF]/20 overflow-hidden shadow-sm`}
    >
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt=""
          loading="lazy"
          draggable={false}
          className={`absolute inset-0 w-full h-full object-cover ${
            item.isBlurred ? 'blur-lg scale-110' : ''
          }`}
        />
      )}

      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={item.title ?? item.id}
        className="absolute inset-0 w-full h-full cursor-pointer"
      />

      <span
        style={{ WebkitTextStroke: '0.8px #000000' }}
        className="pointer-events-none absolute top-2 left-2.5 text-white text-xs font-extrabold leading-none drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)]"
      >
        {formattedRating}
      </span>

      {medalColorHex && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2"
        >
          <svg
            viewBox="0 0 24 24"
            fill={medalColorHex}
            stroke="#1A1A1A"
            strokeWidth={1.3}
            className="w-5 h-5 drop-shadow"
          >
            <circle cx="12" cy="8" r="6" />
            <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
          </svg>
        </span>
      )}

      {isOwnerView && (
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={`Editar ${item.title ?? item.id}`}
          className="absolute bottom-2 right-2 z-10 w-6 h-6 rounded-full bg-[#1A1A1A]/75 border border-[#467DD1] flex items-center justify-center text-[#467DD1] hover:bg-[#1A1A1A] cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-3 h-3"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
        </button>
      )}
    </div>
  );
}