import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import { ArtistShowcaseSection } from '../components/ArtistShowcaseSection';
import { AvatarUploadModal } from '../components/AvatarUploadModal';
import { LogoutConfirmModal } from '../components/LogoutConfirmModal';
import {
  ARTIST_COLLECTIONS,
  ARTIST_RECENT_WORKS,
} from '../data/artist-profile-mock';
import { fetchArtistArtworks, type ApiArtwork } from '../services/artworks';
import { fetchFollowStatus, toggleFollowUser, updateUserProfile, type DbUserAccount } from '../services/api';
import { ArtistAnalyticsScreen } from './ArtistAnalyticsScreen';
import { NewArtworkScreen } from './NewArtworkScreen';
import { Post24Screen, type Post24Data } from './Post24Screen';

type ArtistSubPage = 'none' | 'analytics' | 'new-artwork' | 'post-24';

interface ArtistProfileScreenProps {
  currentUser?: DbUserAccount | null;
  loggedInUser?: DbUserAccount | null;
  onUserUpdated?: (updatedUser: DbUserAccount) => void;
  isDarkTheme: boolean;
  isOwnerView?: boolean;
  currentUserName: string;
  activePost24?: Post24Data | null;
  onPublishPost24?: (title: string, body: string) => void;
  onUpdatePost24?: (updatedPost: Post24Data) => void;
  onLogout: () => void;
  onBackFromVisitor?: () => void;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
}

const MAX_NAME_LENGTH = 24;
const MAX_BIO_LENGTH = 100;
const DEFAULT_BIO = 'descrição com limite de 100 caracteres';
const MAX_TOP_RATED = 3;
const MEDAL_COLORS: readonly string[] = ['#F59E0B', '#9CA3AF', '#B45309'];

