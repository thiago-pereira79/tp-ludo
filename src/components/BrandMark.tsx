import React from 'react';
import {PLAYER_COLOR_TOKENS} from '../design-system/tokens';
import {AIPersonalityId, PlayerColor} from '../types/game';

interface BrandSymbolProps {
  className?: string;
}

export const BrandSymbol: React.FC<BrandSymbolProps> = ({className = 'w-8 h-8'}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="60" height="60" rx="18" fill="#FFFFFF" stroke="#EADBC8" strokeWidth="3" />
    <rect x="10" y="10" width="20" height="20" rx="7" fill="#FF6268" />
    <rect x="34" y="10" width="20" height="20" rx="7" fill="#43C98B" />
    <rect x="34" y="34" width="20" height="20" rx="7" fill="#FFC83D" />
    <rect x="10" y="34" width="20" height="20" rx="7" fill="#65A7FF" />
    <circle cx="32" cy="32" r="10.5" fill="#FFFFFF" stroke="#2B231D" strokeWidth="2.5" />
    <circle cx="32" cy="32" r="4" fill="#2B231D" />
  </svg>
);

interface PlayerPawnIconProps {
  color: PlayerColor;
  className?: string;
}

export const PlayerPawnIcon: React.FC<PlayerPawnIconProps> = ({
  color,
  className = 'w-8 h-8',
}) => {
  const token = PLAYER_COLOR_TOKENS[color];
  return (
    <svg viewBox="0 0 40 44" fill="none" className={className} aria-hidden="true">
      <ellipse cx="20" cy="39" rx="12" ry="3.5" fill="#2B231D" fillOpacity="0.16" />
      <path
        d="M11 36C11 31 14 23 16 19H24C26 23 29 31 29 36C29 38.2 25 39.5 20 39.5C15 39.5 11 38.2 11 36Z"
        fill={token.hexDark}
        stroke="#FFFFFF"
        strokeWidth="2"
      />
      <path
        d="M13 35.5C13.5 31 15.8 24 17.4 20.5H22.6C24.2 24 26.5 31 27 35.5C27 36.8 24 37.8 20 37.8C16 37.8 13 36.8 13 35.5Z"
        fill={token.hex}
      />
      <circle cx="20" cy="13.5" r="8" fill={token.hex} stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="17.2" cy="11" r="2.4" fill="#FFFFFF" fillOpacity="0.55" />
    </svg>
  );
};

export type AvatarMood = 'idle' | 'happy' | 'oops';

interface BotAvatarProps {
  personality: AIPersonalityId;
  accentHex?: string;
  mood?: AvatarMood;
  className?: string;
}

