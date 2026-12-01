import { useEffect, useState } from 'react';
import { fetchLoginAccounts, type DbUserAccount } from '../services/api';

interface GuestAccountSelectScreenProps {
  onSelectAccount: (account: DbUserAccount) => void;
  onBack: () => void;
}

export function GuestAccountSelectScreen({
  onSelectAccount,
  onBack,
}: GuestAccountSelectScreenProps) {
  const [accounts, setAccounts] = useState<DbUserAccount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLoginAccounts()
      .then((data) => setAccounts(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col h-full p-6 text-white">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack}
          className="text-sm text-white/70 hover:text-white transition"
        >
          ← Voltar
        </button>
        <span className="text-xs uppercase tracking-wider text-white/50">
          Perfis de demonstração
        </span>
      </div>

      <div className="mb-5">
        <h1 className="text-xl font-bold">Como você quer explorar?</h1>
        <p className="text-xs text-white/60 mt-1">
          Toque em um perfil para entrar. Não precisa de senha.
        </p>
      </div>

      {loading && (
        <div className="flex-1 flex items-center justify-center text-sm text-white/60">
          Carregando perfis...
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-200">
          {error} — Verifique se o servidor backend está rodando na porta 3001.
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-3 overflow-y-auto pr-1">
          {accounts.map((acc) => {
            const isArtist = acc.account_type === 2;
            return (
              <button
                key={String(acc.user_id)}
                onClick={() => onSelectAccount(acc)}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-indigo-500/30 border border-white/15 flex items-center justify-center font-bold text-sm overflow-hidden">
                    {acc.avatar_url ? (
                      <img
                        src={acc.avatar_url}
                        alt={acc.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      acc.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-white">{acc.name}</p>
                    <p className="text-xs text-white/60">
                      {isArtist
                        ? 'Publique suas artes'
                        : 'Descubra, avalie e favorite artes'}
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
      )}
    </div>
  );
}