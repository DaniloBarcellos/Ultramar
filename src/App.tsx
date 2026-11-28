import { useState } from 'react';
import { MobileViewportFrame } from './components/MobileViewportFrame';
import { MainAppShell } from './pages/MainAppShell';
import { WelcomeScreen } from './pages/WelcomeScreen';

type AuthMode = 'unauthenticated' | 'google' | 'guest';

export function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('unauthenticated');
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true);

  const handleGoogleLogin = (): void => {
    setAuthMode('google');
  };

  const handleGuestLogin = (): void => {
    setAuthMode('guest');
  };

  const handleLogout = (): void => {
    setAuthMode('unauthenticated');
  };

  const isWelcomeVisible = authMode === 'unauthenticated';

  return (
    <MobileViewportFrame
      hasGradient={isWelcomeVisible}
      isDarkTheme={isDarkTheme}
    >
      {isWelcomeVisible ? (
        <WelcomeScreen
          onGoogleLogin={handleGoogleLogin}
          onGuestLogin={handleGuestLogin}
        />
      ) : (
        <MainAppShell
          isGuest={authMode === 'guest'}
          isDarkTheme={isDarkTheme}
          onToggleDarkTheme={setIsDarkTheme}
          onLogout={handleLogout}
        />
      )}
    </MobileViewportFrame>
  );
}

export default App;