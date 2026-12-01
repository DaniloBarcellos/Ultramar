interface CancelSubscriptionModalProps {
  isOpen: boolean;
  isDarkTheme: boolean;
  onClose: () => void;
  onConfirmCancel: () => void;
}

export function CancelSubscriptionModal({
  isOpen,
  isDarkTheme,
  onClose,
  onConfirmCancel
}: CancelSubscriptionModalProps) {
  if (!isOpen) {
    return null;
  }

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-subscription-title"
      className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
    >
      <div
        className={`w-full rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
      >
        <div className="w-12 h-12 rounded-full border border-[#4273B8]/40 bg-[#4273B8]/15 flex items-center justify-center text-[#4273B8]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h2
          id="cancel-subscription-title"
          className="text-base font-bold text-[#4273B8]"
        >
          Encerrar assinatura
        </h2>

        <p className="text-xs leading-relaxed opacity-85">
          Ao confirmar esta ação, sua assinatura atual será encerrada e você
          será desconectado. Seus dados permanecerão armazenados conosco por
          até 6 meses caso deseje retornar.
        </p>

        <div className="w-full flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#8E8E93]/40 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
          >
            Voltar
          </button>

          <button
            type="button"
            onClick={onConfirmCancel}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#4273B8] hover:bg-[#36619E] text-[#E9E8FF] text-xs font-semibold transition-colors cursor-pointer"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}