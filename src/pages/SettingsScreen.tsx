import { useState } from 'react';
import { ToggleSwitch } from '../components/ToggleSwitch';
import {
  becomeArtist,
  updateUserSettings,
  type DbUserAccount
} from '../services/api';

interface SettingsScreenProps {
  currentUser: DbUserAccount | null;
  onUserUpdated: (updatedUser: DbUserAccount) => void;
  isDarkTheme: boolean;
  onToggleDarkTheme: (enabled: boolean) => void;
}

export function SettingsScreen({
  currentUser,
  onUserUpdated,
  isDarkTheme,
  onToggleDarkTheme
}: SettingsScreenProps) {
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Mostra a mudança só depois que o banco confirmou.
  const save = async (action: () => Promise<void>): Promise<void> => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await action();
      setErrorMessage(null);
    } catch (error) {
      console.error(error);
      setErrorMessage('Não foi possível salvar. Tente de novo.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleThemeChange = (enabled: boolean): void => {
    if (!currentUser) {
      onToggleDarkTheme(enabled);
      return;
    }
    const theme = enabled ? 'dark' : 'light';
    void save(async () => {
      await updateUserSettings(currentUser.user_id, { theme });
      onToggleDarkTheme(enabled);
      onUserUpdated({ ...currentUser, theme });
    });
  };

  const handleContentFilterChange = (enabled: boolean): void => {
    if (!currentUser) return;
    void save(async () => {
      await updateUserSettings(currentUser.user_id, { hide_sensitive: enabled });
      onUserUpdated({ ...currentUser, hide_sensitive: enabled });
    });
  };

  const handleBecomeArtist = (): void => {
    if (!currentUser) return;
    void save(async () => {
      await becomeArtist();
      onUserUpdated({ ...currentUser, account_type: 2 });
    });
  };

  return (
    <div className="flex-1 flex flex-col gap-7 pt-2">
      <div className="flex items-center justify-between gap-4">
        <span className="text-base font-medium text-[#4273B8]">
          Modo escuro
        </span>
        <ToggleSwitch
          checked={isDarkTheme}
          onChange={handleThemeChange}
          ariaLabel="Alternar modo escuro"
        />
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs text-[#EF4444]">
          {errorMessage}
        </p>
      )}

      {currentUser && (
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-medium text-[#4273B8]">
            Filtro de conteúdo
          </h2>
          <p className="text-xs opacity-75">
            Não exibir conteúdo possivelmente sensível
          </p>
        </div>
        <ToggleSwitch
          checked={currentUser.hide_sensitive}
          onChange={handleContentFilterChange}
          ariaLabel="Alternar filtro de conteúdo"
        />
      </div>
      )}

      {currentUser?.account_type === 1 && (
        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <h2 className="text-base font-semibold text-[#4273B8]">
              Mudar tipo de conta
            </h2>
            <p className="text-xs opacity-75">
              Vire artista, de graça. Não dá para desfazer pelo app.
            </p>
          </div>

          <ToggleSwitch
            checked={false}
            onChange={handleBecomeArtist}
            ariaLabel="Mudar tipo de conta para artista"
          />
        </div>
      )}

      <div className="mt-auto pt-6 border-t border-[#467DD1]/20 flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-[#4273B8]">
          Fale conosco
        </span>
        <input
          type="text"
          readOnly
          value="ultramar.contato.exemplo@gmail.com"
          aria-label="E-mail de contato"
          className={`w-full px-3 py-2 rounded-xl border text-xs text-[#4273B8] select-all focus:outline-none ${
            isDarkTheme
              ? 'bg-[#222226] border-[#E9E8FF]/15'
              : 'bg-[#FFFFFF] border-[#1A1A1A]/15'
          }`}
        />
      </div>

    </div>
  );
}