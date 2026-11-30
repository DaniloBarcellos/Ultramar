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
  onUserUpdated?: (updatedUser: DbUserAccount) => void;
  isGuest: boolean;
  isDarkTheme: boolean;
  onToggleDarkTheme: (enabled: boolean) => void;
  onLogout: () => void;
}

export function MainAppShell({
  accountRole,
  currentUser,
  onUserUpdated,
  isGuest,
  isDarkTheme,
  onToggleDarkTheme,
  onLogout
}: MainAppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [selectedArtwork, setSelectedArtwork] =
    useState<ArtworkCardItem | null>(null);
  const [viewedArtist, setViewedArtist] = useState<DbUserAccount | null>(null);
  const [isViewingArtworkOwner, setIsViewingArtworkOwner] =
    useState<boolean>(false);
  const [activePost24, setActivePost24] = useState<Post24Data | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const currentUserName =
    currentUser?.name ||
    (accountRole === 'artist' ? 'João Ferreira' : 'Letícia Lima Soares');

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

  const handleSelectArtistFromDiscover = (artist: DbUserAccount): void => {
    if (currentUser && artist.user_id === currentUser.user_id) {
      setViewedArtist(null);
      setIsViewingArtworkOwner(false);
      setActiveTab('profile');
    } else {
      setIsViewingArtworkOwner(false);
      setViewedArtist(artist);
    }
  };

  if (selectedArtwork) {
    return (
      <ArtworkDetailScreen
        artwork={selectedArtwork}
        isDarkTheme={isDarkTheme}
        onBack={() => setSelectedArtwork(null)}
        onOpenOwnerProfile={() => {
          setSelectedArtwork(null);
          setIsViewingArtworkOwner(true);
        }}
      />
    );
  }

  const renderTabContent = () => {
    if (viewedArtist) {
      return (
        <ArtistProfileScreen
          currentUser={viewedArtist}
          isDarkTheme={isDarkTheme}
          isOwnerView={false}
          currentUserName={viewedArtist.name}
          activePost24={activePost24}
          onPublishPost24={handlePublishPost24}
          onUpdatePost24={setActivePost24}
          onLogout={onLogout}
          onBackFromVisitor={() => setViewedArtist(null)}
          onSelectArtwork={setSelectedArtwork}
          loggedInUser={currentUser}
        />
      );
    }

    if (isViewingArtworkOwner) {
      return (
        <ArtistProfileScreen
          currentUser={currentUser}
          isDarkTheme={isDarkTheme}
          isOwnerView={accountRole === 'artist'}
          currentUserName={currentUserName}
          activePost24={activePost24}
          onPublishPost24={handlePublishPost24}
          onUpdatePost24={setActivePost24}
          onLogout={onLogout}
          onBackFromVisitor={() => setIsViewingArtworkOwner(false)}
          onSelectArtwork={setSelectedArtwork}
          loggedInUser={currentUser}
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
            onSelectArtist={handleSelectArtistFromDiscover}
          />
        );

      case 'profile':
        return accountRole === 'artist' ? (
          <ArtistProfileScreen
            currentUser={currentUser}
            onUserUpdated={onUserUpdated}
            isDarkTheme={isDarkTheme}
            isOwnerView={true}
            currentUserName={currentUserName}
            activePost24={activePost24}
            onPublishPost24={handlePublishPost24}
            onUpdatePost24={setActivePost24}
            onLogout={onLogout}
            onSelectArtwork={setSelectedArtwork}
            loggedInUser={currentUser}
          />
        ) : (
          <ProfileScreen
            currentUser={currentUser}
            onUserUpdated={onUserUpdated}
            isGuest={isGuest}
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
          setViewedArtist(null);
          setIsViewingArtworkOwner(false);
          setActiveTab(tab);
        }}
      />
    </div>
  );
}