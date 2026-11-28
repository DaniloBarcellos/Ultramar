export interface OnboardingSlide {
  id: string;
  highlight: string;
  body: string;
}

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'slide-1',
    highlight: 'Organize suas ideias',
    body: 'Capture textos e imagens em um só lugar com rapidez e simplicidade.'
  },
  {
    id: 'slide-2',
    highlight: 'Acesso em qualquer lugar',
    body: 'Seus registros ficam sincronizados na nuvem com total segurança.'
  },
  {
    id: 'slide-3',
    highlight: 'Visual limpo e direto',
    body: 'Interface pensada para foco total no seu conteúdo sem distrações.'
  },
  {
    id: 'slide-4',
    highlight: 'Comece agora mesmo',
    body: 'Entre com sua conta Google ou explore livremente no modo visitante.'
  }
];