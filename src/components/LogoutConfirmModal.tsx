interface LogoutConfirmModalProps {
  isOpen: boolean;
  isDarkTheme: boolean;
  onClose: () => void;
  onConfirmLogout: () => void;
}

export function LogoutConfirmModal({
  isOpen,
  isDarkTheme,
  onClose,
  onConfirmLogout
}: LogoutConfirmModalProps) {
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
      aria-labelledby="logout-confirm-title"
      className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
    >
      <div
        className={`w-full rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
      >
        <h2
          id="logout-confirm-title"
          className="text-base font-bold text-[#4273B8]"
        >
          Sair da conta
        </h2>

        <p className="text-xs leading-relaxed opacity-85">
          Deseja realmente sair da sua conta e voltar para a tela inicial?
        </p>

        <div className="w-full flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#8E8E93]/40 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={onConfirmLogout}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#4273B8] hover:bg-[#36619E] text-[#E9E8FF] text-xs font-semibold transition-colors cursor-pointer"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}