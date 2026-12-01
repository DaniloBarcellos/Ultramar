import logoImage from '../assets/logoUltramar.png';
import { DescriptionCarousel } from '../components/DescriptionCarousel';
import { ONBOARDING_SLIDES } from '../data/onboarding-slides';

interface WelcomeScreenProps {
  onGuestLogin: () => void;
}

export function WelcomeScreen({ onGuestLogin }: WelcomeScreenProps) {
  return (
    <main className="flex-1 flex flex-col items-center justify-between px-6 pt-12 pb-8 overflow-y-auto">
      <div className="w-full flex-1 flex flex-col items-center justify-center gap-6">
        <img
          src={logoImage}
          alt="Logo do aplicativo"
          className="w-36 h-36 object-contain"
        />

        <div className="w-full">
          <DescriptionCarousel slides={ONBOARDING_SLIDES} />
        </div>
      </div>

      <div className="w-full flex flex-col items-center gap-3 mt-4">
        <button
          type="button"
          onClick={onGuestLogin}
          className="w-full py-4 px-6 rounded-2xl bg-[#4273B8] hover:bg-[#36619E] active:scale-[0.99] text-[#E9E8FF] font-medium text-base transition-all cursor-pointer shadow-md"
        >
          Entrar e escolher um perfil
        </button>

        <button
          type="button"
          disabled
          className="py-2 px-5 rounded-full border border-[#E9E8FF]/20 text-[#E9E8FF]/50 text-xs font-medium cursor-not-allowed"
        >
          Login com Google (em breve)
        </button>
      </div>
    </main>
  );
}