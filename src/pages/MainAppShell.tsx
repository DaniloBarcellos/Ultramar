import { useEffect, useRef, useState } from 'react';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import { ArtworkCarouselRow } from '../components/ArtworkCarouselRow';
import { BottomNavBar, type AppTab } from '../components/BottomNavBar';
import { ArtistProfileScreen } from './ArtistProfileScreen';
import { ArtworkDetailScreen } from './ArtworkDetailScreen';
import { DiscoverScreen } from './DiscoverScreen';
import { ProfileScreen } from './ProfileScreen';
import { SettingsScreen } from './SettingsScreen';
import {
  fetchFollowingFeed,
  fetchUser,
  type DbUserAccount,
  type FollowedArtistFeedSection,
} from '../services/api';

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
  onLogout,
}: MainAppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [selectedArtwork, setSelectedArtwork] =
    useState<ArtworkCardItem | null>(null);
  const [viewedArtist, setViewedArtist] = useState<DbUserAccount | null>(null);
  const [isViewingArtworkOwner, setIsViewingArtworkOwner] =
    useState<boolean>(false);

  const [feedSections, setFeedSections] = useState<FollowedArtistFeedSection[]>(
    []
  );
  const [isLoadingFeed, setIsLoadingFeed] = useState<boolean>(false);

  const mainScrollRef = useRef<HTMLElement | null>(null);

  const currentUserName =
    currentUser?.name ||
    (accountRole === 'artist' ? 'João Ferreira' : 'Letícia Lima Soares');

  const shouldBlurSensitive = currentUser?.blur_content ?? true;

  // Atualiza o feed de artistas seguidos sempre que a Home estiver visível
  useEffect(() => {
    if (activeTab !== 'feed' || viewedArtist || isViewingArtworkOwner) {
      return;
    }

    if (!currentUser?.user_id) {
      setFeedSections([]);
      return;
    }

    let isActive = true;
    setIsLoadingFeed(true);

    fetchFollowingFeed(currentUser.user_id)
      .then((sections) => {
        if (isActive) setFeedSections(sections);
      })
      .catch((err) => {
        console.error('Erro ao carregar feed:', err);
        if (isActive) setFeedSections([]);
      })
      .finally(() => {
        if (isActive) setIsLoadingFeed(false);
      });

    return () => {
      isActive = false;
    };
  }, [activeTab, viewedArtist, isViewingArtworkOwner, currentUser?.user_id]);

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

  const handleOpenArtworkOwner = async (): Promise<void> => {
    // As obras de exemplo não têm dono.
    const ownerId = selectedArtwork?.details?.artistId;
    if (!ownerId) return;

    try {
      const owner =
        currentUser?.user_id === ownerId
          ? currentUser
          : await fetchUser(ownerId);
      setSelectedArtwork(null);
      handleSelectArtistFromDiscover(owner);
    } catch (err) {
      console.error('Erro ao abrir o perfil do artista:', err);
    }
  };

  if (selectedArtwork) {
    return (
      <ArtworkDetailScreen
        artwork={selectedArtwork}
        currentUserId={currentUser?.user_id}
        isDarkTheme={isDarkTheme}
        onBack={() => setSelectedArtwork(null)}
        onOpenOwnerProfile={() => void handleOpenArtworkOwner()}
      />
    );
  }

  const renderTabContent = () => {
    if (viewedArtist) {
      return (
        <ArtistProfileScreen
          currentUser={viewedArtist}
          loggedInUser={currentUser}
          isDarkTheme={isDarkTheme}
          isOwnerView={false}
          currentUserName={viewedArtist.name}
          onLogout={onLogout}
          onBackFromVisitor={() => setViewedArtist(null)}
          onSelectArtwork={setSelectedArtwork}
        />
      );
    }

    if (isViewingArtworkOwner) {
      return (
        <ArtistProfileScreen
          currentUser={currentUser}
          loggedInUser={currentUser}
          isDarkTheme={isDarkTheme}
          isOwnerView={accountRole === 'artist'}
          currentUserName={currentUserName}
          onLogout={onLogout}
          onBackFromVisitor={() => setIsViewingArtworkOwner(false)}
          onSelectArtwork={setSelectedArtwork}
        />
      );
    }

    switch (activeTab) {
      case 'feed':
        if (isLoadingFeed && feedSections.length === 0) {
          return (
            <div className="flex-1 flex flex-col">
              <p className="text-xs text-[#4273B8]/70">
                Carregando atualizações dos artistas seguidos...
              </p>
            </div>
          );
        }

        if (feedSections.length === 0) {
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
        }

        return (
          <div className="w-full flex flex-col gap-5 pb-4">
            {feedSections.map((section) => {
              const items: ArtworkCardItem[] = section.artworks
                .slice(0, 5)
                .map((art) => ({
                  ...art,
                  isBlurred: Boolean(art.isBlurred) && shouldBlurSensitive,
                }));

              return (
                <ArtworkCarouselRow
                  key={section.artist.user_id}
                  title={section.artist.name}
                  items={items}
                  onTitleClick={() => setViewedArtist(section.artist)}
                  onSelectCard={setSelectedArtwork}
                  emptyMessage="Este artista ainda não publicou artes."
                />
              );
            })}
          </div>
        );

      case 'discover':
        return (
          <DiscoverScreen
            scrollContainerRef={mainScrollRef}
            blurContent={shouldBlurSensitive}
            onSelectArtwork={setSelectedArtwork}
            onSelectArtist={handleSelectArtistFromDiscover}
          />
        );

      case 'profile':
        return accountRole === 'artist' ? (
          <ArtistProfileScreen
            currentUser={currentUser}
            loggedInUser={currentUser}
            onUserUpdated={onUserUpdated}
            isDarkTheme={isDarkTheme}
            isOwnerView={true}
            currentUserName={currentUserName}
            onLogout={onLogout}
            onSelectArtwork={setSelectedArtwork}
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