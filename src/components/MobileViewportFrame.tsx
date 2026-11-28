import type { ReactNode } from 'react';

interface MobileViewportFrameProps {
  children: ReactNode;
  hasGradient?: boolean;
  isDarkTheme?: boolean;
}

export function MobileViewportFrame({
  children,
  hasGradient = false,
  isDarkTheme = true
}: MobileViewportFrameProps) {
  const backgroundClass = hasGradient
    ? 'bg-gradient-to-b from-[#1A1A1A] to-[#15177A] text-[#E9E8FF]'
    : isDarkTheme
      ? 'bg-[#1A1A1A] text-[#E9E8FF]'
      : 'bg-[#F4F5FA] text-[#1A1A1A]';

  return (
    <div className="min-h-dvh w-full bg-[#0F0F0F] flex items-center justify-center p-0 sm:p-6">
      <div
        className={`relative w-full max-w-[390px] h-dvh sm:h-[812px] ${backgroundClass} sm:rounded-[44px] sm:border-[6px] sm:border-[#2C2C2E] sm:shadow-2xl overflow-hidden flex flex-col transition-colors`}
      >
        <div className="hidden sm:block absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-5 bg-[#0F0F0F] rounded-full z-20" />
        <div className="flex-1 flex flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}