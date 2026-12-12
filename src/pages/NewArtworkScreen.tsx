import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { TagSelectModal } from '../components/TagSelectModal';
import {
  ALLOWED_ARTWORK_EXTENSIONS_REGEX,
  ALLOWED_ARTWORK_MIME_TYPES,
  ARTWORK_CATEGORIES,
  MAX_ARTWORK_DESCRIPTION_LENGTH,
  MAX_ARTWORK_FILES,
  MAX_ARTWORK_TITLE_LENGTH,
  MAX_SELECTED_CATEGORIES
} from '../data/new-artwork-options';
import { fetchTags, publishArtwork } from '../services/artworks';
import { NewArtworkHelpScreen } from './NewArtworkHelpScreen';

interface NewArtworkScreenProps {
  artistId: string;
  isDarkTheme: boolean;
  onBack: () => void;
  onSuccessPublish?: () => void;
}

interface UploadedArtworkFile {
  id: string;
  name: string;
  file: File;
  previewUrl: string;
}

export function NewArtworkScreen({
  artistId,
  isDarkTheme,
  onBack,
  onSuccessPublish
}: NewArtworkScreenProps) {
  const [files, setFiles] = useState<UploadedArtworkFile[]>([]);
  const [fileErrorMessage, setFileErrorMessage] = useState<string | null>(null);
  const [isHelpPageOpen, setIsHelpPageOpen] = useState<boolean>(false);

  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isTagModalOpen, setIsTagModalOpen] = useState<boolean>(false);

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [hasSensitiveContent, setHasSensitiveContent] =
    useState<boolean>(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [isConfirmSubmitOpen, setIsConfirmSubmitOpen] =
    useState<boolean>(false);

  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishStatus, setPublishStatus] = useState<string>('');
  const [publishError, setPublishError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let isCurrent = true;
    fetchTags()
      .then((saved) => {
        // Mantém a tag criada enquanto a lista ainda carregava.
        if (isCurrent) setAvailableTags((prev) => [...new Set([...saved, ...prev])]);
      })
      .catch((err) => console.error('Erro ao carregar tags:', err));
    return () => {
      isCurrent = false;
    };
  }, []);

  const handleFilesChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const selectedList = event.target.files;
    if (!selectedList || selectedList.length === 0) return;

    const remainingSlots = MAX_ARTWORK_FILES - files.length;
    const incomingFiles = Array.from(selectedList);
    const hasInvalidFile = incomingFiles.some(
      (file) =>
        !ALLOWED_ARTWORK_MIME_TYPES.includes(file.type) ||
        !ALLOWED_ARTWORK_EXTENSIONS_REGEX.test(file.name)
    );

    if (hasInvalidFile) {
      setFileErrorMessage(
        'Formato inválido detectado. Envie apenas arquivos do tipo PNG, JPG ou JPEG.'
      );
      event.target.value = '';
      return;
    }

    const candidateFiles = incomingFiles.slice(0, remainingSlots);
    const discardedCount = incomingFiles.length - candidateFiles.length;

    if (discardedCount > 0) {
      setFileErrorMessage(
        `O limite é de ${MAX_ARTWORK_FILES} arquivos por coleção. ${
          discardedCount === 1
            ? '1 arquivo não foi adicionado.'
            : `${discardedCount} arquivos não foram adicionados.`
        }`
      );
    }

    const mappedFiles: UploadedArtworkFile[] = candidateFiles.map(
      (file, index) => ({
        id: `${Date.now()}-${index}-${file.name}`,
        name: file.name,
        file,
        previewUrl: URL.createObjectURL(file)
      })
    );

    setFiles((prev) => [...prev, ...mappedFiles]);
    event.target.value = '';
  };

  const handleRemoveFile = (id: string): void => {
    setFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleCreateTag = (tagName: string): void => {
    const existing = availableTags.find(
      (tag) => tag.toLowerCase() === tagName.toLowerCase()
    );

    if (existing) {
      setSelectedTag(existing);
    } else {
      setAvailableTags((prev) => [...prev, tagName]);
      setSelectedTag(tagName);
    }
  };

  const handleToggleCategory = (category: string): void => {
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((item) => item !== category);
      }
      if (prev.length >= MAX_SELECTED_CATEGORIES) {
        return prev;
      }
      return [...prev, category];
    });
  };

  const handleConfirmPublish = async (): Promise<void> => {
    if (isPublishing) return;
    setIsPublishing(true);
    setPublishError(null);

    try {
      await publishArtwork(
        artistId,
        {
          title: title.trim(),
          description: description.trim(),
          tag: selectedTag,
          isSensitive: hasSensitiveContent,
          categories: selectedCategories,
          files: files.map((item) => item.file)
        },
        setPublishStatus
      );
    } catch (error) {
      setPublishError(
        error instanceof Error ? error.message : 'Não foi possível publicar.'
      );
      setIsPublishing(false);
      return;
    }

    files.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setIsConfirmSubmitOpen(false);
    if (onSuccessPublish) {
      onSuccessPublish();
    } else {
      onBack();
    }
  };

  if (isHelpPageOpen) {
    return (
      <NewArtworkHelpScreen
        isDarkTheme={isDarkTheme}
        onBack={() => setIsHelpPageOpen(false)}
      />
    );
  }

  const surfaceBoxClass = isDarkTheme
    ? 'border-[#E9E8FF]/35 bg-[#222226]'
    : 'border-[#1A1A1A]/35 bg-[#FFFFFF]';

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  const canSubmit = files.length > 0 && title.trim().length > 0;

  return (
    <div className="relative flex-1 flex flex-col gap-4 pb-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar ao perfil do artista"
          className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] hover:bg-[#467DD1]/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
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

        <div>
          <h1 className="text-base font-bold text-[#4273B8] leading-tight">
            Insira sua arte
          </h1>
          <p className="text-xs text-[#4273B8]/85">
            De 1 a 15 artes por coleção
          </p>
        </div>
      </div>

      <div
        className={`relative w-full min-h-[190px] p-4 rounded-2xl border flex flex-col items-center justify-center ${surfaceBoxClass}`}
      >
        <button
          type="button"
          onClick={() => setIsHelpPageOpen(true)}
          aria-label="Ajuda sobre envio de arquivos"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full border border-[#467DD1]/80 hover:border-[#467DD1] text-[#4273B8] text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
        >
          ?
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,image/png,image/jpeg"
          multiple
          onChange={handleFilesChange}
          className="hidden"
        />

        {files.length === 0 ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2 text-center px-4 py-4 cursor-pointer group"
          >
            <span className="text-3xl font-light text-[#4273B8] group-hover:scale-110 transition-transform leading-none">
              +
            </span>
            <span className="text-[11px] text-[#4273B8]/85 max-w-[210px] leading-snug">
              envie até 15 arquivo do tipo PNG, JPG ou JPEG
            </span>
          </button>
        ) : (
          <div className="w-full pt-6 flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              {files.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-square rounded-xl overflow-hidden border border-[#467DD1]/40"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(item.id)}
                    aria-label={`Remover ${item.name}`}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#1A1A1A]/80 text-[#E9E8FF] text-[10px] flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}

              {files.length < MAX_ARTWORK_FILES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Adicionar mais imagens"
                  className="aspect-square rounded-xl border border-dashed border-[#467DD1] text-[#4273B8] flex flex-col items-center justify-center gap-1 hover:bg-[#467DD1]/10 transition-colors cursor-pointer"
                >
                  <span className="text-xl leading-none">+</span>
                  <span className="text-[9px]">
                    {files.length}/{MAX_ARTWORK_FILES}
                  </span>
                </button>
              )}
            </div>

            <p className="text-center text-[10px] text-[#4273B8]/80">
              envie até 15 arquivo do tipo PNG, JPG ou JPEG ({files.length}/
              {MAX_ARTWORK_FILES})
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsTagModalOpen(true)}
          className="px-5 py-1.5 rounded-full border border-[#467DD1] text-[#4273B8] hover:bg-[#467DD1]/15 text-xs font-medium transition-colors cursor-pointer"
        >
          associar ou criar tag
        </button>

        {selectedTag && (
          <div className="flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#4273B8]/15 border border-[#467DD1]/40 text-[11px] text-[#4273B8]">
            <span>Tag: {selectedTag}</span>
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              aria-label="Remover tag associada"
              className="font-bold hover:text-[#EF4444] cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label
            htmlFor="artwork-title-input"
            className="text-sm font-bold text-[#4273B8]"
          >
            Insira o título
          </label>
          <span className="text-[10px] text-[#4273B8]/75">
            {title.length}/{MAX_ARTWORK_TITLE_LENGTH}
          </span>
        </div>

        <input
          id="artwork-title-input"
          type="text"
          maxLength={MAX_ARTWORK_TITLE_LENGTH}
          value={title}
          onChange={(event) =>
            setTitle(event.target.value.slice(0, MAX_ARTWORK_TITLE_LENGTH))
          }
          className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#467DD1] ${surfaceBoxClass}`}
        />
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label
            htmlFor="artwork-description-input"
            className="text-sm font-bold text-[#4273B8]"
          >
            Insira a descrição
          </label>
          <span className="text-[10px] text-[#4273B8]/75">
            {description.length}/{MAX_ARTWORK_DESCRIPTION_LENGTH}
          </span>
        </div>

        <textarea
          id="artwork-description-input"
          rows={4}
          maxLength={MAX_ARTWORK_DESCRIPTION_LENGTH}
          value={description}
          onChange={(event) =>
            setDescription(
              event.target.value.slice(0, MAX_ARTWORK_DESCRIPTION_LENGTH)
            )
          }
          className={`w-full p-3 rounded-xl border text-xs leading-relaxed resize-none focus:outline-none focus:border-[#467DD1] ${surfaceBoxClass}`}
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-sm font-bold text-[#4273B8]">
          Possui conteúdo sensível
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={hasSensitiveContent}
          aria-label="Possui conteúdo sensível"
          onClick={() => setHasSensitiveContent((prev) => !prev)}
          className={`w-14 h-7 rounded-full border p-0.5 flex items-center transition-colors cursor-pointer ${
            hasSensitiveContent
              ? 'bg-[#467DD1] border-[#467DD1] justify-end'
              : isDarkTheme
                ? 'bg-[#222226] border-[#E9E8FF]/45 justify-start'
                : 'bg-[#FFFFFF] border-[#1A1A1A]/45 justify-start'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full border transition-transform ${
              hasSensitiveContent
                ? 'bg-[#E9E8FF] border-[#E9E8FF]'
                : isDarkTheme
                  ? 'bg-[#1A1A1A] border-[#E9E8FF]/60'
                  : 'bg-[#F4F5FA] border-[#1A1A1A]/60'
            }`}
          />
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#4273B8]">
            Escolha as categorias que mais combinam
          </span>
          <span className="text-[10px] font-medium text-[#4273B8]/80 shrink-0">
            {selectedCategories.length}/{MAX_SELECTED_CATEGORIES}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {ARTWORK_CATEGORIES.map((category) => {
            const isSelected = selectedCategories.includes(category);
            const isDisabled =
              !isSelected &&
              selectedCategories.length >= MAX_SELECTED_CATEGORIES;

            return (
              <button
                key={category}
                type="button"
                disabled={isDisabled}
                aria-pressed={isSelected}
                onClick={() => handleToggleCategory(category)}
                title={category}
                className={`px-1.5 py-1.5 rounded-full border text-[10px] font-medium truncate transition-colors ${
                  isSelected
                    ? 'bg-[#467DD1] border-[#467DD1] text-[#E9E8FF] cursor-pointer'
                    : isDisabled
                      ? 'border-[#8E8E93]/25 text-[#8E8E93]/45 opacity-45 cursor-not-allowed'
                      : 'border-[#467DD1]/60 text-[#4273B8] hover:border-[#467DD1] cursor-pointer'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 flex justify-center">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => {
            setPublishError(null);
            setIsConfirmSubmitOpen(true);
          }}
          className="w-44 py-2 rounded-full border border-[#467DD1] bg-[#4273B8] hover:bg-[#36619E] disabled:opacity-40 text-[#E9E8FF] text-xs font-semibold transition-all cursor-pointer shadow-sm"
        >
          enviar
        </button>
      </div>

      <TagSelectModal
        isOpen={isTagModalOpen}
        isDarkTheme={isDarkTheme}
        availableTags={availableTags}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        onCreateTag={handleCreateTag}
        onClose={() => setIsTagModalOpen(false)}
      />

      {fileErrorMessage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-5"
        >
          <div
            className={`w-full max-w-[300px] rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
          >
            <h2 className="text-base font-bold text-[#E53935]">
              Não foi possível adicionar
            </h2>
            <p className="text-xs leading-relaxed opacity-85">
              {fileErrorMessage}
            </p>
            <button
              type="button"
              onClick={() => setFileErrorMessage(null)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#4273B8] text-[#E9E8FF] text-xs font-semibold cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}

      {isConfirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-5"
        >
          <div
            className={`w-full max-w-[300px] rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
          >
            <h2 className="text-base font-bold text-[#4273B8]">
              Confirmar envio
            </h2>
            <p className="text-xs leading-relaxed opacity-85">
              {isPublishing ? (
                publishStatus
              ) : (
                <>
                  Deseja publicar esta arte com {files.length}{' '}
                  {files.length === 1 ? 'arquivo' : 'arquivos'}?
                </>
              )}
            </p>
            {publishError && (
              <p role="alert" className="text-xs text-[#E53935]">
                {publishError}
              </p>
            )}
            <div className="w-full flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => setIsConfirmSubmitOpen(false)}
                className="disabled:opacity-40 flex-1 py-2.5 px-4 rounded-xl border border-[#8E8E93]/40 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => void handleConfirmPublish()}
                className="disabled:opacity-40 flex-1 py-2.5 px-4 rounded-xl bg-[#4273B8] text-[#E9E8FF] text-xs font-semibold cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}