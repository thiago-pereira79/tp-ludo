import React, {useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {
  BASE_YARD_COORDS,
  FINISH_GOAL_COORDS,
  HOME_STRETCH_COORDS,
  MAIN_TRACK_COORDS,
  STAR_SAFE_INDICES,
  START_TRACK_INDEX,
  getCoordForStep,
} from '../../core/board/boardMap';
import {PLAYER_COLOR_TOKENS} from '../../design-system/tokens';
import {
  BoardPosition,
  LegalMove,
  PLAYER_COLORS_CLOCKWISE,
  Piece,
  PlayerColor,
} from '../../types/game';

interface LudoBoardSVGProps {
  pieces: Record<string, Piece>;
  legalMoves?: readonly LegalMove[];
  activeColor?: PlayerColor;
  isHumanSelecting?: boolean;
  animatingPiece?: {pieceId: string; coord: BoardPosition} | null;
  hoveredPieceId?: string | null;
  selectedPieceId?: string | null;
  showDestinationPreview?: boolean;
  onPieceClick?: (pieceId: string) => void;
  onPieceHover?: (pieceId: string | null) => void;
  className?: string;
}

const CELL = 40; // 15 * 40 = 600 viewBox
const BOARD_SIZE = CELL * 15;

function toPx(coord: BoardPosition): {x: number; y: number} {
  return {
    x: coord.col * CELL + CELL / 2,
    y: coord.row * CELL + CELL / 2,
  };
}

function getBaseBoxOrigin(color: PlayerColor): {x: number; y: number} {
  switch (color) {
    case 'red':
      return {x: 0, y: 0};
    case 'green':
      return {x: 9 * CELL, y: 0};
    case 'yellow':
      return {x: 9 * CELL, y: 9 * CELL};
    case 'blue':
      return {x: 0, y: 9 * CELL};
  }
}

export const LudoBoardSVG: React.FC<LudoBoardSVGProps> = ({
  pieces,
  legalMoves = [],
  activeColor,
  isHumanSelecting = false,
  animatingPiece = null,
  hoveredPieceId = null,
  selectedPieceId = null,
  showDestinationPreview = true,
  onPieceClick,
  onPieceHover,
  className = 'w-full h-full',
}) => {
  const {t} = useTranslation();

  const legalPieceIds = useMemo(
    () => new Set(legalMoves.map((m) => m.pieceId)),
    [legalMoves],
  );

  // Preview target coordinate for hovered or selected piece
  const previewMove = useMemo(() => {
    if (!showDestinationPreview || !isHumanSelecting) return null;
    const targetId = hoveredPieceId ?? selectedPieceId;
    if (!targetId) return null;
    return legalMoves.find((m) => m.pieceId === targetId) ?? null;
  }, [hoveredPieceId, selectedPieceId, legalMoves, showDestinationPreview, isHumanSelecting]);

  // Group pieces sharing the same logical cell coordinate so safe-square/finish co-occupants fan out cleanly
  const renderedPieces = useMemo(() => {
    const groups = new Map<string, Piece[]>();
    const allPieces = Object.values(pieces);

    for (const p of allPieces) {
      if (animatingPiece && animatingPiece.pieceId === p.id) {
        continue;
      }
      const c = getCoordForStep(p.color, p.index, p.step);
      const key = `${c.row.toFixed(2)},${c.col.toFixed(2)}`;
      const arr = groups.get(key) ?? [];
      arr.push(p);
      groups.set(key, arr);
    }

    const positioned: Array<{
      piece: Piece;
      px: number;
      py: number;
      scale: number;
      isLegal: boolean;
    }> = [];

    for (const group of groups.values()) {
      const count = group.length;
      group.forEach((p, idx) => {
        const basePx = toPx(getCoordForStep(p.color, p.index, p.step));
        let dx = 0;
        let dy = 0;
        let scale = 1;

        if (count === 2) {
          scale = 0.8;
          dx = idx === 0 ? -7 : 7;
          dy = idx === 0 ? -4 : 4;
        } else if (count === 3) {
          scale = 0.72;
          const offsets = [
            [0, -8],
            [-8, 6],
            [8, 6],
          ];
          dx = offsets[idx][0];
          dy = offsets[idx][1];
        } else if (count >= 4) {
          scale = 0.66;
          const angle = (idx / count) * Math.PI * 2;
          dx = Math.cos(angle) * 8.5;
          dy = Math.sin(angle) * 8.5;
        }

        positioned.push({
          piece: p,
          px: basePx.x + dx,
          py: basePx.y + dy,
          scale,
          isLegal: isHumanSelecting && legalPieceIds.has(p.id),
        });
      });
    }

    if (animatingPiece && pieces[animatingPiece.pieceId]) {
      const p = pieces[animatingPiece.pieceId];
      const basePx = toPx(animatingPiece.coord);
      positioned.push({
        piece: p,
        px: basePx.x,
        py: basePx.y,
        scale: 1.12,
        isLegal: false,
      });
    }

    // Draw non-legal pieces first, then legal/active/animating pieces on top
    return positioned.sort((a, b) => Number(a.isLegal) - Number(b.isLegal));
  }, [pieces, animatingPiece, isHumanSelecting, legalPieceIds]);

  const startIndexToColor = useMemo(() => {
    const map = new Map<number, PlayerColor>();
    for (const color of PLAYER_COLORS_CLOCKWISE) {
      map.set(START_TRACK_INDEX[color], color);
    }
    return map;
  }, []);

  const previewCoord = previewMove
    ? toPx(
        getCoordForStep(
          previewMove.color,
          pieces[previewMove.pieceId].index,
          previewMove.toStep,
        ),
      )
    : null;

  const previewOriginCoord = previewMove
    ? toPx(
        getCoordForStep(
          previewMove.color,
          pieces[previewMove.pieceId].index,
          previewMove.fromStep,
        ),
      )
    : null;

  return (
    <svg
      viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
      className={`${className} select-none`}
      role={isHumanSelecting ? 'group' : 'img'}
      aria-label="Tabuleiro 15 por 15 do TP LUDO"
    >
      <defs>
        <clipPath id="ludo-board-clip">
          <rect x={0} y={0} width={BOARD_SIZE} height={BOARD_SIZE} rx={24} />
        </clipPath>
      </defs>

      <g clipPath="url(#ludo-board-clip)">
        {/* Outer joyful board surface */}
        <rect
          x={0}
          y={0}
          width={BOARD_SIZE}
          height={BOARD_SIZE}
          fill="#FFFDF9"
        />

        {/* 52 Shared Main Track Cells */}
        {MAIN_TRACK_COORDS.map((pos, idx) => {
          const startColor = startIndexToColor.get(idx);
          const isStar = STAR_SAFE_INDICES.includes(idx);
          const x = pos.col * CELL;
          const y = pos.row * CELL;

          return (
            <g key={`track-${idx}`}>
              <rect
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                fill={
                  startColor
                    ? PLAYER_COLOR_TOKENS[startColor].softBg
                    : isStar
                      ? '#FFF8DF'
                      : '#FFFDF9'
                }
                stroke="#EADBC8"
                strokeWidth={1.1}
              />
              {startColor && (
                <g transform={`translate(${x + CELL / 2}, ${y + CELL / 2})`}>
                  <circle
                    r={12}
                    fill={PLAYER_COLOR_TOKENS[startColor].hex}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="10"
                    fontWeight="800"
                    fill={PLAYER_COLOR_TOKENS[startColor].textOnSolid}
                  >
                    {PLAYER_COLOR_TOKENS[startColor].symbolLabel}
                  </text>
                </g>
              )}
              {isStar && (
                <g transform={`translate(${x + CELL / 2}, ${y + CELL / 2})`}>
                  <path
                    d="M0,-11 L3.1,-3.6 L11,-3.6 L4.6,1.3 L7,9 L0,4.3 L-7,9 L-4.6,1.3 L-11,-3.6 L-3.1,-3.6 Z"
                    fill="#FFC83D"
                    fillOpacity={0.42}
                    stroke="#D49B16"
                    strokeWidth={1.3}
                    strokeLinejoin="round"
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* 4 Exclusive Home Stretches (51..55) */}
        {PLAYER_COLORS_CLOCKWISE.map((color) =>
          HOME_STRETCH_COORDS[color].map((pos, idx) => (
            <rect
              key={`stretch-${color}-${idx}`}
              x={pos.col * CELL}
              y={pos.row * CELL}
              width={CELL}
              height={CELL}
              fill={PLAYER_COLOR_TOKENS[color].hex}
              fillOpacity={0.3 + idx * 0.12}
              stroke="#FFFFFF"
              strokeOpacity={0.85}
              strokeWidth={1.2}
            />
          )),
        )}

        {/* 4 Home Bases (6x6 quadrants) */}
        {PLAYER_COLORS_CLOCKWISE.map((color) => {
          const origin = getBaseBoxOrigin(color);
          const token = PLAYER_COLOR_TOKENS[color];
          const isTurn = activeColor === color;

          return (
            <g key={`base-${color}`}>
              <rect
                x={origin.x}
                y={origin.y}
                width={6 * CELL}
                height={6 * CELL}
                fill={token.hex}
                fillOpacity={isTurn ? 1 : 0.88}
                stroke="#EADBC8"
                strokeWidth={1.2}
              />
              {/* Soft inner white yard */}
              <rect
                x={origin.x + 26}
                y={origin.y + 26}
                width={6 * CELL - 52}
                height={6 * CELL - 52}
                rx={24}
                fill="#FFFFFF"
                stroke={token.hexDark}
                strokeOpacity={0.22}
                strokeWidth={2}
              />
              {BASE_YARD_COORDS[color].map((padCoord, idx) => {
                const c = toPx(padCoord);
                return (
                  <g key={`pad-${color}-${idx}`}>
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={19}
                      fill={token.softBg}
                      stroke={token.hex}
                      strokeOpacity={0.55}
                      strokeWidth={2}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Central 3x3 Arrival House */}
        <g>
          <polygon
            points={`${6 * CELL},${6 * CELL} ${7.5 * CELL},${7.5 * CELL} ${6 * CELL},${9 * CELL}`}
            fill={PLAYER_COLOR_TOKENS.red.hex}
            stroke="#FFFFFF"
            strokeWidth={2}
          />
          <polygon
            points={`${6 * CELL},${6 * CELL} ${9 * CELL},${6 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
            fill={PLAYER_COLOR_TOKENS.green.hex}
            stroke="#FFFFFF"
            strokeWidth={2}
          />
          <polygon
            points={`${9 * CELL},${6 * CELL} ${9 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
            fill={PLAYER_COLOR_TOKENS.yellow.hex}
            stroke="#FFFFFF"
            strokeWidth={2}
          />
          <polygon
            points={`${6 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL} ${9 * CELL},${9 * CELL}`}
            fill={PLAYER_COLOR_TOKENS.blue.hex}
            stroke="#FFFFFF"
            strokeWidth={2}
          />
          <circle
            cx={7.5 * CELL}
            cy={7.5 * CELL}
            r={16}
            fill="#FFFFFF"
            stroke="#EADBC8"
            strokeWidth={2}
          />
          <path
            d={`M${7.5 * CELL} ${7.5 * CELL - 7} L${7.5 * CELL + 2.2} ${7.5 * CELL - 2.2} L${7.5 * CELL + 7} ${7.5 * CELL - 2.2} L${7.5 * CELL + 3.2} ${7.5 * CELL + 1.2} L${7.5 * CELL + 4.6} ${7.5 * CELL + 6.5} L${7.5 * CELL} ${7.5 * CELL + 3.4} L${7.5 * CELL - 4.6} ${7.5 * CELL + 6.5} L${7.5 * CELL - 3.2} ${7.5 * CELL + 1.2} L${7.5 * CELL - 7} ${7.5 * CELL - 2.2} L${7.5 * CELL - 2.2} ${7.5 * CELL - 2.2} Z`}
            fill="#FFC83D"
            stroke="#D49B16"
            strokeWidth={1}
          />
        </g>

        {/* Destination Preview Vector & Ring */}
        {previewMove && previewCoord && previewOriginCoord && (
          <g pointerEvents="none">
            <line
              x1={previewOriginCoord.x}
              y1={previewOriginCoord.y}
              x2={previewCoord.x}
              y2={previewCoord.y}
              stroke={PLAYER_COLOR_TOKENS[previewMove.color].hex}
              strokeWidth={3}
              strokeDasharray="6 5"
              strokeOpacity={0.75}
              strokeLinecap="round"
            />
            <circle
              cx={previewCoord.x}
              cy={previewCoord.y}
              r={16}
              fill={PLAYER_COLOR_TOKENS[previewMove.color].hex}
              fillOpacity={0.22}
              stroke={PLAYER_COLOR_TOKENS[previewMove.color].hexDark}
              strokeWidth={2.5}
            />
            {previewMove.capture && (
              <circle
                cx={previewCoord.x}
                cy={previewCoord.y}
                r={21}
                fill="none"
                stroke="#FF6268"
                strokeWidth={2.5}
                strokeDasharray="4 3"
              />
            )}
          </g>
        )}

        {/* 16 Sculpted Joyful Board Pawns */}
        {renderedPieces.map(({piece, px, py, scale, isLegal}) => {
          const token = PLAYER_COLOR_TOKENS[piece.color];
          const isSelected = selectedPieceId === piece.id || hoveredPieceId === piece.id;
          const pieceNum = piece.index + 1;
          const label = `${t(`colors.${piece.color}`)} ${t('common.pieceLabel', {num: pieceNum})}`;

          return (
            <g
              key={piece.id}
              transform={`translate(${px}, ${py}) scale(${scale})`}
              onClick={isLegal && onPieceClick ? () => onPieceClick(piece.id) : undefined}
              onMouseEnter={isLegal && onPieceHover ? () => onPieceHover(piece.id) : undefined}
              onMouseLeave={isLegal && onPieceHover ? () => onPieceHover(null) : undefined}
              onKeyDown={
                isLegal && onPieceClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPieceClick(piece.id);
                      }
                    }
                  : undefined
              }
              tabIndex={isLegal ? 0 : -1}
              role={isLegal ? 'button' : undefined}
              aria-label={isLegal ? label : undefined}
              className={isLegal ? 'cursor-pointer' : 'pointer-events-none'}
            >
              {/* Generous touch target */}
              {isLegal && <circle r={22} fill="transparent" />}

              {/* Legal move highlight halo */}
              {isLegal && (
                <circle
                  r={19}
                  fill="#FFFFFF"
                  fillOpacity={0.5}
                  stroke={isSelected ? '#2B231D' : token.hexDark}
                  strokeWidth={isSelected ? 3 : 2.5}
                  strokeDasharray={isSelected ? undefined : '4 3'}
                />
              )}

              <g className={isLegal ? 'pawn-available-pulse' : undefined}>
                {/* Soft shadow */}
                <ellipse cx={0} cy={5} rx={13} ry={9.5} fill="#2B231D" fillOpacity={0.22} />

                {/* Sculpted pawn base */}
                <circle
                  cx={0}
                  cy={1}
                  r={14}
                  fill={token.hexDark}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />

                {/* Top dome */}
                <circle cx={0} cy={-2} r={11.5} fill={token.hex} />

                {/* Specular crescent shine */}
                <ellipse
                  cx={-3.5}
                  cy={-6.5}
                  rx={4.5}
                  ry={2.2}
                  transform="rotate(-25 -3.5 -6.5)"
                  fill="#FFFFFF"
                  fillOpacity={0.42}
                />

                {/* Accessible piece number */}
                <text
                  x={0}
                  y={-1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="11"
                  fontWeight="800"
                  fill={token.textOnSolid}
                  style={{fontFamily: 'var(--font-mono)'}}
                >
                  {pieceNum}
                </text>
              </g>
            </g>
          );
        })}
      </g>

      {/* Outer crisp board frame */}
      <rect
        x={1}
        y={1}
        width={BOARD_SIZE - 2}
        height={BOARD_SIZE - 2}
        rx={24}
        fill="none"
        stroke="#D8C3A8"
        strokeWidth={2.5}
      />
    </svg>
  );
};

export {FINISH_GOAL_COORDS};
