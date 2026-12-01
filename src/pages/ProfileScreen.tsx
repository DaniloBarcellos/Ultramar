import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AvatarUploadModal } from '../components/AvatarUploadModal';
import { LogoutConfirmModal } from '../components/LogoutConfirmModal';
import type { ArtworkCardItem } from '../components/ArtworkCard';
import {
  fetchUserFavorites,
  updateUserProfile,
  type DbUserAccount,
} from '../services/api';

type ProfileSubTab = 'favorites' | 'achievements';

interface MedalConfig {
  id: string;
  label: string;
  borderColorHex: string;
}

const ACHIEVEMENTS_CATALOG: Record<string, MedalConfig> = {
  explorer_bronze: {
    id: 'explorer_bronze',
    label: 'Explorador Bronze',
    borderColorHex: '#CD7F32',
  },
  first_favorite: {
    id: 'first_favorite',
    label: 'Primeiro Favorito',
    borderColorHex: '#E05A97',
  },
  art_patron: {
    id: 'art_patron',
    label: 'Mecenas da Arte',
    borderColorHex: '#F4C430',
  },
  verified_creator: {
    id: 'verified_creator',
    label: 'Artista Verificado',
    borderColorHex: '#38BDF8',
  },
  rising_star: {
    id: 'rising_star',
    label: 'Estrela em Ascensão',
    borderColorHex: '#A855F7',
  },
  master_illustrator: {
    id: 'master_illustrator',
    label: 'Mestre Ilustrador',
    borderColorHex: '#10B981',
  },
  first_login: {
    id: 'first_login',
    label: 'Primeiro Acesso',
    borderColorHex: '#467DD1',
  },
};

interface ProfileScreenProps {
  currentUser?: DbUserAccount | null;
  onUserUpdated?: (updatedUser: DbUserAccount) => void;
  isGuest: boolean;
  isDarkTheme: boolean;
  onLogout: () => void;
  onSelectArtwork: (artwork: ArtworkCardItem) => void;
}

