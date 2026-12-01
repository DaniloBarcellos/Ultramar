export type AppTab = 'feed' | 'discover' | 'profile' | 'settings';

interface BottomNavBarProps {
  activeTab: AppTab;
  isDarkTheme: boolean;
  onSelectTab: (tab: AppTab) => void;
}

interface NavItemConfig {
  id: AppTab;
  label: string;
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  { id: 'feed', label: 'Feed' },
  { id: 'discover', label: 'Discover' },
  { id: 'profile', label: 'Profile' },
  { id: 'settings', label: 'Settings' }
];

export function BottomNavBar({ activeTab, onSelectTab }: BottomNavBarProps) {
  const renderIcon = (tab: AppTab, isActive: boolean) => {
    const strokeWidth = isActive ? 2.2 : 1.6;

    switch (tab) {
      case 'feed':
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#467DD1"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" />
          </svg>
        );
      case 'discover':
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#467DD1"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <circle cx="12" cy="12" r="9" />
            <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
          </svg>
        );
      case 'profile':
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#467DD1"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
          </svg>
        );
      case 'settings':
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#467DD1"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        );
    }
  };

  return (
    <nav
      aria-label="Navegação principal"
      className="`w-full border-t px-4 py-3.5 flex items-center justify-around shrink-0 transition-colors ${
        isDarkTheme
          ? 'border-[#E9E8FF]/15 bg-[#1A1A1A]'
          : 'border-[#1A1A1A]/15 bg-[#F4F5FA]'
      }`"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            className={`p-2 rounded-xl transition-opacity cursor-pointer ${
              isActive ? 'opacity-100' : 'opacity-50 hover:opacity-85'
            }`}
          >
            {renderIcon(item.id, isActive)}
          </button>
        );
      })}
    </nav>
  );
}