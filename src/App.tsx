import { useState } from 'react';
import { MobileViewportFrame } from './components/MobileViewportFrame';
import { GuestAccountSelectScreen } from './pages/GuestAccountSelectScreen';
import { MainAppShell, type AccountRole } from './pages/MainAppShell';
import { WelcomeScreen } from './pages/WelcomeScreen';

type AuthStep = 'welcome' | 'guest-select' | 'authenticated';

export function App() {
  const [authStep, setAuthStep] = useState<AuthStep>('welcome');
  const [accountRole, setAccountRole] = useState<AccountRole>('common');
  const [isGuestSession, setIsGuestSession] = useState<boolean>(false);
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true);

  const handleGoogleLogin = (): void => {
    setAccountRole('common');
    setIsGuestSession(false);
    setAuthStep('authenticated');
  };

  const handleOpenGuestSelect = (): void => {
    setAuthStep('guest-select');
  };

  const handleSelectGuestRole = (role: AccountRole): void => {
    setAccountRole(role);
    setIsGuestSession(true);
    setAuthStep('authenticated');
  };

  const handleLogout = (): void => {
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
          onSelectArtistAccount={() => handleSelectGuestRole('artist')}
          onSelectCommonAccount={() => handleSelectGuestRole('common')}
          onBack={() => setAuthStep('welcome')}
        />
      )}

      {authStep === 'authenticated' && (
        <MainAppShell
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