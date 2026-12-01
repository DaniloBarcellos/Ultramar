import { useState, type ChangeEvent } from 'react';

interface AvatarUploadModalProps {
  isOpen: boolean;
  isDarkTheme: boolean;
  currentAvatarUrl: string | null;
  onClose: () => void;
  onConfirmAvatar: (avatarUrl: string | null) => void;
}

// Monta o conteúdo só enquanto aberto, para a prévia sempre recomeçar da foto atual.
export function AvatarUploadModal({
  isOpen,
  ...contentProps
}: AvatarUploadModalProps) {
  return isOpen ? <AvatarUploadModalContent {...contentProps} /> : null;
}

function AvatarUploadModalContent({
  isDarkTheme,
  currentAvatarUrl,
  onClose,
  onConfirmAvatar
}: Omit<AvatarUploadModalProps, 'isOpen'>) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentAvatarUrl);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) {
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
  };

  const handleConfirm = (): void => {
    onConfirmAvatar(previewUrl);
    onClose();
  };

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-upload-title"
      className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
    >
      <div
        className={`w-full rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
      >
        <h2
          id="avatar-upload-title"
          className="text-base font-bold text-[#4273B8]"
        >
          Foto de perfil
        </h2>

        <div className="w-28 h-28 rounded-full border-2 border-[#4273B8] overflow-hidden bg-[#98E2B7]/25 flex items-center justify-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Pré-visualização do avatar"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <span className="text-xs opacity-60 px-2">Sem foto</span>
          )}
        </div>

        <label className="px-4 py-2 rounded-full border border-[#467DD1] text-[#467DD1] hover:bg-[#467DD1] hover:text-[#E9E8FF] text-xs font-medium transition-colors cursor-pointer">
          Selecionar imagem
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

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
            onClick={handleConfirm}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#4273B8] hover:bg-[#36619E] text-[#E9E8FF] text-xs font-semibold transition-colors cursor-pointer"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}