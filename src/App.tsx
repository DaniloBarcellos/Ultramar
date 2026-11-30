import { useEffect, useState } from 'react';
import { MobileViewportFrame } from './components/MobileViewportFrame';
import { MainAppShell } from './pages/MainAppShell';
import { WelcomeScreen } from './pages/WelcomeScreen';
import {
  fetchUserAccount,
  signInWithGoogle,
  signOut,
  type DbUserAccount
} from './services/api';
import { supabase } from './services/supabase';

export function App() {
  // undefined = ainda verificando a sessão; null = sem login.
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [loadedUser, setLoadedUser] = useState<DbUserAccount | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState<number>(0);

  // Ignora os dados de uma conta anterior se a sessão mudou.
  const currentUser = loadedUser?.user_id === userId ? loadedUser : null;

  useEffect(() => {
    // Não chamar o Supabase dentro deste callback: ele trava o cliente.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let isStale = false;

    fetchUserAccount(userId)
      .then((account) => {
        if (isStale) return;
        setLoadedUser(account);
        setIsDarkTheme(account.theme === 'dark');
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!isStale) setErrorMessage('Não foi possível carregar sua conta.');
      });

    return () => {
      isStale = true;
    };
  }, [userId, loadAttempt]);

  const handleGoogleLogin = (): void => {
    setErrorMessage(null);
    signInWithGoogle().catch((error: unknown) => {
      console.error(error);
      setErrorMessage('Não foi possível entrar com o Google.');
    });
  };

  const handleLogout = (): void => {
    setIsGuest(false);
    setErrorMessage(null);
    if (!userId) return;
    signOut().catch((error: unknown) => {
      console.error(error);
      setErrorMessage('Não foi possível sair da conta.');
    });
  };

  const isInsideApp = currentUser !== null || (userId === null && isGuest);
  const isLoading = userId === undefined || userId !== null;

  return (
    <MobileViewportFrame hasGradient={!isInsideApp} isDarkTheme={isDarkTheme}>
      {isInsideApp ? (
        <MainAppShell
          key={currentUser?.user_id ?? 'guest'}
          currentUser={currentUser}
          isDarkTheme={isDarkTheme}
          onToggleDarkTheme={setIsDarkTheme}
          onUserUpdated={setLoadedUser}
          onGoogleLogin={handleGoogleLogin}
          onLogout={handleLogout}
        />
      ) : isLoading ? (
        <main className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-sm">
          {userId && errorMessage ? (
            <>
              <p role="alert">{errorMessage}</p>
              <button
                type="button"
                onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                className="px-5 py-2 rounded-full bg-[#4273B8] text-[#E9E8FF] cursor-pointer"
              >
                Tentar de novo
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="underline cursor-pointer"
              >
                Sair da conta
              </button>
            </>
          ) : (
            <p role="status">Carregando...</p>
          )}
        </main>
      ) : (
        <WelcomeScreen
          errorMessage={errorMessage}
          onGoogleLogin={handleGoogleLogin}
          onGuestLogin={() => setIsGuest(true)}
        />
      )}
    </MobileViewportFrame>
  );
}

export default App;
