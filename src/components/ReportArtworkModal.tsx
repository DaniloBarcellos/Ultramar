import type { ReportReason } from '../services/artworks';

interface ReportArtworkModalProps {
  isOpen: boolean;
  isDarkTheme: boolean;
  onClose: () => void;
  onSelectReason: (reason: ReportReason) => void;
}

const REPORT_REASONS: readonly { id: ReportReason; label: string }[] = [
  { id: 'wrong_category', label: 'classificação incorreta da arte' },
  { id: 'inappropriate', label: 'conteúdo sensível, violento ou inapropriado' },
  { id: 'ai_generated', label: 'imagem provavelmente gerada com IA' },
  { id: 'other', label: 'outro' }
];

export function ReportArtworkModal({
  isOpen,
  isDarkTheme,
  onClose,
  onSelectReason
}: ReportArtworkModalProps) {
  if (!isOpen) {
    return null;
  }

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  const optionButtonClass = isDarkTheme
    ? 'border-[#E9E8FF]/15 hover:border-[#E53935] hover:bg-[#E53935]/10 text-[#E9E8FF]'
    : 'border-[#1A1A1A]/15 hover:border-[#E53935] hover:bg-[#E53935]/10 text-[#1A1A1A]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
    >
      <div
        className={`w-full rounded-3xl border p-5 shadow-2xl flex flex-col gap-3.5 ${modalSurfaceClass}`}
      >
        <div className="flex items-center justify-between">
          <h2
            id="report-modal-title"
            className="text-base font-bold text-[#E53935]"
          >
            Denunciar conteúdo
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de denúncia"
            className="text-sm opacity-60 hover:opacity-100 px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="text-xs opacity-75">
          Selecione o motivo da denúncia:
        </p>

        <div className="flex flex-col gap-2">
          {REPORT_REASONS.map((reason) => (
            <button
              key={reason.id}
              type="button"
              onClick={() => onSelectReason(reason.id)}
              className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${optionButtonClass}`}
            >
              {reason.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-1 py-2.5 px-4 rounded-xl border border-[#8E8E93]/40 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}