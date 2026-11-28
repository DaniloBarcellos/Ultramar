export type ArtworkCardVariant = 'featured' | 'carousel';

export interface ArtworkCardItem {
  id: string;
  colorHex: string;
  title?: string;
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
      : 'w-[96px] h-[126px] rounded-xl shrink-0 snap-start';

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={item.title ?? `Abrir item ${item.id}`}
      style={{ backgroundColor: item.colorHex }}
      className={`${dimensionsClass} border border-[#E9E8FF]/15 hover:border-[#467DD1] active:scale-[0.98] transition-all cursor-pointer shadow-sm`}
    />
  );
}