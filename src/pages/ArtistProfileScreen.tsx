import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import { AvatarUploadModal } from '../components/AvatarUploadModal';
import { LogoutConfirmModal } from '../components/LogoutConfirmModal';
import {
  ARTIST_COLLECTIONS,
  ARTIST_RECENT_WORKS,
  ARTIST_TOP_RATED
} from '../data/artist-profile-mock';
import { Post24Screen, type Post24Data } from './Post24Screen';
import { ArtistAnalyticsScreen } from './ArtistAnalyticsScreen';

type ArtistSubPage = 'none' | 'analytics' | 'new-artwork' | 'post-24';

interface ArtistProfileScreenProps {
  isDarkTheme: boolean;
  isOwnerView?: boolean;
  currentUserName: string;
  activePost24: Post24Data | null;
  onPublishPost24: (title: string, body: string) => void;
  onUpdatePost24: (updatedPost: Post24Data) => void;
  onLogout: () => void;
  onBackFromVisitor?: () => void;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
}

const MAX_NAME_LENGTH = 16;
const MAX_BIO_LENGTH = 100;
const MEDAL_COLORS: readonly string[] = ['#F59E0B', '#9CA3AF', '#B45309'];

export function ArtistProfileScreen({
  isDarkTheme,
  isOwnerView = true,
  currentUserName,
  activePost24,
  onPublishPost24,
  onUpdatePost24,
  onLogout,
  onBackFromVisitor,
  onSelectArtwork
}: ArtistProfileScreenProps) {
  const [artistName, setArtistName] = useState<string>('João Ferreira');
  const [draftName, setDraftName] = useState<string>('João Ferreira');
  const [isEditingName, setIsEditingName] = useState<boolean>(false);

  const [bio, setBio] = useState<string>(
    'descrição com limite de 100 caracteres'
  );
  const [draftBio, setDraftBio] = useState<string>(
    'descrição com limite de 100 caracteres'
  );
  const [isEditingBio, setIsEditingBio] = useState<boolean>(false);

  const [followersCount, setFollowersCount] = useState<number>(1502);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState<boolean>(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const [isCollectionsFilterOpen, setIsCollectionsFilterOpen] =
    useState<boolean>(false);
  const [isRecentFilterOpen, setIsRecentFilterOpen] = useState<boolean>(false);
  const [activeSubPage, setActiveSubPage] = useState<ArtistSubPage>('none');

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const bioInputRef = useRef<HTMLTextAreaElement | null>(null);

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

  const handleConfirmNameEdit = (): void => {
    const trimmed = draftName.trim().slice(0, MAX_NAME_LENGTH);
    if (trimmed.length > 0) {
      setArtistName(trimmed);
    } else {
      setDraftName(artistName);
    }
    setIsEditingName(false);
  };

  const handleNameKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      handleConfirmNameEdit();
    } else if (event.key === 'Escape') {
      setDraftName(artistName);
      setIsEditingName(false);
    }
  };

  const handleConfirmBioEdit = (): void => {
    const trimmed = draftBio.trim().slice(0, MAX_BIO_LENGTH);
    setBio(
      trimmed.length > 0 ? trimmed : 'descrição com limite de 100 caracteres'
    );
    setIsEditingBio(false);
  };

  const handleToggleFollow = (): void => {
    setIsFollowing((prev) => {
      const next = !prev;
      setFollowersCount((count) => (next ? count + 1 : count - 1));
      return next;
    });
  };

  if (activeSubPage === 'post-24') {
    return (
      <Post24Screen
        isArtistOwner={isOwnerView}
        isDarkTheme={isDarkTheme}
        currentUserName={currentUserName}
        post={activePost24}
        onPublishPost={onPublishPost24}
        onUpdatePost={onUpdatePost24}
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

  if (activeSubPage === 'new-artwork') {
    return (
      <div className="flex-1 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSubPage('none')}
            aria-label="Voltar ao perfil do artista"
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
          <h1 className="text-lg font-bold text-[#4273B8]">Nova Arte</h1>
        </div>
        <p className="text-xs opacity-75">
          Conteúdo da tela Nova Arte será implementado em breve.
        </p>
      </div>
    );
  }

  const renderArtistCard = (
    item: ArtworkCardItem,
    medalColorHex?: string,
    isHorizontalCarousel = true
  ) => {
    const formattedRating =
      item.rating !== undefined
        ? Number.isInteger(item.rating)
          ? String(item.rating)
          : item.rating.toFixed(1)
        : '4.5';

    return (
      <div
        key={item.id}
        style={{ backgroundColor: item.colorHex }}
        className={`relative ${
          isHorizontalCarousel
            ? 'w-[96px] h-[126px] shrink-0'
            : 'w-full h-[126px]'
        } rounded-xl border border-[#E9E8FF]/20 overflow-hidden shadow-sm`}
      >
        <button
          type="button"
          onClick={() => onSelectArtwork(item)}
          aria-label={item.title ?? item.id}
          className="absolute inset-0 w-full h-full cursor-pointer"
        />

        <span
          style={{
            WebkitTextStroke: '0.8px #000000'
          }}
          className="pointer-events-none absolute top-2 left-2.5 text-white text-xs font-extrabold leading-none drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)]"
        >
          {formattedRating}
        </span>

        {medalColorHex && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2"
          >
            <svg
              viewBox="0 0 24 24"
              fill={medalColorHex}
              stroke="#1A1A1A"
              strokeWidth={1.3}
              className="w-5 h-5 drop-shadow"
            >
              <circle cx="12" cy="8" r="6" />
              <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
            </svg>
          </span>
        )}

        {isOwnerView && (
          <button
            type="button"
            onClick={() => onSelectArtwork(item)}
            aria-label={`Editar ${item.title ?? item.id}`}
            className="absolute bottom-2 right-2 z-10 w-6 h-6 rounded-full bg-[#1A1A1A]/75 border border-[#467DD1] flex items-center justify-center text-[#467DD1] hover:bg-[#1A1A1A] cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3 h-3"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
        )}
      </div>
    );
  };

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
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt="Foto do artista"
                className="w-full h-full object-cover object-center"
              />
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
              onBlur={handleConfirmNameEdit}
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
              onBlur={handleConfirmBioEdit}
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
              {followersCount}
            </span>

            <button
              type="button"
              onClick={handleToggleFollow}
              className={`px-4 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                isFollowing
                  ? 'bg-[#4273B8] border-[#4273B8] text-[#E9E8FF]'
                  : 'border-[#467DD1] text-[#4273B8] hover:bg-[#467DD1]/15'
              }`}
            >
              {isFollowing ? 'Seguindo' : 'Seguir'}
            </button>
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

      <section className="space-y-2">
        <div className="relative flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4273B8]">Coleções</h2>

          <button
            type="button"
            onClick={() => setIsCollectionsFilterOpen((prev) => !prev)}
            aria-label="Filtrar Coleções"
            aria-expanded={isCollectionsFilterOpen}
            className="p-1.5 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#467DD1] flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
          </button>

          {isCollectionsFilterOpen && (
            <div
              className={`absolute right-0 top-8 z-30 w-44 rounded-2xl border p-3 shadow-xl text-xs ${
                isDarkTheme
                  ? 'bg-[#242426] border-[#E9E8FF]/20 text-[#E9E8FF]/70'
                  : 'bg-[#FFFFFF] border-[#1A1A1A]/20 text-[#1A1A1A]/70'
              }`}
            >
              Nenhuma classificação disponível ainda.
            </div>
          )}
        </div>

        <div className="-mr-5 pr-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {ARTIST_COLLECTIONS.map((item) => renderArtistCard(item))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-[#4273B8]">
          Mais bem avaliados
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {ARTIST_TOP_RATED.map((item, index) =>
            renderArtistCard(item, MEDAL_COLORS[index], false)
          )}
        </div>
      </section>

      <section className="space-y-2">
        <div className="relative flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4273B8]">Mais recentes</h2>

          <button
            type="button"
            onClick={() => setIsRecentFilterOpen((prev) => !prev)}
            aria-label="Filtrar Mais recentes"
            aria-expanded={isRecentFilterOpen}
            className="p-1.5 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#467DD1] flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
          </button>

          {isRecentFilterOpen && (
            <div
              className={`absolute right-0 top-8 z-30 w-44 rounded-2xl border p-3 shadow-xl text-xs ${
                isDarkTheme
                  ? 'bg-[#242426] border-[#E9E8FF]/20 text-[#E9E8FF]/70'
                  : 'bg-[#FFFFFF] border-[#1A1A1A]/20 text-[#1A1A1A]/70'
              }`}
            >
              Nenhuma classificação disponível ainda.
            </div>
          )}
        </div>

        <div className="-mr-5 pr-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {ARTIST_RECENT_WORKS.map((item) => renderArtistCard(item))}
        </div>
      </section>

      <AvatarUploadModal
        isOpen={isAvatarModalOpen}
        isDarkTheme={isDarkTheme}
        currentAvatarUrl={avatarUrl}
        onClose={() => setIsAvatarModalOpen(false)}
        onConfirmAvatar={setAvatarUrl}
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