export function ProfileScreen({
  currentUser,
  onUserUpdated,
  isGuest,
  isDarkTheme,
  onLogout,
  onSelectArtwork,
}: ProfileScreenProps) {
  const [activeSubTab, setActiveSubTab] = useState<ProfileSubTab>('favorites');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    currentUser?.avatar_url || null
  );
  const [selectedMedalId, setSelectedMedalId] = useState<string | null>(null);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState<boolean>(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState<boolean>(false);

  const [favoriteCards, setFavoriteCards] = useState<ArtworkCardItem[]>([]);
  const [categoriesByArtId, setCategoriesByArtId] = useState<
    Record<string, string[]>
  >({});
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState<boolean>(false);

  const initialName = currentUser?.name || 'Nome completo';
  const [displayName, setDisplayName] = useState<string>(initialName);
  const [draftName, setDraftName] = useState<string>(initialName);
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(currentUser?.name || 'Nome completo');
    setDraftName(currentUser?.name || 'Nome completo');
    setAvatarUrl(currentUser?.avatar_url || null);
    setSelectedMedalId(null);

    if (!currentUser?.user_id) {
      setFavoriteCards([]);
      return;
    }

    setIsLoadingFavorites(true);
    fetchUserFavorites(currentUser.user_id)
      .then((artworks) => {
        const mapped: ArtworkCardItem[] = artworks.map((art: any) => ({
          id: art.art_id,
          title: art.title,
          colorHex: '#2A2D34',
          rating: art.rating_avg,
          imageUrl: art.images[0],
          isBlurred: art.is_sensitive && currentUser.blur_content,
          details: {
            images: art.images,
            subtitle: [art.tag, ...art.categories].filter(Boolean).join(' · '),
            description: art.description,
            artistId: art.artist_id,
            artistName: art.artist_name,
          },
        }));
        setFavoriteCards(mapped);
        setCategoriesByArtId(
          Object.fromEntries(
            artworks.map((art) => [art.art_id, art.categories])
          )
        );
      })
      .catch(() => setFavoriteCards([]))
      .finally(() => setIsLoadingFavorites(false));
  }, [currentUser]);

  // Só as categorias que existem entre as obras favoritadas.
  const categoryOptions = [
    ...new Set(favoriteCards.flatMap((card) => categoriesByArtId[card.id] ?? [])),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const activeCategory =
    selectedCategory && categoryOptions.includes(selectedCategory)
      ? selectedCategory
      : null;

  const visibleFavorites = activeCategory
    ? favoriteCards.filter((card) =>
        categoriesByArtId[card.id]?.includes(activeCategory)
      )
    : favoriteCards;

  const achievementsList = Array.isArray(currentUser?.achievements)
    ? currentUser.achievements
    : [];

  const userMedals: MedalConfig[] = achievementsList.map(
    (achievementKey) =>
      ACHIEVEMENTS_CATALOG[achievementKey] ?? {
        id: String(achievementKey),
        label: String(achievementKey).replace(/_/g, ' '),
        borderColorHex: '#467DD1',
      }
  );

  const activeMedal = userMedals.find((medal) => medal.id === selectedMedalId);

  useEffect(() => {
    if (isEditingName) {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    }
  }, [isEditingName]);

  const handleStartNameEdit = (): void => {
    setDraftName(displayName);
    setIsEditingName(true);
  };

  const handleConfirmNameEdit = async (): Promise<void> => {
    const trimmedName = draftName.trim().slice(0, 24);
    setIsEditingName(false);

    if (trimmedName.length === 0 || trimmedName === displayName) {
      setDraftName(displayName);
      return;
    }

    setDisplayName(trimmedName);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          name: trimmedName,
        });
        localStorage.setItem('ultramar_active_user', JSON.stringify(updated));
        onUserUpdated?.(updated);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleConfirmAvatar = async (newAvatarUrl: string | null): Promise<void> => {
    setAvatarUrl(newAvatarUrl);

    if (currentUser?.user_id) {
      try {
        const updated = await updateUserProfile(currentUser.user_id, {
          avatar_url: newAvatarUrl ?? '',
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
      setDraftName(displayName);
      setIsEditingName(false);
    }
  };

  const avatarBorderColor = activeMedal
    ? activeMedal.borderColorHex
    : isDarkTheme
      ? '#E9E8FF'
      : '#1A1A1A';

  const handleToggleMedal = (medalId: string): void => {
    setSelectedMedalId((prevId) => (prevId === medalId ? null : medalId));
  };

  const accountSubtitle = currentUser
    ? currentUser.account_type === 2
      ? 'Perfil Profissional (Artista)'
      : 'Conta Comum'
    : isGuest
      ? 'visitante@app.com'
      : 'email@gmail.com';

  const accountStatusLabel = currentUser
    ? `ID: ${currentUser.user_id.slice(-4)}`
    : isGuest
      ? 'modo visitante'
      : 'conectado via Google';

  return (
    <div className="w-full flex flex-col gap-5 pb-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsLogoutModalOpen(true)}
          aria-label="Sair da conta"
          className="px-3.5 py-1.5 rounded-full bg-[#2B4F82] hover:bg-[#23416B] text-[#E9E8FF] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer shadow-sm"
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
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setIsAvatarModalOpen(true)}
          aria-label="Alterar foto de perfil"
          style={{ borderColor: avatarBorderColor }}
          className="w-24 h-24 rounded-full border-[3px] bg-[#A7E8BD] overflow-hidden flex items-center justify-center shrink-0 transition-colors cursor-pointer shadow-sm"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Foto do usuário"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <span className="text-2xl font-bold text-[#1A1A1A]">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
        </button>

        <div className="flex-1 min-w-0 flex flex-col text-left">
          {isEditingName ? (
            <div className="flex items-center gap-1.5">
              <input
                ref={nameInputRef}
                type="text"
                value={draftName}
                maxLength={24}
                onChange={(event) => setDraftName(event.target.value)}
                onBlur={() => void handleConfirmNameEdit()}
                onKeyDown={handleNameKeyDown}
                aria-label="Editar nome completo"
                className={`w-full px-2 py-0.5 rounded-lg border border-[#467DD1] text-base font-bold text-[#4273B8] focus:outline-none ${
                  isDarkTheme ? 'bg-[#242426]' : 'bg-[#FFFFFF]'
                }`}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartNameEdit}
              aria-label="Clique para editar seu nome"
              className="group flex items-center gap-1.5 text-left cursor-pointer"
            >
              <h1 className="text-lg font-bold text-[#4273B8] leading-tight truncate">
                {displayName}
              </h1>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="#467DD1"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
          )}

          <span className="text-xs text-[#4273B8] mt-0.5 truncate">
            {accountSubtitle}
          </span>
          <span className="text-[10px] text-[#4273B8]/80 mt-0.5">
            {accountStatusLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-around pt-1">
        <button
          type="button"
          onClick={() => setActiveSubTab('favorites')}
          aria-label="Favoritos"
          aria-pressed={activeSubTab === 'favorites'}
          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
            activeSubTab === 'favorites'
              ? 'border-[#467DD1] opacity-100'
              : 'border-[#E9E8FF]/15 opacity-55 hover:opacity-85'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#467DD1"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('achievements')}
          aria-label="Conquistas"
          aria-pressed={activeSubTab === 'achievements'}
          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
            activeSubTab === 'achievements'
              ? 'border-[#467DD1] opacity-100'
              : 'border-[#E9E8FF]/15 opacity-55 hover:opacity-85'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#467DD1"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
        </button>
      </div>

      {activeSubTab === 'favorites' ? (
        <div className="flex flex-col gap-3">
          <div className="relative flex items-center justify-end gap-2">
            {activeCategory && (
              <span className="text-xs font-medium text-[#4273B8]">
                {activeCategory}
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsFilterMenuOpen((prev) => !prev)}
              aria-label="Filtrar favoritos"
              aria-expanded={isFilterMenuOpen}
              className="p-2 rounded-full border border-[#E9E8FF]/25 hover:border-[#467DD1] text-[#467DD1] flex items-center justify-center transition-colors cursor-pointer"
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
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
            </button>

            {isFilterMenuOpen && (
              <div
                role="listbox"
                aria-label="Categorias dos favoritos"
                className={`absolute right-0 top-10 z-30 w-44 max-h-60 overflow-y-auto custom-scrollbar rounded-2xl border py-1.5 shadow-xl text-xs ${
                  isDarkTheme
                    ? 'bg-[#242426] border-[#E9E8FF]/20 text-[#E9E8FF]/70'
                    : 'bg-[#FFFFFF] border-[#1A1A1A]/20 text-[#1A1A1A]/70'
                }`}
              >
                {categoryOptions.length === 0 ? (
                  <p className="px-4 py-2">
                    Nenhuma classificação disponível ainda.
                  </p>
                ) : (
                  [null, ...categoryOptions].map((category) => {
                    const isSelected = category === activeCategory;

                    return (
                      <button
                        key={category ?? 'todas'}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedCategory(category);
                          setIsFilterMenuOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#4273B8] text-[#E9E8FF] font-semibold'
                            : 'hover:bg-[#467DD1]/15'
                        }`}
                      >
                        {category ?? 'Todas'}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {isLoadingFavorites ? (
            <div className="py-10 text-center text-xs text-[#4273B8]/70">
              Carregando favoritos...
            </div>
          ) : favoriteCards.length === 0 ? (
            <div className="py-10 px-4 rounded-2xl border border-dashed border-[#467DD1]/30 text-center">
              <p className="text-xs font-medium text-[#4273B8]">
                Nenhuma arte favoritada ainda
              </p>
              <p className="text-[11px] text-[#4273B8]/70 mt-1">
                As obras que você curtir no feed aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {visibleFavorites.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onSelectArtwork(card)}
                  aria-label={card.title ?? card.id}
                  style={{ backgroundColor: card.colorHex }}
                  className="w-full h-32 rounded-xl border border-[#E9E8FF]/15 hover:border-[#467DD1] active:scale-[0.98] transition-all cursor-pointer shadow-sm overflow-hidden"
                >
                  {card.imageUrl && (
                    <img
                      src={card.imageUrl}
                      alt={card.title ?? 'Arte favoritada'}
                      className={`w-full h-full object-cover ${
                        card.isBlurred ? 'blur-lg scale-110' : ''
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : userMedals.length === 0 ? (
        <div className="py-10 px-4 rounded-2xl border border-dashed border-[#467DD1]/30 text-center mt-2">
          <p className="text-xs font-medium text-[#4273B8]">
            Nenhuma conquista desbloqueada ainda
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-y-6 gap-x-3 pt-4">
          {userMedals.map((medal) => {
            const isSelected = selectedMedalId === medal.id;

            return (
              <button
                key={medal.id}
                type="button"
                onClick={() => handleToggleMedal(medal.id)}
                aria-pressed={isSelected}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div
                  style={{
                    borderColor: isSelected ? medal.borderColorHex : undefined,
                  }}
                  className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all ${
                    isSelected
                      ? 'border-2 bg-[#467DD1]/15 scale-105'
                      : 'border-[#E9E8FF]/25 group-hover:border-[#467DD1]'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={isSelected ? medal.borderColorHex : '#467DD1'}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-7 h-7"
                  >
                    <circle cx="12" cy="8" r="6" />
                    <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                  </svg>
                </div>

                <span className="text-[11px] text-[#4273B8] text-center leading-tight">
                  {medal.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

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