export const BotAvatar: React.FC<BotAvatarProps> = ({
  personality,
  accentHex = '#65A7FF',
  mood = 'idle',
  className = 'w-10 h-10',
}) => {
  // Pedro (atlas): Playful, energetic, wearing backwards cap
  if (personality === 'atlas') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="44" height="44" rx="15" fill="#FFE8DE" stroke={accentHex} strokeWidth="2.5" />
        {/* Shoulders */}
        <path d="M11 45C11 37 16.5 33 24 33C31.5 33 37 37 37 45" fill={accentHex} />
        <path d="M19 33.5C21 36 27 36 29 33.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        {/* Head */}
        <circle cx="24" cy="23.5" r="10.5" fill="#F7C5A8" />
        {/* Cheek blush */}
        <circle cx="17" cy="25.5" r="1.8" fill="#FF8E8E" fillOpacity="0.45" />
        <circle cx="31" cy="25.5" r="1.8" fill="#FF8E8E" fillOpacity="0.45" />
        {/* Cap */}
        <path d="M13 20C13 13.5 18 10 24 10C30 10 35 13.5 35 20H13Z" fill="#FF6268" />
        <path d="M32 18.5H39.5C40.5 18.5 41 19.5 40 20.5H32V18.5Z" fill="#DF4349" />
        {/* Hair tuft */}
        <path d="M13.5 20C14 17.5 16.5 17 18.5 18.5C19.5 17 22 17 23.5 18.5" fill="#4A3228" />
        {/* Eyes */}
        {mood === 'happy' ? (
          <>
            <path d="M18 23C19 21.5 21 21.5 22 23" stroke="#2B231D" strokeWidth="2" strokeLinecap="round" />
            <path d="M26 23C27 21.5 29 21.5 30 23" stroke="#2B231D" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="20" cy="23" r="1.6" fill="#2B231D" />
            <circle cx="28" cy="23" r="1.6" fill="#2B231D" />
          </>
        )}
        {/* Mouth */}
        {mood === 'oops' ? (
          <circle cx="24" cy="28" r="2.2" fill="#2B231D" />
        ) : mood === 'happy' ? (
          <path d="M19.5 26.8C21 29.8 27 29.8 28.5 26.8Z" fill="#2B231D" />
        ) : (
          <path d="M20 27C22 29 26 29 28 27" stroke="#2B231D" strokeWidth="2" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  // Júlia (nexus): Calm, friendly, round glasses + lilac hairband
  if (personality === 'nexus') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="44" height="44" rx="15" fill="#F0E8FF" stroke={accentHex} strokeWidth="2.5" />
        {/* Back hair */}
        <path d="M11 26C11 15 16.5 10 24 10C31.5 10 37 15 37 26V34H11V26Z" fill="#5D3F37" />
        {/* Shoulders */}
        <path d="M11 45C11 37 16.5 33 24 33C31.5 33 37 37 37 45" fill={accentHex} />
        {/* Face */}
        <circle cx="24" cy="24" r="10" fill="#FAD2BD" />
        {/* Bangs */}
        <path d="M14 21C15 15 19.5 12.5 24 12.5C28.5 12.5 33 15 34 21C30.5 18.5 26.5 17.5 24 18C21.5 17.5 17.5 18.5 14 21Z" fill="#5D3F37" />
        {/* Hairband */}
        <path d="M15 16.5C18 13.5 30 13.5 33 16.5" stroke="#A78BFA" strokeWidth="2.8" strokeLinecap="round" />
        {/* Round Glasses */}
        <circle cx="19.8" cy="23.5" r="3.4" stroke="#2B231D" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.25" />
        <circle cx="28.2" cy="23.5" r="3.4" stroke="#2B231D" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.25" />
        <line x1="23.2" y1="23.5" x2="24.8" y2="23.5" stroke="#2B231D" strokeWidth="1.6" />
        {/* Eyes */}
        {mood === 'happy' ? (
          <>
            <path d="M18.4 23.6C19.2 22.4 20.4 22.4 21.2 23.6" stroke="#2B231D" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M26.8 23.6C27.6 22.4 28.8 22.4 29.6 23.6" stroke="#2B231D" strokeWidth="1.7" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="19.8" cy="23.6" r="1.4" fill="#2B231D" />
            <circle cx="28.2" cy="23.6" r="1.4" fill="#2B231D" />
          </>
        )}
        {/* Mouth */}
        {mood === 'oops' ? (
          <ellipse cx="24" cy="28.5" rx="2" ry="1.6" fill="#2B231D" />
        ) : mood === 'happy' ? (
          <path d="M20.5 27.5C22 29.8 26 29.8 27.5 27.5" stroke="#2B231D" strokeWidth="1.9" strokeLinecap="round" />
        ) : (
          <path d="M21 27.8C22.5 29.2 25.5 29.2 27 27.8" stroke="#2B231D" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  // Lucas (orion): Balanced, friendly, curly hair + cozy collar
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="15" fill="#E6F4EE" stroke={accentHex} strokeWidth="2.5" />
      {/* Shoulders */}
      <path d="M11 45C11 37 16.5 33 24 33C31.5 33 37 37 37 45" fill={accentHex} />
      <path d="M18 33.5L24 38L30 33.5" fill="#FFFFFF" fillOpacity="0.85" />
      {/* Face */}
      <circle cx="24" cy="24" r="10.2" fill="#E2A985" />
      {/* Curly dark hair */}
      <path
        d="M13.5 21C13 15 16.5 10.5 24 10.5C31.5 10.5 35 15 34.5 21C32.5 17.5 29 16 24 16.5C19 16 15.5 17.5 13.5 21Z"
        fill="#2F2623"
      />
      <circle cx="17" cy="14" r="3" fill="#2F2623" />
      <circle cx="24" cy="12" r="3.2" fill="#2F2623" />
      <circle cx="31" cy="14" r="3" fill="#2F2623" />
      {/* Blush */}
      <circle cx="17.2" cy="25.8" r="1.7" fill="#FF8E8E" fillOpacity="0.38" />
      <circle cx="30.8" cy="25.8" r="1.7" fill="#FF8E8E" fillOpacity="0.38" />
      {/* Eyes */}
      {mood === 'happy' ? (
        <>
          <path d="M18.2 23.2C19.2 21.8 21 21.8 22 23.2" stroke="#2B231D" strokeWidth="2" strokeLinecap="round" />
          <path d="M26 23.2C27 21.8 28.8 21.8 29.8 23.2" stroke="#2B231D" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="20" cy="23.2" r="1.5" fill="#2B231D" />
          <circle cx="28" cy="23.2" r="1.5" fill="#2B231D" />
        </>
      )}
      {/* Mouth */}
      {mood === 'oops' ? (
        <circle cx="24" cy="28" r="2" fill="#2B231D" />
      ) : mood === 'happy' ? (
        <path d="M19.8 26.8C21.5 29.5 26.5 29.5 28.2 26.8" stroke="#2B231D" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M20.5 27.3C22.2 28.8 25.8 28.8 27.5 27.3" stroke="#2B231D" strokeWidth="1.9" strokeLinecap="round" />
      )}
    </svg>
  );
};
