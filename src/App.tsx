import { useState } from 'react';
import { MobileViewportFrame } from './components/MobileViewportFrame';
import { GuestAccountSelectScreen } from './pages/GuestAccountSelectScreen';
import { MainAppShell, type AccountRole } from './pages/MainAppShell';
import { WelcomeScreen } from './pages/WelcomeScreen';
import { type DbUserAccount } from './services/api';

type AuthStep = 'welcome' | 'guest-select' | 'authenticated';

export function App() {
  const [authStep, setAuthStep] = useState<AuthStep>('welcome');
  const [currentUser, setCurrentUser] = useState<DbUserAccount | null>(null);
  const [accountRole, setAccountRole] = useState<AccountRole>('common');
  const [isGuestSession, setIsGuestSession] = useState<boolean>(false);
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true);

  const handleGoogleLogin = (): void => {
    setCurrentUser(null);
    setAccountRole('common');
    setIsGuestSession(false);
    setAuthStep('authenticated');
  };

  const handleOpenGuestSelect = (): void => {
    setAuthStep('guest-select');
  };

  const handleSelectDbAccount = (account: DbUserAccount): void => {
    const mappedRole: AccountRole = account.account_type === 2 ? 'artist' : 'common';

    setCurrentUser(account);
    setAccountRole(mappedRole);
    setIsDarkTheme(account.theme === 'dark');
    setIsGuestSession(true);
    localStorage.setItem('ultramar_active_user', JSON.stringify(account));
    setAuthStep('authenticated');
  };

  const handleUserUpdated = (updatedUser: DbUserAccount): void => {
    setCurrentUser(updatedUser);
    setIsDarkTheme(updatedUser.theme === 'dark');
    localStorage.setItem('ultramar_active_user', JSON.stringify(updatedUser));
  };

  const handleLogout = (): void => {
    setCurrentUser(null);
    localStorage.removeItem('ultramar_active_user');
    setAuthStep('welcome');
  };

  const hasGradientBackground = authStep !== 'authenticated';

  return (
    <MobileViewportFrame
      hasGradient={hasGradientBackground}
      isDarkTheme={isDarkTheme}
    >
      {authStep === 'welcome' && (
        <WelcomeScreen
          onGoogleLogin={handleGoogleLogin}
          onGuestLogin={handleOpenGuestSelect}
        />
      )}

      {authStep === 'guest-select' && (
        <GuestAccountSelectScreen
          onSelectAccount={handleSelectDbAccount}
          onBack={() => setAuthStep('welcome')}
        />
      )}

      {authStep === 'authenticated' && (
        <MainAppShell
          currentUser={currentUser}
          onUserUpdated={handleUserUpdated}
          accountRole={accountRole}
          isGuest={isGuestSession}
          isDarkTheme={isDarkTheme}
          onToggleDarkTheme={setIsDarkTheme}
          onLogout={handleLogout}
        />
      )}
    </MobileViewportFrame>
  );
}

export default App;