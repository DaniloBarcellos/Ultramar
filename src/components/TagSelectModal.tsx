import { useState } from 'react';
import { MAX_ARTWORK_TAG_LENGTH } from '../data/new-artwork-options';

interface TagSelectModalProps {
  isOpen: boolean;
  isDarkTheme: boolean;
  availableTags: readonly string[];
  selectedTag: string | null;
  onSelectTag: (tag: string) => void;
  onCreateTag: (newTag: string) => void;
  onClose: () => void;
}

export function TagSelectModal({
  isOpen,
  isDarkTheme,
  availableTags,
  selectedTag,
  onSelectTag,
  onCreateTag,
  onClose
}: TagSelectModalProps) {
  const [newTagInput, setNewTagInput] = useState<string>('');

  if (!isOpen) return null;

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  const inputSurfaceClass = isDarkTheme
    ? 'border-[#E9E8FF]/35 bg-[#1A1A1A]'
    : 'border-[#1A1A1A]/35 bg-[#F4F5FA]';

  const handleSaveNewTag = (): void => {
    const trimmed = newTagInput.replace(/\s+/g, ' ').trim();
    if (!trimmed) return;

    onCreateTag(trimmed);
    setNewTagInput('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-5"
    >
      <div
        className={`w-full max-w-[310px] rounded-3xl border p-5 shadow-2xl flex flex-col gap-4 ${modalSurfaceClass}`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4273B8]">
            Associar ou criar tag
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de tags"
            className="text-sm opacity-70 hover:opacity-100 cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-[#4273B8]">
            Tags existentes
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar">
            {availableTags.length === 0 && (
              <p className="text-xs opacity-70">
                Nenhuma tag ainda. Crie a primeira abaixo.
              </p>
            )}
            {availableTags.map((tag) => {
              const isActive = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onSelectTag(tag);
                    onClose();
                  }}
                  className={`px-3 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#467DD1] border-[#467DD1] text-[#E9E8FF]'
                      : 'border-[#467DD1]/60 text-[#4273B8] hover:border-[#467DD1]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-[#467DD1]/20">
          <label
            htmlFor="new-tag-input"
            className="block text-[11px] font-medium text-[#4273B8]"
          >
            Criar nova tag
          </label>
          <div className="flex items-center gap-2">
            <input
              id="new-tag-input"
              type="text"
              maxLength={MAX_ARTWORK_TAG_LENGTH}
              value={newTagInput}
              onChange={(event) => setNewTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  handleSaveNewTag();
                }
              }}
              placeholder="Nome da tag"
              className={`flex-1 px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-[#467DD1] ${inputSurfaceClass}`}
            />
            <button
              type="button"
              onClick={handleSaveNewTag}
              disabled={!newTagInput.trim()}
              className="px-3 py-1.5 rounded-xl bg-[#4273B8] disabled:opacity-40 text-[#E9E8FF] text-xs font-semibold cursor-pointer"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}