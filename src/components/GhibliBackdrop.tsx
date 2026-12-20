import React from 'react';
import type { TimerTheme } from '../types/rubik';

interface Props {
  theme: TimerTheme;
  isZen: boolean;
  showParticles: boolean;
}

const LEAVES = [
  { left: '8%', delay: '0s', duration: '24s', size: 14 },
  { left: '24%', delay: '6s', duration: '29s', size: 12 },
  { left: '52%', delay: '12s', duration: '26s', size: 15 },
  { left: '76%', delay: '3s', duration: '31s', size: 11 },
  { left: '90%', delay: '9s', duration: '25s', size: 13 },
];

const FIREFLIES = [
  { left: '12%', top: '22%', delay: '0s', duration: '7s', size: 14 },
  { left: '28%', top: '68%', delay: '1.8s', duration: '9s', size: 12 },
  { left: '46%', top: '34%', delay: '3.2s', duration: '8s', size: 16 },
  { left: '66%', top: '76%', delay: '0.9s', duration: '10s', size: 12 },
  { left: '82%', top: '28%', delay: '2.5s', duration: '7.5s', size: 14 },
  { left: '91%', top: '58%', delay: '4.1s', duration: '8.5s', size: 12 },
];

export const GhibliBackdrop: React.FC<Props> = ({ theme, isZen, showParticles }) => {
  const isNight = theme === 'night';

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none transition-colors duration-700"
      style={{ contain: 'strict' }}
    >
      {/* Base watercolor sky & meadow wash */}
      {isNight ? (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(circle at 20% 18%, rgba(143, 182, 196, 0.14), transparent 45%), radial-gradient(circle at 82% 78%, rgba(110, 143, 106, 0.13), transparent 50%), linear-gradient(180deg, #1A222D 0%, #1E2631 55%, #232D3A 100%)',
          }}
        />
      ) : (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(circle at 15% 15%, rgba(143, 182, 196, 0.25), transparent 45%), radial-gradient(circle at 85% 20%, rgba(224, 159, 125, 0.18), transparent 45%), radial-gradient(circle at 50% 92%, rgba(110, 143, 106, 0.16), transparent 55%), linear-gradient(180deg, #F6F1E7 0%, #F3ECE0 100%)',
          }}
        />
      )}

      {/* Soft watercolor cloud washes without expensive CPU blur-3xl filter */}
      <div
        className={`absolute -top-12 -left-16 w-[520px] h-[240px] rounded-full animate-cloud-slow transition-opacity duration-700 ${
          isZen ? 'opacity-20' : 'opacity-65'
        }`}
        style={{
          background: isNight
            ? 'radial-gradient(ellipse at center, rgba(143,182,196,0.10) 0%, rgba(143,182,196,0.03) 45%, transparent 72%)'
            : 'radial-gradient(ellipse at center, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.28) 45%, transparent 72%)',
        }}
      />
      <div
        className={`absolute top-12 right-0 w-[480px] h-[220px] rounded-full animate-cloud-slower transition-opacity duration-700 ${
          isZen ? 'opacity-20' : 'opacity-55'
        }`}
        style={{
          background: isNight
            ? 'radial-gradient(ellipse at center, rgba(233,196,106,0.08) 0%, rgba(233,196,106,0.02) 45%, transparent 72%)'
            : 'radial-gradient(ellipse at center, rgba(255,248,236,0.82) 0%, rgba(255,248,236,0.3) 45%, transparent 72%)',
        }}
      />

      {/* Minimalist floating particles (hidden in Zen mode so user isn't distracted) */}
      {showParticles && !isZen && !isNight && (
        <div className="absolute inset-0">
          {LEAVES.map((leaf, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              className="absolute -top-6 animate-leaf opacity-40"
              style={{
                left: leaf.left,
                width: leaf.size,
                height: leaf.size,
                animationDelay: leaf.delay,
                animationDuration: leaf.duration,
              }}
            >
              <path
                d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75"
                fill="#6E8F6A"
                fillOpacity="0.45"
              />
            </svg>
          ))}
        </div>
      )}

      {showParticles && !isZen && isNight && (
        <div className="absolute inset-0">
          {FIREFLIES.map((ff, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-firefly"
              style={{
                left: ff.left,
                top: ff.top,
                width: ff.size,
                height: ff.size,
                background:
                  'radial-gradient(circle, rgba(233,196,106,0.95) 0%, rgba(233,196,106,0.38) 40%, transparent 75%)',
                animationDelay: ff.delay,
                animationDuration: ff.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Soft distant hills silhouette at bottom */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className={`absolute bottom-0 left-0 w-full h-16 sm:h-24 transition-opacity duration-700 ${
          isZen ? 'opacity-20' : 'opacity-45'
        }`}
      >
        <path
          d="M0,70 C240,20 480,105 760,65 C1040,25 1260,85 1440,55 L1440,120 L0,120 Z"
          fill={isNight ? '#151C24' : '#DCE5D5'}
        />
        <path
          d="M0,95 C320,55 620,115 980,82 C1210,60 1350,95 1440,85 L1440,120 L0,120 Z"
          fill={isNight ? '#11171E' : '#C8D8C2'}
        />
      </svg>
    </div>
  );
};
