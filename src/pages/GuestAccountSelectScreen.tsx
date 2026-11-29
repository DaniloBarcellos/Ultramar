interface GuestAccountSelectScreenProps {
  onSelectArtistAccount: () => void;
  onSelectCommonAccount: () => void;
  onBack: () => void;
}

export function GuestAccountSelectScreen({
  onSelectArtistAccount,
  onSelectCommonAccount,
  onBack
}: GuestAccountSelectScreenProps) {
  return (
    <main className="flex-1 flex flex-col justify-between px-6 pt-12 pb-8 overflow-y-auto">
      <div className="flex items-center">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar para tela inicial"
          className="w-9 h-9 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#E9E8FF] flex items-center justify-center transition-colors cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      <div className="flex-1 flex flex-col justify-center gap-7">
        <button
          type="button"
          onClick={onSelectArtistAccount}
          className="w-full p-3.5 rounded-2xl border border-transparent hover:border-[#467DD1]/60 hover:bg-[#E9E8FF]/5 active:scale-[0.99] flex items-center gap-4 text-left transition-all cursor-pointer"
        >
          <div className="w-16 h-16 rounded-full border-2 border-[#1A1A1A] bg-[#A7E8BD] shrink-0 shadow-sm" />
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="text-base font-bold text-[#4273B8]">
              João Ferreira Almeida
            </span>
            <span className="text-xs font-medium text-[#467DD1]">
              Artista
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onSelectCommonAccount}
          className="w-full p-3.5 rounded-2xl border border-transparent hover:border-[#467DD1]/60 hover:bg-[#E9E8FF]/5 active:scale-[0.99] flex items-center gap-4 text-left transition-all cursor-pointer"
        >
          <div className="w-16 h-16 rounded-full border-2 border-[#1A1A1A] bg-[#A7E8BD] shrink-0 shadow-sm" />
          <span className="text-base font-bold text-[#4273B8]">
            Letícia Lima Soares
          </span>
        </button>
      </div>

      <div className="h-6" />
    </main>
  );
}