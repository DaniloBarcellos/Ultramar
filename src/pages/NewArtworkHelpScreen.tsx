interface NewArtworkHelpScreenProps {
  isDarkTheme: boolean;
  onBack: () => void;
}

export function NewArtworkHelpScreen({
  isDarkTheme,
  onBack
}: NewArtworkHelpScreenProps) {
  const surfaceBoxClass = isDarkTheme
    ? 'border-[#E9E8FF]/35 bg-[#222226]'
    : 'border-[#1A1A1A]/35 bg-[#FFFFFF]';

  return (
    <div className="flex-1 flex flex-col gap-4 pb-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar para Nova Arte"
          className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] hover:bg-[#467DD1]/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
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
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="text-base font-bold text-[#4273B8]">
          Guia de envio de artes
        </h1>
      </div>

      <div
        className={`flex-1 p-4 rounded-2xl border overflow-y-auto custom-scrollbar text-xs leading-relaxed space-y-3 ${surfaceBoxClass}`}
      >
        <p className="font-semibold text-[#4273B8]">
          Diretrizes para publicação
        </p>
        <p className="opacity-85">
          Arte única é ideal para imagens bem trabalhadas e que incentivem o leitor
          a caminhor por elas. Recomendação: escolha essa opção para fotografias, pinturas ou
          ilustrações bem detalhadas e desenhos interativos (do tipo "encontre o personagem X").
        </p>

        <p className="opacity-85">
            As coleções são ideais para artes que possuem relacionamento entre si: quadrinhos,
            charges, exposição de arte, tutorias, fotografias relacionadas e outros.
        </p>

        <p className="opacity-85">
            Busque sempre organizar bem as suas tags (por exemplo: "As Aventuras de João", "Na Trilha da Floresta", 
            "Coleção Abstrata de Inverno"). Assim, seus leitores podem te acompanhar com mais facilidade.

            Além disso, converse com seus leitores pelo Post 24h e estabeleça uma frequência de publicação razoável para você e seus
            seguidores.
        </p>

        <p className="opacity-85">
            Se sua arte possível conteúdo sensível, marque-a com conteúdo sensível; você pode ser penalizado se não seguir
            essa regra.
        </p>
      </div>
    </div>
  );
}