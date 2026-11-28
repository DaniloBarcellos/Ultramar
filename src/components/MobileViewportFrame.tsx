import type  { ReactNode } from 'react';

interface MobileViewportFrameProps {
  children: ReactNode;
}

export function MobileViewportFrame({ children }: MobileViewportFrameProps) {
  return (
    <div className="min-h-dvh w-full bg-[#0F0F0F] flex items-center justify-center p-0 sm:p-6">
      <div className="relative w-full max-w-[390px] h-dvh sm:h-[812px] bg-gradient-to-b from-[#1A1A1A] to-[#15177A] text-[#E9E8FF] sm:rounded-[44px] sm:border-[6px] sm:border-[#2C2C2E] sm:shadow-2xl overflow-hidden flex flex-col">
        <div className="hidden sm:block absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-5 bg-[#0F0F0F] rounded-full z-20" />
        <main className="flex-1 flex flex-col justify-between px-6 pt-12 pb-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}