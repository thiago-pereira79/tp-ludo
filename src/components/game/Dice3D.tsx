import React from 'react';
import {useTranslation} from 'react-i18next';
import {PLAYER_COLOR_TOKENS} from '../../design-system/tokens';
import {AnimationSpeed, PlayerColor} from '../../types/game';

interface Dice3DProps {
  value: 1 | 2 | 3 | 4 | 5 | 6;
  rolling: boolean;
  speed: AnimationSpeed;
  reducedMotion: boolean;
  accentColor: PlayerColor;
  disabled: boolean;
  onRoll?: () => void;
  sizePx?: number;
}

const FACE_TRANSFORMS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)',
};

const PIP_POSITIONS: Record<1 | 2 | 3 | 4 | 5 | 6, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function renderPips(faceValue: 1 | 2 | 3 | 4 | 5 | 6, accentHex: string) {
  const pips = PIP_POSITIONS[faceValue];
  const isSix = faceValue === 6;
  return pips.map(([cx, cy], idx) => (
    <span
      key={idx}
      style={{
        left: `${cx}%`,
        top: `${cy}%`,
        backgroundColor: isSix ? accentHex : '#2B231D',
      }}
      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
        faceValue === 1 ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5'
      }`}
    />
  ));
}

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rolling,
  speed,
  reducedMotion,
  accentColor,
  disabled,
  onRoll,
  sizePx = 68,
}) => {
  const {t} = useTranslation();
  const colorToken = PLAYER_COLOR_TOKENS[accentColor];
  const half = sizePx / 2;

  const isInstant = reducedMotion || speed === 'instant';
  const cubeTransitionClass = isInstant
    ? 'dice-cube--instant'
    : speed === 'fast'
      ? 'dice-cube--fast'
      : '';

  // Spin dynamically through multi-axis rotation before settling on exact engine `value`
  const targetTransform =
    rolling && !isInstant
      ? 'rotateX(495deg) rotateY(405deg) rotateZ(45deg)'
      : FACE_TRANSFORMS[value];

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={disabled}
      aria-label={`${t('game.rollDice')} (${t('game.diceFaceLabel', {value})})`}
      className={`group relative flex items-center justify-center rounded-3xl p-3 transition-transform focus-visible:ring-2 ${
        disabled
          ? 'cursor-default opacity-85'
          : 'cursor-pointer hover:scale-[1.05] active:scale-[0.95]'
      }`}
    >
      {isInstant ? (
        <div
          style={{width: sizePx, height: sizePx, borderColor: colorToken.hex}}
          className="relative rounded-[16px] border-2 bg-white shadow-md"
        >
          {renderPips(value, colorToken.hex)}
        </div>
      ) : (
        <div className="dice-scene drop-shadow-md" style={{width: sizePx, height: sizePx}}>
          <div
            className={`dice-cube ${cubeTransitionClass}`}
            style={{transform: targetTransform}}
          >
            {/* Face 1 */}
            <div
              className="dice-face border-2 border-[#EADBC8] bg-white shadow-inner"
              style={{transform: `rotateY(0deg) translateZ(${half}px)`}}
            >
              {renderPips(1, colorToken.hex)}
            </div>
            {/* Face 6 */}
            <div
              className="dice-face border-2 border-[#EADBC8] bg-white shadow-inner"
              style={{transform: `rotateY(180deg) translateZ(${half}px)`}}
            >
              {renderPips(6, colorToken.hex)}
            </div>
            {/* Face 3 */}
            <div
              className="dice-face border-2 border-[#EADBC8] bg-white shadow-inner"
              style={{transform: `rotateY(90deg) translateZ(${half}px)`}}
            >
              {renderPips(3, colorToken.hex)}
            </div>
            {/* Face 4 */}
            <div
              className="dice-face border-2 border-[#EADBC8] bg-white shadow-inner"
              style={{transform: `rotateY(-90deg) translateZ(${half}px)`}}
            >
              {renderPips(4, colorToken.hex)}
            </div>
            {/* Face 2 */}
            <div
              className="dice-face border-2 border-[#EADBC8] bg-white shadow-inner"
              style={{transform: `rotateX(90deg) translateZ(${half}px)`}}
            >
              {renderPips(2, colorToken.hex)}
            </div>
            {/* Face 5 */}
            <div
              className="dice-face border-2 border-[#EADBC8] bg-white shadow-inner"
              style={{transform: `rotateX(-90deg) translateZ(${half}px)`}}
            >
              {renderPips(5, colorToken.hex)}
            </div>
          </div>
        </div>
      )}
    </button>
  );
};
