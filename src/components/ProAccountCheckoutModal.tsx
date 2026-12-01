import { useState, type FormEvent } from 'react';

interface ProAccountCheckoutModalProps {
  isOpen: boolean;
  isDarkTheme: boolean;
  onClose: () => void;
  onConfirmPurchase: () => void;
}

export function ProAccountCheckoutModal({
  isOpen,
  isDarkTheme,
  onClose,
  onConfirmPurchase
}: ProAccountCheckoutModalProps) {
  const [email, setEmail] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [securityCode, setSecurityCode] = useState<string>('');
  const [savePaymentInfo, setSavePaymentInfo] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [cpf, setCpf] = useState<string>('');
  const [address, setAddress] = useState<string>('');

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onConfirmPurchase();
  };

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  const inputSurfaceClass = isDarkTheme
    ? 'bg-[#1A1A1A] border-[#E9E8FF]/15 text-[#E9E8FF] placeholder-[#E9E8FF]/40'
    : 'bg-[#F8F9FC] border-[#1A1A1A]/20 text-[#1A1A1A] placeholder-[#1A1A1A]/45';

  const dividerBorderClass = isDarkTheme
    ? 'border-[#E9E8FF]/15'
    : 'border-[#1A1A1A]/20';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-checkout-title"
      className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-4"
    >
      <div
        className={`w-full max-h-[88%] overflow-y-auto custom-scrollbar rounded-3xl border p-5 shadow-2xl ${modalSurfaceClass}`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2
            id="pro-checkout-title"
            className="text-base font-bold text-[#4273B8]"
          >
            Conta Profissional
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="text-sm opacity-60 hover:opacity-100 px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#4273B8]">
              Dados de contato
            </h3>
            <label className="block text-[11px] opacity-80">E-mail</label>
            <input
              type="text"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="voce@exemplo.com.br"
              className={`w-full h-10 px-3 rounded-xl border text-xs focus:outline-none focus:border-[#467DD1] ${inputSurfaceClass}`}
            />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#4273B8]">
              Forma de pagamento
            </h3>

            <div className={`rounded-2xl border p-3 space-y-2.5 ${dividerBorderClass}`}>
              <div className="flex items-center gap-2 text-xs font-medium">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#467DD1"
                  strokeWidth={1.8}
                  className="w-4 h-4"
                >
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span>Cartão</span>
              </div>

              <label className="block text-[11px] opacity-75">
                Dados do cartão
              </label>

              <div className={`rounded-xl border overflow-hidden ${dividerBorderClass}`}>
                <div className={`flex items-center justify-between px-3 border-b ${dividerBorderClass}`}>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(event) => setCardNumber(event.target.value)}
                    placeholder="Número do cartão"
                    className="w-full h-9 bg-transparent text-xs focus:outline-none"
                  />
                  <div className="flex items-center gap-1 shrink-0 text-[9px] font-bold">
                    <span className="px-1.5 py-0.5 rounded bg-[#1A1F71] text-white">
                      VISA
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#EB001B] text-white">
                      MC
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2">
                  <input
                    type="text"
                    value={expiryDate}
                    onChange={(event) => setExpiryDate(event.target.value)}
                    placeholder="MM / AA"
                    className={`h-9 px-3 bg-transparent text-xs border-r focus:outline-none ${dividerBorderClass}`}
                  />
                  <input
                    type="text"
                    value={securityCode}
                    onChange={(event) => setSecurityCode(event.target.value)}
                    placeholder="Código de segurança"
                    className="h-9 px-3 bg-transparent text-xs focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={savePaymentInfo}
                  onChange={(event) => setSavePaymentInfo(event.target.checked)}
                  className="accent-[#4273B8] w-3.5 h-3.5 rounded"
                />
                <span className="text-[11px] opacity-80">
                  Salvar as minhas informações para checkout mais rápido
                </span>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#4273B8]">
              Dados de faturamento
            </h3>

            <div className={`rounded-xl border overflow-hidden ${dividerBorderClass}`}>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Nome completo"
                className={`w-full h-9 px-3 bg-transparent text-xs border-b focus:outline-none ${dividerBorderClass}`}
              />
              <input
                type="text"
                value={cpf}
                onChange={(event) => setCpf(event.target.value)}
                placeholder="CPF"
                className={`w-full h-9 px-3 bg-transparent text-xs border-b focus:outline-none ${dividerBorderClass}`}
              />
              <input
                type="text"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Endereço"
                className="w-full h-9 px-3 bg-transparent text-xs focus:outline-none"
              />
            </div>
          </div>

          <p className="text-xs text-center text-[#4273B8] font-medium pt-1">
            Você está mudando a sua conta para uma conta profissional.
          </p>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-[#4273B8] hover:bg-[#36619E] active:scale-[0.99] text-[#E9E8FF] text-sm font-semibold transition-all cursor-pointer shadow-md"
          >
            Efetuar compra
          </button>
        </form>
      </div>
    </div>
  );
}