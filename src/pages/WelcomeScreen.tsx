import logoImage from '../assets/logoUltramar.png';
import { DescriptionCarousel } from '../components/DescriptionCarousel';
import { ONBOARDING_SLIDES } from '../data/onboarding-slides';

interface WelcomeScreenProps {
  errorMessage: string | null;
  onGoogleLogin: () => void;
  onGuestLogin: () => void;
}

export function WelcomeScreen({
  errorMessage,
  onGoogleLogin,
  onGuestLogin
}: WelcomeScreenProps) {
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
        {errorMessage && (
          <p role="alert" className="text-xs text-center text-[#FCA5A5]">
            {errorMessage}
          </p>
        )}
        <button
          type="button"
          onClick={onGoogleLogin}
          className="w-full py-4 px-6 rounded-2xl bg-[#4273B8] hover:bg-[#36619E] active:scale-[0.99] text-[#E9E8FF] font-medium text-base transition-all cursor-pointer shadow-md"
        >
          Login com Google
        </button>

        <button
          type="button"
          onClick={onGuestLogin}
          className="py-2 px-5 rounded-full border border-[#E9E8FF]/20 hover:border-[#4273B8] text-[#E9E8FF]/80 hover:text-[#4273B8] text-xs font-medium transition-colors cursor-pointer"
        >
          Login sem conta
        </button>
      </div>
    </main>
  );
}