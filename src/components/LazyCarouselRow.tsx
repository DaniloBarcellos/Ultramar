import { useCallback, useState, type ComponentProps } from 'react';
import { useInView } from 'react-intersection-observer';
import { ArtworkCarouselRow } from './ArtworkCarouselRow';
import { CarouselRowSkeleton } from './ArtworkSkeletons';

// A tela do app rola dentro de um <main>, não na janela: observa esse elemento.
function findScrollParent(element: HTMLElement): HTMLElement | null {
  let node = element.parentElement;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
}

// Só monta a linha (e pede as imagens) quando ela chega perto da tela.
export function LazyCarouselRow(
  props: ComponentProps<typeof ArtworkCarouselRow>,
) {
  // undefined: ainda não sabemos quem rola; null: a própria janela.
  const [scrollRoot, setScrollRoot] = useState<
    HTMLElement | null | undefined
  >();
  const { ref, inView } = useInView({
    root: scrollRoot ?? null,
    rootMargin: '250px 0px',
    triggerOnce: true,
    skip: scrollRoot === undefined,
    // Navegador sem IntersectionObserver: mostra tudo.
    fallbackInView: true,
  });

  const attachRef = useCallback(
    (element: HTMLDivElement | null) => {
      ref(element);
      if (element) setScrollRoot(findScrollParent(element));
    },
    [ref],
  );

  return (
    <div ref={attachRef} className="min-h-[156px]">
      {inView ? <ArtworkCarouselRow {...props} /> : <CarouselRowSkeleton />}
    </div>
  );
}
