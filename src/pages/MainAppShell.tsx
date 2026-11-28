import { useRef, useState } from 'react';
import { BottomNavBar, type AppTab } from '../components/BottomNavBar';
import { DiscoverScreen } from './DiscoverScreen';
import { SettingsScreen } from './SettingsScreen';

interface MainAppShellProps {
  isGuest: boolean;
  isDarkTheme: boolean;
  onToggleDarkTheme: (enabled: boolean) => void;
  onLogout: () => void;
}

export function MainAppShell({
  isGuest,
  isDarkTheme,
  onToggleDarkTheme,
  onLogout
}: MainAppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const handleSelectArtwork = (artworkId: string): void => {
    console.log('Selected artwork:', artworkId);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'feed':
        return (
          <div className="flex-1 flex flex-col">
            <div className="space-y-1">
              <h1 className="text-base font-bold text-[#4273B8]">
                Você ainda não segue ninguém... :/
              </h1>
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className="text-left text-sm text-[#4273B8]/90 hover:text-[#467DD1] underline-offset-2 hover:underline transition-colors cursor-pointer"
              >
                Clique no ícone para conhecer novas artes!
              </button>
            </div>
          </div>
        );

      case 'discover':
        return (
          <DiscoverScreen
            scrollContainerRef={mainScrollRef}
            onSelectArtwork={handleSelectArtwork}
          />
        );

      case 'profile':
        return (
          <div className="flex-1 flex flex-col">
            <h1 className="text-lg font-semibold text-[#4273B8] mb-2">
              Profile
            </h1>
            <p className="text-sm opacity-80">
              {isGuest
                ? 'Sessão visitante ativa. Faça login com Google para publicar artes.'
                : 'Seus registros de texto e imagens aparecerão aqui.'}
            </p>
          </div>
        );

      case 'settings':
        return (
          <SettingsScreen
            isDarkTheme={isDarkTheme}
            onToggleDarkTheme={onToggleDarkTheme}
            onConfirmSubscriptionCancel={onLogout}
          />
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden">
      <main
        ref={mainScrollRef}
        className="flex-1 flex flex-col px-5 pt-11 pb-6 overflow-y-auto custom-scrollbar"
      >
        {renderTabContent()}
      </main>

      <BottomNavBar
        activeTab={activeTab}
        isDarkTheme={isDarkTheme}
        onSelectTab={setActiveTab}
      />
    </div>
  );
}