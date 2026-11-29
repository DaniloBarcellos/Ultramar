import { useState } from 'react';

type TimePeriod = 'semana' | 'mês' | 'ano';
type HelpTopic = 'tempo médio' | 'percentual' | 'views';
type FilterSection = 'avg-time' | 'percentage' | 'views';

interface ArtistAnalyticsScreenProps {
  artistName: string;
  avatarUrl: string | null;
  isDarkTheme: boolean;
  onBack: () => void;
}

const PERIOD_OPTIONS: readonly TimePeriod[] = ['semana', 'mês', 'ano'];

const HELP_TEXTS: Record<HelpTopic, string> = {
  'tempo médio': 'Representa quanto tempo os usuários observam as suas artes. Isso pode estar relacionado ao estilo escolhido ao retenção do usuário.',
  'percentual': 'Isso revela qual o percentual de tempo em que um usuário passou acompanhando suas artes. É esse o valor que contabilizada em seus pagamentos. Quanto maior, mais você receberá.',
  'views': 'Número de visualizações (cliques) que suas artes tiveram.'
};

const FOLLOWERS_SERIES: Record<
  TimePeriod,
  { labels: readonly string[]; values: readonly number[] }
> = {
  semana: {
    labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    values: [1480, 1485, 1489, 1492, 1496, 1500, 1502]
  },
  mês: {
    labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
    values: [1410, 1445, 1478, 1502]
  },
  ano: {
    labels: ['Jan', 'Mar', 'Mai', 'Jul', 'Set', 'Nov'],
    values: [920, 1080, 1190, 1310, 1425, 1502]
  }
};

const AVG_TIME_BY_PERIOD: Record<TimePeriod, string> = {
  semana: '18s',
  mês: '24s',
  ano: '31s'
};

const PERCENTAGE_BY_PERIOD: Record<TimePeriod, string> = {
  semana: '64%',
  mês: '71%',
  ano: '78%'
};

const VIEWS_BY_PERIOD: Record<TimePeriod, string> = {
  semana: '1.240',
  mês: '5.890',
  ano: '48.320'
};

