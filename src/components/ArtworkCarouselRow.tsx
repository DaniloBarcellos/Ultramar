import { useRef, type MouseEvent } from 'react';
import { ArtworkCard, type ArtworkCardItem } from './ArtworkCard';

interface ArtworkCarouselRowProps {
  title: string;
  items: readonly ArtworkCardItem[];
  onSelectCard: (item: ArtworkCardItem) => void;
  onTitleClick?: () => void;
  emptyMessage?: string;
}

export function ArtworkCarouselRow({
  title,
  items,
  onSelectCard,
  onTitleClick,
  emptyMessage,
}: ArtworkCarouselRowProps) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const startXRef = useRef<number>(0);
  const scrollLeftRef = useRef<number>(0);
  const hasMovedRef = useRef<boolean>(false);

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    const container = rowRef.current;
    if (!container) return;

    isDraggingRef.current = true;
    hasMovedRef.current = false;
    startXRef.current = event.pageX - container.offsetLeft;
    scrollLeftRef.current = container.scrollLeft;
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>): void => {
    const container = rowRef.current;
    if (!isDraggingRef.current || !container) return;

    event.preventDefault();
    const currentX = event.pageX - container.offsetLeft;
    const distance = currentX - startXRef.current;

    if (Math.abs(distance) > 8) {
      hasMovedRef.current = true;
    }

    container.scrollLeft = scrollLeftRef.current - distance;
  };

  const handleMouseUpOrLeave = (): void => {
    isDraggingRef.current = false;
  };

  const handleCardSelect = (item: ArtworkCardItem): void => {
    if (hasMovedRef.current) {
      hasMovedRef.current = false;
      return;
    }
    onSelectCard(item);
  };

  return (
    <section className="w-full space-y-2.5">
      {onTitleClick ? (
        <button
          type="button"
          onClick={onTitleClick}
          className="text-sm font-semibold text-[#4273B8] hover:text-[#467DD1] hover:underline text-left cursor-pointer"
        >
          {title}
        </button>
      ) : (
        <h2 className="text-sm font-semibold text-[#4273B8]">{title}</h2>
      )}

      {items.length === 0 && emptyMessage ? (
        <p className="text-xs text-[#4273B8]/65">{emptyMessage}</p>
      ) : (
        <div
          ref={rowRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          className="-mr-5 pr-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1 cursor-grab active:cursor-grabbing select-none"
        >
          {items.map((item) => (
            <ArtworkCard
              key={item.id}
              item={item}
              variant="carousel"
              onSelect={handleCardSelect}
            />
          ))}
        </div>
      )}
    </section>
  );
}