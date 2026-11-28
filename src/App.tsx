import { MobileViewportFrame } from './components/MobileViewportFrame';
import { WelcomeScreen } from './pages/WelcomeScreen';

export function App() {
  const handleGoogleLogin = (): void => {
    console.log('Google OAuth triggered');
  };

  const handleGuestLogin = (): void => {
    console.log('Guest session triggered');
  };

  return (
    <MobileViewportFrame>
      <WelcomeScreen
        onGoogleLogin={handleGoogleLogin}
        onGuestLogin={handleGuestLogin}
      />
    </MobileViewportFrame>
  );
}

export default App;