export function ArtistProfileScreen({
  currentUser,
  loggedInUser,
  onUserUpdated,
  isDarkTheme,
  isOwnerView = true,
  currentUserName,
  onLogout,
  onBackFromVisitor,
  onSelectArtwork,
}: ArtistProfileScreenProps) {
  const resolvedName = currentUser?.name || currentUserName;

  const [artistName, setArtistName] = useState<string>(resolvedName);
  const [draftName, setDraftName] = useState<string>(resolvedName);
  const [isEditingName, setIsEditingName] = useState<boolean>(false);

  const [bio, setBio] = useState<string>(currentUser?.bio || DEFAULT_BIO);
  const [draftBio, setDraftBio] = useState<string>(
    currentUser?.bio || DEFAULT_BIO
  );
  const [isEditingBio, setIsEditingBio] = useState<boolean>(false);

  const [followersCount, setFollowersCount] = useState<number>(
    currentUser?.stats_summary?.followers ?? 0
  );
  const [isFollowing, setIsFollowing] = useState<boolean>(false);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    currentUser?.avatar_url || null
  );
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState<boolean>(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const [activeSubPage, setActiveSubPage] = useState<ArtistSubPage>('none');

  const artistId = currentUser?.user_id;
  const [loadedWorks, setLoadedWorks] = useState<{
    artistId: string;
    items: ApiArtwork[];
  } | null>(null);
  const [worksVersion, setWorksVersion] = useState<number>(0);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const bioInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const nextName = currentUser?.name || currentUserName;
    const nextBio = currentUser?.bio || DEFAULT_BIO;
    setArtistName(nextName);
    setDraftName(nextName);
    setBio(nextBio);
    setDraftBio(nextBio);
    setAvatarUrl(currentUser?.avatar_url || null);
    setFollowersCount(currentUser?.stats_summary?.followers ?? 0);
  }, [currentUser, currentUserName]);

  useEffect(() => {
  if (
    isOwnerView ||
    !loggedInUser?.user_id ||
    !currentUser?.user_id ||
    loggedInUser.user_id === currentUser.user_id
  ) {
    return;
  }

  fetchFollowStatus(loggedInUser.user_id, currentUser.user_id)
    .then((status) => {
      setIsFollowing(status.isFollowing);
      setFollowersCount(status.followersCount);
    })
    .catch((err) => console.error(err));
    }, [isOwnerView, loggedInUser?.user_id, currentUser?.user_id]);

  useEffect(() => {
    if (!artistId) return;
    let isCurrent = true;

    fetchArtistArtworks(artistId)
      .then((items) => {
        if (isCurrent) setLoadedWorks({ artistId, items });
      })
      .catch((err) => console.error('Erro ao carregar obras:', err));

    return () => {
      isCurrent = false;
    };
  }, [artistId, worksVersion]);

  const hasLoadedWorks = loadedWorks?.artistId === artistId;
  const artistWorks = (hasLoadedWorks && loadedWorks?.items) || [];

  const toCard = (work: ApiArtwork): ArtworkCardItem => ({
    id: work.art_id,
    colorHex: '#4A4E69',
    title: work.title,
    rating: work.rating_avg,
    imageUrl: work.images[0],
    isBlurred: work.is_sensitive && (loggedInUser?.blur_content ?? true),
    details: {
      images: work.images,
      subtitle: [work.tag, ...work.categories].filter(Boolean).join(' · '),
      description: work.description,
      artistId: work.artist_id,
      artistName,
    },
  });

  // Os exemplos só entram quando já se sabe que o artista não tem obras.
  const recentWorks =
    hasLoadedWorks && artistWorks.length === 0
      ? ARTIST_RECENT_WORKS
      : artistWorks.map(toCard);

  // Empate na média: vence quem tem mais avaliações; depois, a mais recente.
  const topRatedWorks = artistWorks
    .filter((work) => work.rating_count > 0)
    .sort(
      (a, b) => b.rating_avg - a.rating_avg || b.rating_count - a.rating_count
    )
    .slice(0, MAX_TOP_RATED)
    .map(toCard);

  useEffect(() => {
    if (isEditingName) {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    }
  }, [isEditingName]);

  useEffect(() => {
    if (isEditingBio) {
      bioInputRef.current?.focus();
      bioInputRef.current?.select();
    }
  }, [isEditingBio]);

  const handleConfirmNameEdit = async (): Promise<void> => {
    const trimmed = draftName.trim().slice(0, MAX_NAME_LENGTH);
    setIsEditingName(false);

    if (trimmed.length === 0 || trimmed === artistName) {
      setDraftName(artistName);
      return;
    }

    setArtistName(trimmed);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          name: trimmed,
        });
        localStorage.setItem('ultramar_active_user', JSON.stringify(updated));
        onUserUpdated?.(updated);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleConfirmAvatar = async (newUrl: string | null): Promise<void> => {
    setAvatarUrl(newUrl);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          avatar_url: newUrl ?? '',
        });
        localStorage.setItem('ultramar_active_user', JSON.stringify(updated));
        onUserUpdated?.(updated);
      } catch (err) {
        setAvatarUrl(currentUser.avatar_url || null);
        console.error(err);
      }
    }
  };

  const handleNameKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      void handleConfirmNameEdit();
    } else if (event.key === 'Escape') {
      setDraftName(artistName);
      setIsEditingName(false);
    }
  };

  const handleConfirmBioEdit = async (): Promise<void> => {
    const trimmed = draftBio.trim().slice(0, MAX_BIO_LENGTH);
    const finalBio = trimmed.length > 0 ? trimmed : DEFAULT_BIO;
    setBio(finalBio);
    setIsEditingBio(false);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          bio: trimmed,
        });
        localStorage.setItem('ultramar_active_user', JSON.stringify(updated));
        onUserUpdated?.(updated);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleToggleFollow = async (): Promise<void> => {
  if (!loggedInUser?.user_id || !currentUser?.user_id) return;

  try {
    const result = await toggleFollowUser(
      loggedInUser.user_id,
      currentUser.user_id
    );
    setIsFollowing(result.isFollowing);
    setFollowersCount(result.followersCount);
  } catch (err) {
    console.error(err);
  }
  };  

  if (activeSubPage === 'post-24') {
    return (
      <Post24Screen
        artistId={currentUser?.user_id ?? ''}
        viewerUserId={loggedInUser?.user_id ?? currentUser?.user_id ?? 'guest'}
        viewerUserName={loggedInUser?.name ?? artistName}
        isArtistOwner={isOwnerView}
        isDarkTheme={isDarkTheme}
        onBack={() => setActiveSubPage('none')}
      />
    );
  }

  if (activeSubPage === 'analytics' && isOwnerView) {
    return (
      <ArtistAnalyticsScreen
        artistName={artistName}
        avatarUrl={avatarUrl}
        isDarkTheme={isDarkTheme}
        onBack={() => setActiveSubPage('none')}
      />
    );
  }

  if (activeSubPage === 'new-artwork' && isOwnerView) {
    return (
      <NewArtworkScreen
        artistId={currentUser?.user_id ?? ''}
        isDarkTheme={isDarkTheme}
        onBack={() => setActiveSubPage('none')}
        onSuccessPublish={() => {
          setWorksVersion((version) => version + 1);
          setActiveSubPage('none');
        }}
      />
    );
  }

  return (
    <div className="w-full flex flex-col gap-5 pb-4">
      <div className="flex items-center justify-between">
        {!isOwnerView && onBackFromVisitor ? (
          <button
            type="button"
            onClick={onBackFromVisitor}
            aria-label="Voltar"
            className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] flex items-center justify-center cursor-pointer"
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
        ) : (
          <span />
        )}

        {isOwnerView && (
          <button
            type="button"
            onClick={() => setIsLogoutModalOpen(true)}
            aria-label="Sair da conta"
            className="px-3.5 py-1 rounded-full bg-[#2B4F82] hover:bg-[#23416B] text-[#E9E8FF] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
          >
            <span>Sair da conta</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        )}
      </div>

      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-2.5">
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            disabled={!isOwnerView}
            onClick={() => setIsAvatarModalOpen(true)}
            aria-label="Foto do artista"
            className="w-20 h-20 rounded-full border-2 border-[#1A1A1A] bg-[#A7E8BD] overflow-hidden flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-default shadow-sm"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Foto do artista"
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <span className="text-xl font-bold text-[#1A1A1A]">
                {artistName.charAt(0).toUpperCase()}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubPage('post-24')}
            aria-label="Post 24h"
            className="mt-1 flex flex-col items-center gap-1 group cursor-pointer"
          >
            <span className="w-9 h-9 rounded-full border border-[#467DD1] group-hover:bg-[#467DD1]/15 text-[#467DD1] flex items-center justify-center text-lg font-bold leading-none transition-colors">
              +
            </span>
            <span className="text-[10px] font-medium text-[#4273B8]">
              Post 24h
            </span>
          </button>
        </div>

        <div className="flex flex-col items-center text-center pt-1 min-w-0">
          {isOwnerView && isEditingName ? (
            <input
              ref={nameInputRef}
              type="text"
              maxLength={MAX_NAME_LENGTH}
              value={draftName}
              onChange={(event) =>
                setDraftName(event.target.value.slice(0, MAX_NAME_LENGTH))
              }
              onBlur={() => void handleConfirmNameEdit()}
              onKeyDown={handleNameKeyDown}
              aria-label="Editar nome do artista"
              className={`w-full px-1.5 py-0.5 rounded border border-[#467DD1] text-base font-bold text-[#4273B8] text-center focus:outline-none ${
                isDarkTheme ? 'bg-[#242426]' : 'bg-[#FFFFFF]'
              }`}
            />
          ) : (
            <button
              type="button"
              disabled={!isOwnerView}
              onClick={() => {
                setDraftName(artistName);
                setIsEditingName(true);
              }}
              className="text-base font-bold text-[#4273B8] leading-tight hover:underline disabled:no-underline cursor-pointer disabled:cursor-default truncate max-w-full"
            >
              {artistName}
            </button>
          )}

          {isOwnerView && isEditingBio ? (
            <textarea
              ref={bioInputRef}
              rows={2}
              maxLength={MAX_BIO_LENGTH}
              value={draftBio}
              onChange={(event) =>
                setDraftBio(event.target.value.slice(0, MAX_BIO_LENGTH))
              }
              onBlur={() => void handleConfirmBioEdit()}
              aria-label="Editar bio do artista"
              className={`w-full mt-1 p-1.5 rounded border border-[#467DD1] text-[11px] leading-snug text-[#4273B8] text-center resize-none focus:outline-none ${
                isDarkTheme ? 'bg-[#242426]' : 'bg-[#FFFFFF]'
              }`}
            />
          ) : (
            <button
              type="button"
              disabled={!isOwnerView}
              onClick={() => {
                setDraftBio(bio);
                setIsEditingBio(true);
              }}
              className="mt-1 text-[11px] leading-snug text-[#4273B8]/90 hover:text-[#467DD1] break-words cursor-pointer disabled:cursor-default"
            >
              {bio}
            </button>
          )}

          <div className="mt-2.5 flex flex-col items-center gap-1">
            <span className="text-xs font-bold text-[#4273B8]">
              {followersCount.toLocaleString('pt-BR')} seguidores
            </span>

            {!isOwnerView && (
              <button
                type="button"
                onClick={() => void handleToggleFollow()}
                className={`px-4 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                  isFollowing
                    ? 'bg-[#4273B8] border-[#4273B8] text-[#E9E8FF]'
                    : 'border-[#467DD1] text-[#4273B8] hover:bg-[#467DD1]/15'
                }`}
              >
                {isFollowing ? 'Seguindo' : 'Seguir'}
              </button>
            )}
          </div>
        </div>

        {isOwnerView ? (
          <div className="flex flex-col items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setActiveSubPage('new-artwork')}
              aria-label="Nova Arte"
              className="flex flex-col items-center gap-1 group cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-[#4273B8] group-hover:bg-[#36619E] text-[#E9E8FF] flex items-center justify-center text-lg font-bold leading-none transition-transform active:scale-95 shadow-sm">
                +
              </span>
              <span className="text-[10px] font-medium text-[#4273B8]">
                Nova Arte
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubPage('analytics')}
              aria-label="Analytics"
              className="flex flex-col items-center gap-1 group cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] group-hover:bg-[#467DD1]/15 flex items-center justify-center transition-colors">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  <path d="M12 7l3 3-4.5 4.5H7.5v-3L12 7z" />
                </svg>
              </span>
              <span className="text-[10px] font-medium text-[#4273B8]">
                Analytics
              </span>
            </button>
          </div>
        ) : (
          <div className="w-9" />
        )}
      </div>

      <ArtistShowcaseSection
        title="Coleções"
        items={ARTIST_COLLECTIONS}
        isDarkTheme={isDarkTheme}
        isOwnerView={isOwnerView}
        hasFilter={true}
        layout="carousel"
        onSelectArtwork={onSelectArtwork}
      />

      {topRatedWorks.length > 0 && (
        <ArtistShowcaseSection
          title="Mais bem avaliados"
          items={topRatedWorks}
          isDarkTheme={isDarkTheme}
          isOwnerView={isOwnerView}
          layout="grid"
          medalColors={MEDAL_COLORS}
          onSelectArtwork={onSelectArtwork}
        />
      )}

      <ArtistShowcaseSection
        title="Mais recentes"
        items={recentWorks}
        isDarkTheme={isDarkTheme}
        isOwnerView={isOwnerView}
        hasFilter={true}
        layout="carousel"
        onSelectArtwork={onSelectArtwork}
      />

      <AvatarUploadModal
        isOpen={isAvatarModalOpen}
        isDarkTheme={isDarkTheme}
        currentAvatarUrl={avatarUrl}
        onClose={() => setIsAvatarModalOpen(false)}
        onConfirmAvatar={(url) => void handleConfirmAvatar(url)}
      />

      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        isDarkTheme={isDarkTheme}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirmLogout={onLogout}
      />
    </div>
  );
}