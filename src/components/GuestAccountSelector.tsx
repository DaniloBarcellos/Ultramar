import React, { useEffect, useState } from 'react';
import { fetchLoginAccounts, type DbUserAccount } from '../services/api';

interface GuestAccountSelectorProps {
  onSelectAccount: (account: DbUserAccount, mappedRole: 'common' | 'artist') => void;
  onBack: () => void;
}

export const GuestAccountSelector: React.FC<GuestAccountSelectorProps> = ({
  onSelectAccount,
  onBack,
}) => {
  const [accounts, setAccounts] = useState<DbUserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLoginAccounts()
      .then((data) => setAccounts(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChoose = (acc: DbUserAccount) => {
    const mappedRole = acc.account_type === 1 ? 'common' : 'artist';
    localStorage.setItem('ultramar_active_user', JSON.stringify(acc));
    onSelectAccount(acc, mappedRole);
  };

  if (loading) {
    return <div className="p-6 text-center text-sm opacity-75">Carregando contas...</div>;
  }

  if (error) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-red-400 text-sm">{error}</p>
        <button onClick={onBack} className="px-4 py-2 rounded-lg bg-neutral-800 text-sm">
          Voltar
        </button>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Escolha uma conta de acesso</h2>
        <button onClick={onBack} className="text-xs opacity-70 hover:opacity-100">
          Voltar
        </button>
      </div>

      <div className="space-y-2.5">
        {accounts.map((acc) => {
          const isArtist = acc.account_type === 2;
          return (
            <button
              key={acc.user_id}
              onClick={() => handleChoose(acc)}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-white/10 hover:border-white/30 transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-600/30 flex items-center justify-center font-bold text-sm">
                  {acc.avatar_url ? (
                    <img
                      src={acc.avatar_url}
                      alt={acc.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    acc.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <p className="font-medium text-sm">{acc.name}</p>
                  <p className="text-xs opacity-60">
                    {isArtist ? 'Perfil Profissional (Artista)' : 'Conta Comum'}
                  </p>
                </div>
              </div>

              <span
                className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${
                  isArtist
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-sky-500/20 text-sky-300'
                }`}
              >
                {isArtist ? 'Artista' : 'Comum'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};