/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { AlquimioAvatar } from './AlquimioAvatar';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('DermaTime ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleRetry = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          className="fixed inset-0 z-50 dt-night-surface text-[#F2EADB] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <section className="w-full max-w-md rounded-2xl dt-apothecary-wood border border-[#D4AC62]/55 shadow-[0_28px_75px_rgba(4,9,20,0.85)] p-6 sm:p-8 text-center space-y-5">
            <div className="flex justify-center">
              <AlquimioAvatar mood="warning" size="lg" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-serif uppercase tracking-[0.2em] text-[#EBD08F]">
                Maestro Alquimio
              </p>
              <h1 className="font-serif font-bold text-xl sm:text-2xl text-[#FAF3E3] leading-snug">
                Algo salió mal en el laboratorio
              </h1>
              <p className="text-xs sm:text-sm text-[#D1DCEB] leading-relaxed">
                Un matraz inesperado interrumpió la sesión visual, pero tu progreso, insignias y grimorio guardados permanecen a salvo.
              </p>
            </div>

            <div className="rounded-xl bg-[#0B1424]/70 border border-[#83D9D1]/25 px-3.5 py-2.5 text-xs text-[#9EE2DC] flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#6BBF9B] shrink-0" />
              <span>Tus avances locales no han sido eliminados.</span>
            </div>

            <button
              type="button"
              onClick={this.handleRetry}
              className="w-full dt-btn-primary py-3 px-5 rounded-xl text-sm font-serif font-bold inline-flex items-center justify-center gap-2 min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
