export interface OnboardingSlide {
  id: string;
  highlight: string;
  body: string;
}

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'slide-1',
    highlight: 'Sobre o App',
    body: 'Ultramar é o aplicativo definitivo para consumir, admirar e publicar artes*.'
  },
  {
    id: 'slide-2',
    highlight: 'Diversidade de conteúdo',
    body: 'Aqui você lê Histórias em Quadrinhos, tem acesso a exposições de arte e descobre novos artistas, tudo em seu celular.'
  },
  {
    id: 'slide-3',
    highlight: 'Novas possibilidades',
    body: 'Divirta-se em casa ou fora dela e compartilhe com seus amigos as novas experiências.'
  },
  {
    id: 'slide-4',
    highlight: 'Comece agora mesmo',
    body: 'Tudo isso por apenas 20,00 reais por mês.'
  }
];