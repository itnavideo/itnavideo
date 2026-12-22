'use client';

import React from 'react';
import { Check } from 'lucide-react';

export interface ModernToggleSwitchProps {
  checked: boolean;
  onChange: (val: boolean) => void;
  activeColor?: 'orange' | 'emerald' | 'violet';
  size?: 'sm' | 'md';
}

/**
 * Modern tactile on/off switch component (Clean iOS / Linear standard)
 */
export function ModernToggleSwitch({
  checked,
  onChange,
  activeColor = 'orange',
  size = 'md',
}: ModernToggleSwitchProps) {
  const isSm = size === 'sm';
  const wClass = isSm ? 'w-11 h-6' : 'w-[48px] h-7';
  const knobSize = isSm ? 'w-4 h-4' : 'w-5 h-5';
  const translateClass = checked
    ? isSm
      ? 'translate-x-5'
      : 'translate-x-[23px]'
    : 'translate-x-1';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex items-center ${wClass} rounded-full transition-all duration-200 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 select-none shrink-0 ${
        checked
          ? activeColor === 'emerald'
            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-sm shadow-emerald-500/25 ring-2 ring-emerald-500/20'
            : activeColor === 'violet'
              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 shadow-sm shadow-violet-500/25 ring-2 ring-violet-500/20'
              : 'bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/25 ring-2 ring-orange-500/20'
          : 'bg-slate-200 border border-slate-300/80 shadow-inner'
      }`}
    >
      <span
        className={`inline-flex items-center justify-center ${knobSize} rounded-full bg-white shadow-md shadow-black/15 transition-transform duration-200 ease-out transform ${translateClass}`}
      >
        {checked ? (
          <Check
            size={isSm ? 10 : 12}
            strokeWidth={3}
            className={
              activeColor === 'emerald'
                ? 'text-emerald-600'
                : activeColor === 'violet'
                  ? 'text-violet-600'
                  : 'text-orange-600'
            }
          />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
        )}
      </span>
    </button>
  );
}

