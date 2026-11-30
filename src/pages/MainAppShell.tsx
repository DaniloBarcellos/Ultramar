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

interface MainAppShellProps {
  currentUser: DbUserAccount | null;
  isDarkTheme: boolean;
  onToggleDarkTheme: (enabled: boolean) => void;
  onUserUpdated: (user: DbUserAccount) => void;
  onGoogleLogin: () => void;
  onLogout: () => void;
}

export function MainAppShell({
  currentUser,
  isDarkTheme,
  onToggleDarkTheme,
  onUserUpdated,
  onGoogleLogin,
  onLogout
}: MainAppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [selectedArtwork, setSelectedArtwork] =
    useState<ArtworkCardItem | null>(null);
  const [viewedArtistId, setViewedArtistId] = useState<string | null>(null);
  const [activePost24, setActivePost24] = useState<Post24Data | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const currentUserName = currentUser?.name ?? 'Visitante';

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
        userId={currentUser?.user_id ?? null}
        isDarkTheme={isDarkTheme}
        onBack={() => setSelectedArtwork(null)}
        onOpenOwnerProfile={() => {
          setViewedArtistId(selectedArtwork.ownerId);
          setSelectedArtwork(null);
        }}
      />
    );
  }

  const renderTabContent = () => {
    if (viewedArtistId && viewedArtistId !== currentUser?.user_id) {
      return (
        <ArtistProfileScreen
          key={viewedArtistId}
          artistId={viewedArtistId}
          userId={currentUser?.user_id ?? null}
          isDarkTheme={isDarkTheme}
          isOwnerView={false}
          currentUserName={currentUserName}
          activePost24={null}
          onPublishPost24={handlePublishPost24}
          onUpdatePost24={setActivePost24}
          onLogout={onLogout}
          onBackFromVisitor={() => setViewedArtistId(null)}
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
            onSelectArtist={setViewedArtistId}
          />
        );

      case 'profile':
        if (!currentUser) {
          return (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <p className="text-sm text-[#4273B8]">
                Entre para ter um perfil, favoritar e avaliar artes.
              </p>
              <button
                type="button"
                onClick={onGoogleLogin}
                className="w-full py-3 px-4 rounded-2xl bg-[#4273B8] hover:bg-[#36619E] text-[#E9E8FF] text-sm font-medium cursor-pointer"
              >
                Login com Google
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="text-xs text-[#4273B8] underline cursor-pointer"
              >
                Voltar ao início
              </button>
            </div>
          );
        }

        return currentUser.account_type === 2 ? (
          <ArtistProfileScreen
            artistId={currentUser.user_id}
            userId={currentUser.user_id}
            account={currentUser}
            onUserUpdated={onUserUpdated}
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
            onUserUpdated={onUserUpdated}
            isDarkTheme={isDarkTheme}
            onLogout={onLogout}
            onSelectArtwork={setSelectedArtwork}
          />
        );

      case 'settings':
        return (
          <SettingsScreen
            currentUser={currentUser}
            onUserUpdated={onUserUpdated}
            isDarkTheme={isDarkTheme}
            onToggleDarkTheme={onToggleDarkTheme}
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
          setViewedArtistId(null);
          setActiveTab(tab);
        }}
      />
    </div>
  );
}