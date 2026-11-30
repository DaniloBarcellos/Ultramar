import { useEffect, useState } from 'react';
import { CancelSubscriptionModal } from '../components/CancelSubscriptionModal';
import { ProAccountCheckoutModal } from '../components/ProAccountCheckoutModal';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { updateUserProfile, type DbUserAccount } from '../services/api';
import type { AccountRole } from './MainAppShell';

interface SettingsScreenProps {
  currentUser?: DbUserAccount | null;
  onUserUpdated?: (updatedUser: DbUserAccount) => void;
  accountRole: AccountRole;
  isDarkTheme: boolean;
  onToggleDarkTheme: (enabled: boolean) => void;
  onConfirmSubscriptionCancel: () => void;
}

export function SettingsScreen({
  currentUser,
  onUserUpdated,
  accountRole,
  isDarkTheme,
  onToggleDarkTheme,
  onConfirmSubscriptionCancel,
}: SettingsScreenProps) {
  const [isContentFilterEnabled, setIsContentFilterEnabled] = useState<boolean>(
    currentUser?.blur_content ?? false
  );
  const [isProAccount, setIsProAccount] = useState<boolean>(false);
  const [isProModalOpen, setIsProModalOpen] = useState<boolean>(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);

  useEffect(() => {
    setIsContentFilterEnabled(currentUser?.blur_content ?? false);
  }, [currentUser]);

  const handleDarkThemeChange = async (enabled: boolean): Promise<void> => {
    onToggleDarkTheme(enabled);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          theme: enabled ? 'dark' : 'light',
        });
        onUserUpdated?.(updated);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleContentFilterChange = async (enabled: boolean): Promise<void> => {
    setIsContentFilterEnabled(enabled);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          blur_content: enabled,
        });
        onUserUpdated?.(updated);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleProToggleChange = (nextValue: boolean): void => {
    if (nextValue) {
      setIsProModalOpen(true);
    } else {
      setIsProAccount(false);
    }
  };

  const handleConfirmProPurchase = (): void => {
    setIsProAccount(true);
    setIsProModalOpen(false);
  };

  const handleSubscriptionToggleChange = (nextValue: boolean): void => {
    if (nextValue) {
      setIsCancelModalOpen(true);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-7 pt-2">
      <div className="flex items-center justify-between gap-4">
        <span className="text-base font-medium text-[#4273B8]">
          Fundo escuro
        </span>
        <ToggleSwitch
          checked={isDarkTheme}
          onChange={(val) => void handleDarkThemeChange(val)}
          ariaLabel="Alternar fundo escuro"
        />
      </div>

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
          checked={isContentFilterEnabled}
          onChange={(val) => void handleContentFilterChange(val)}
          ariaLabel="Alternar filtro de conteúdo"
        />
      </div>

      {accountRole === 'common' && (
        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <h2 className="text-base font-semibold text-[#4273B8]">
              Mudar tipo de conta
            </h2>
            <p className="text-xs opacity-75">
              Mude a sua conta para profissional.
            </p>
          </div>

          <ToggleSwitch
            checked={isProAccount}
            onChange={handleProToggleChange}
            ariaLabel="Mudar tipo de conta para profissional"
          />
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1 max-w-[240px]">
          <h2 className="text-base font-medium text-[#4273B8]">Assinatura</h2>
          <p className="text-xs leading-relaxed opacity-75">
            Está ativa no momento. Caso deseje encerrar, ative a opção e
            confirme a sua senha. Sua conta ficará conosco por até 6 meses.
          </p>
        </div>
        <ToggleSwitch
          checked={isCancelModalOpen}
          onChange={handleSubscriptionToggleChange}
          ariaLabel="Encerrar assinatura"
        />
      </div>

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

      <ProAccountCheckoutModal
        isOpen={isProModalOpen}
        isDarkTheme={isDarkTheme}
        onClose={() => setIsProModalOpen(false)}
        onConfirmPurchase={handleConfirmProPurchase}
      />

      <CancelSubscriptionModal
        isOpen={isCancelModalOpen}
        isDarkTheme={isDarkTheme}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirmCancel={onConfirmSubscriptionCancel}
      />
    </div>
  );
}