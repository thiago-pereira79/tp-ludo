import {AIPersonalityId, AIPersonalityProfile} from '../../types/game';

export const AI_PERSONALITIES: Record<AIPersonalityId, AIPersonalityProfile> = {
  atlas: {
    id: 'atlas',
    name: 'Pedro',
    titleKey: 'ai.personalities.atlas.title',
    taglineKey: 'ai.personalities.atlas.tagline',
    descriptionKey: 'ai.personalities.atlas.description',
    weights: {
      capture: 145,
      finish: 85,
      exitBase: 65,
      enterHomeStretch: 48,
      landSafe: 24,
      leaveSafePenalty: -10,
      riskPenalty: -45,
      progressFactor: 1.25,
      extraTurnBonus: 36,
    },
  },
  nexus: {
    id: 'nexus',
    name: 'Júlia',
    titleKey: 'ai.personalities.nexus.title',
    taglineKey: 'ai.personalities.nexus.tagline',
    descriptionKey: 'ai.personalities.nexus.description',
    weights: {
      capture: 85,
      finish: 95,
      exitBase: 55,
      enterHomeStretch: 72,
      landSafe: 64,
      leaveSafePenalty: -38,
      riskPenalty: -95,
      progressFactor: 0.95,
      extraTurnBonus: 22,
    },
  },
  orion: {
    id: 'orion',
    name: 'Lucas',
    titleKey: 'ai.personalities.orion.title',
    taglineKey: 'ai.personalities.orion.tagline',
    descriptionKey: 'ai.personalities.orion.description',
    weights: {
      capture: 112,
      finish: 92,
      exitBase: 62,
      enterHomeStretch: 60,
      landSafe: 44,
      leaveSafePenalty: -22,
      riskPenalty: -68,
      progressFactor: 1.1,
      extraTurnBonus: 30,
    },
  },
};

export function getPersonalityProfile(id: AIPersonalityId): AIPersonalityProfile {
  return AI_PERSONALITIES[id];
}