export function ArtistAnalyticsScreen({
  artistName,
  avatarUrl,
  isDarkTheme,
  onBack
}: ArtistAnalyticsScreenProps) {
  const [followersPeriod, setFollowersPeriod] = useState<TimePeriod>('semana');
  const [avgTimePeriod, setAvgTimePeriod] = useState<TimePeriod>('semana');
  const [percentagePeriod, setPercentagePeriod] = useState<TimePeriod>('semana');
  const [viewsPeriod, setViewsPeriod] = useState<TimePeriod>('semana');

  const [openFilter, setOpenFilter] = useState<FilterSection | null>(null);
  const [activeHelpMessage, setActiveHelpMessage] = useState<HelpTopic | null>(
    null
  );

  const boxClass = isDarkTheme
    ? 'border-[#E9E8FF]/35 bg-[#222226]'
    : 'border-[#1A1A1A]/35 bg-[#FFFFFF]';

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  const renderPeriodSelector = (
    selected: TimePeriod,
    onChange: (period: TimePeriod) => void
  ) => (
    <div className="flex items-center justify-center gap-2 pt-2">
      {PERIOD_OPTIONS.map((period) => {
        const isSelected = selected === period;
        return (
          <button
            key={period}
            type="button"
            onClick={() => onChange(period)}
            aria-pressed={isSelected}
            className={`px-3.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
              isSelected
                ? 'bg-[#467DD1] border-[#467DD1] text-[#E9E8FF]'
                : 'border-[#467DD1]/60 text-[#4273B8] hover:border-[#467DD1]'
            }`}
          >
            {period}
          </button>
        );
      })}
    </div>
  );

  const renderSideControls = (
    sectionKey: FilterSection,
    helpTopic: HelpTopic
  ) => (
    <div className="relative flex flex-col items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={() =>
          setOpenFilter((prev) => (prev === sectionKey ? null : sectionKey))
        }
        aria-label={`Filtrar ${helpTopic}`}
        aria-expanded={openFilter === sectionKey}
        className="w-8 h-8 rounded-full border border-[#467DD1]/70 hover:border-[#467DD1] text-[#467DD1] flex items-center justify-center transition-colors cursor-pointer"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-3.5 h-3.5"
        >
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => setActiveHelpMessage(helpTopic)}
        aria-label={`Ajuda sobre ${helpTopic}`}
        className="w-8 h-8 rounded-full border border-[#467DD1]/70 hover:border-[#467DD1] text-[#4273B8] text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
      >
        ?
      </button>

      {openFilter === sectionKey && (
        <div
          className={`absolute right-10 top-0 z-30 w-44 rounded-2xl border p-3 shadow-xl text-xs ${
            isDarkTheme
              ? 'bg-[#242426] border-[#E9E8FF]/20 text-[#E9E8FF]/70'
              : 'bg-[#FFFFFF] border-[#1A1A1A]/20 text-[#1A1A1A]/70'
          }`}
        >
          Nenhuma classificação disponível ainda.
        </div>
      )}
    </div>
  );

  const renderFollowersLineChart = () => {
    const series = FOLLOWERS_SERIES[followersPeriod];
    const minVal = Math.min(...series.values);
    const maxVal = Math.max(...series.values);
    const range = Math.max(1, maxVal - minVal);

    const chartWidth = 220;
    const chartHeight = 84;
    const padX = 16;
    const padY = 14;

    const points = series.values.map((val, idx) => {
      const x =
        padX +
        (idx / Math.max(1, series.values.length - 1)) *
          (chartWidth - padX * 2);
      const y =
        chartHeight -
        padY -
        ((val - minVal) / range) * (chartHeight - padY * 2);
      return { x, y, val };
    });

    const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

    return (
      <div className="w-full flex flex-col items-center">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-24 overflow-visible"
          role="img"
          aria-label={`Gráfico de seguidores por ${followersPeriod}`}
        >
          <polyline
            fill="none"
            stroke="#467DD1"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
          {points.map((point, index) => (
            <circle
              key={series.labels[index]}
              cx={point.x}
              cy={point.y}
              r={3.2}
              fill="#467DD1"
            />
          ))}
        </svg>

        <div className="w-full flex items-center justify-between px-2 text-[9px] text-[#4273B8]/80">
          {series.labels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative flex-1 flex flex-col gap-5 pb-6">
      <div className="flex items-center gap-4 pb-3 border-b border-[#467DD1]/25">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar ao perfil do artista"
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

        <div className="w-16 h-16 rounded-full border-2 border-[#1A1A1A] bg-[#A7E8BD] overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt="Foto do artista"
              className="w-full h-full object-cover object-center"
            />
          )}
        </div>

        <h1 className="text-lg font-bold text-[#4273B8] truncate">
          {artistName}
        </h1>
      </div>

      <section className="flex flex-col items-center">
        <h2 className="text-sm font-bold text-[#4273B8] mb-2">Seguidores</h2>
        <div className={`w-full max-w-[260px] p-3 rounded-2xl border ${boxClass}`}>
          {renderFollowersLineChart()}
        </div>
        {renderPeriodSelector(followersPeriod, setFollowersPeriod)}
      </section>

      <section className="flex flex-col items-center">
        <h2 className="text-sm font-bold text-[#4273B8]">Tempo Médio</h2>
        <p className="text-[10px] text-[#4273B8]/85 mb-2 text-center">
          tempo médio em que o usuário observa suas artes
        </p>

        <div className="w-full flex items-center justify-center gap-2.5 pl-10">
          <div
            className={`w-full max-w-[210px] h-24 rounded-2xl border flex items-center justify-center ${boxClass}`}
          >
            <span className="text-2xl font-bold text-[#4273B8]">
              {AVG_TIME_BY_PERIOD[avgTimePeriod]}
            </span>
          </div>

          {renderSideControls('avg-time', 'tempo médio')}
        </div>

        {renderPeriodSelector(avgTimePeriod, setAvgTimePeriod)}
      </section>

      <section className="flex flex-col items-center">
        <h2 className="text-sm font-bold text-[#4273B8]">Tempo Percentual</h2>
        <p className="text-[10px] text-[#4273B8]/85 mb-2 text-center">
          tempo médio em que o usuário observa suas artes
        </p>

        <div className="w-full flex items-center justify-center gap-2.5 pl-10">
          <div
            className={`w-full max-w-[210px] h-24 rounded-2xl border flex items-center justify-center ${boxClass}`}
          >
            <span className="text-2xl font-bold text-[#4273B8]">
              {PERCENTAGE_BY_PERIOD[percentagePeriod]}
            </span>
          </div>

          {renderSideControls('percentage', 'percentual')}
        </div>

        {renderPeriodSelector(percentagePeriod, setPercentagePeriod)}
      </section>

      <section className="flex flex-col items-center">
        <h2 className="text-sm font-bold text-[#4273B8] mb-2">
          Número de visualizações
        </h2>

        <div className="w-full flex items-center justify-center gap-2.5 pl-10">
          <div
            className={`w-full max-w-[210px] h-24 rounded-2xl border flex items-center justify-center ${boxClass}`}
          >
            <span className="text-2xl font-bold text-[#4273B8]">
              {VIEWS_BY_PERIOD[viewsPeriod]}
            </span>
          </div>

          {renderSideControls('views', 'views')}
        </div>

        {renderPeriodSelector(viewsPeriod, setViewsPeriod)}
      </section>

      {activeHelpMessage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
        >
          <div
            className={`w-full max-w-[300px] rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
          >
            <p className="text-sm font-semibold text-[#4273B8]">
              {activeHelpMessage && (
            <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
            >
            <div
                className={`w-full max-w-[300px] rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
            >
                <p className="text-sm font-semibold text-[#4273B8]">
                {HELP_TEXTS[activeHelpMessage]}
                </p>
                <button
                type="button"
                onClick={() => setActiveHelpMessage(null)}
                className="w-full py-2 px-4 rounded-xl bg-[#4273B8] text-[#E9E8FF] text-xs font-semibold cursor-pointer"
                >
                Fechar
                </button>
            </div>
            </div>
            )}
            </p>
            <button
              type="button"
              onClick={() => setActiveHelpMessage(null)}
              className="w-full py-2 px-4 rounded-xl bg-[#4273B8] text-[#E9E8FF] text-xs font-semibold cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}