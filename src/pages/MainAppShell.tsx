import { useRef, useState } from 'react';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import { BottomNavBar, type AppTab } from '../components/BottomNavBar';
import { ArtistProfileScreen } from './ArtistProfileScreen';
import { ArtworkDetailScreen } from './ArtworkDetailScreen';
import { DiscoverScreen } from './DiscoverScreen';
import type { Post24Data } from './Post24Screen';
import { ProfileScreen } from './ProfileScreen';
import { SettingsScreen } from './SettingsScreen';
import { type DbUserAccount } from '../services/api';

export type AccountRole = 'common' | 'artist';

interface MainAppShellProps {
  accountRole: AccountRole;
  currentUser?: DbUserAccount | null;
  isGuest: boolean;
  isDarkTheme: boolean;
  onToggleDarkTheme: (enabled: boolean) => void;
  onLogout: () => void;
}

export function MainAppShell({
  accountRole,
  currentUser,
  isGuest,
  isDarkTheme,
  onToggleDarkTheme,
  onLogout
}: MainAppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [selectedArtwork, setSelectedArtwork] =
    useState<ArtworkCardItem | null>(null);
  const [isViewingArtistOwner, setIsViewingArtistOwner] =
    useState<boolean>(false);
  const [activePost24, setActivePost24] = useState<Post24Data | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const currentUserName =
    accountRole === 'artist' ? 'João Ferreira' : 'Letícia Lima Soares';

  const handlePublishPost24 = (title: string, body: string): void => {
    setActivePost24({
      title,
      body,
      createdAtLabel: '29/11/2026',
      likes: 0,
      dislikes: 0,
      userReaction: null,
      comments: []
    });
  };

  if (selectedArtwork) {
    return (
      <ArtworkDetailScreen
        artwork={selectedArtwork}
        isDarkTheme={isDarkTheme}
        onBack={() => setSelectedArtwork(null)}
        onOpenOwnerProfile={() => {
          setSelectedArtwork(null);
          setIsViewingArtistOwner(true);
        }}
      />
    );
  }

  const renderTabContent = () => {
    if (isViewingArtistOwner) {
      return (
        <ArtistProfileScreen
          isDarkTheme={isDarkTheme}
          isOwnerView={accountRole === 'artist'}
          currentUserName={currentUserName}
          activePost24={activePost24}
          onPublishPost24={handlePublishPost24}
          onUpdatePost24={setActivePost24}
          onLogout={onLogout}
          onBackFromVisitor={() => setIsViewingArtistOwner(false)}
          onSelectArtwork={setSelectedArtwork}
        />
      );
    }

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
            onSelectArtwork={setSelectedArtwork}
          />
        );

      case 'profile':
        return accountRole === 'artist' ? (
          <ArtistProfileScreen
            isDarkTheme={isDarkTheme}
            isOwnerView={true}
            currentUserName={currentUserName}
            activePost24={activePost24}
            onPublishPost24={handlePublishPost24}
            onUpdatePost24={setActivePost24}
            onLogout={onLogout}
            onSelectArtwork={setSelectedArtwork}
          />
        ) : (
          <ProfileScreen
            currentUser={currentUser}
            isGuest={isGuest}
            isDarkTheme={isDarkTheme}
            onLogout={onLogout}
            onSelectArtwork={setSelectedArtwork}
          />
        );

      case 'settings':
        return (
          <SettingsScreen
            accountRole={accountRole}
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
        onSelectTab={(tab) => {
          setIsViewingArtistOwner(false);
          setActiveTab(tab);
        }}
      />
    </div>
  );
}