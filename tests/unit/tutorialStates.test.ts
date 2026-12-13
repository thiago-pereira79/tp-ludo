import {describe, expect, it} from 'vitest';
import {validateInvariants} from '../../src/core/rules/ludoRules';
import {buildTutorialState, resolveBotDisplayName} from '../../src/features/tutorial/tutorialStates';

describe('Tutorial Sandbox States & Opponent Display Names', () => {
  it('builds all tutorial steps 0..4 without throwing illegal move errors and keeps board invariants valid', () => {
    const s0 = buildTutorialState(0);
    expect(validateInvariants(s0)).toEqual([]);
    expect(s0.pieces['red-0'].step).toBe(-1);

    const s1 = buildTutorialState(1);
    expect(validateInvariants(s1)).toEqual([]);
    expect(s1.pieces['red-0'].step).toBe(0);

    const s2 = buildTutorialState(2);
    expect(validateInvariants(s2)).toEqual([]);
    expect(s2.pieces['red-0'].step).toBe(8);

    const s3 = buildTutorialState(3);
    expect(validateInvariants(s3)).toEqual([]);
    expect(s3.pieces['red-0'].step).toBe(14);
    expect(s3.pieces['green-0'].step).toBe(-1);

    const s4 = buildTutorialState(4);
    expect(validateInvariants(s4)).toEqual([]);
    expect(s4.pieces['red-0'].step).toBe(56);
    expect(s4.pieces['red-0'].status).toBe('finished');
  });

  it('resolves legacy and current personality IDs to Pedro, Júlia, and Lucas', () => {
    expect(resolveBotDisplayName('atlas', 'Atlas')).toBe('Pedro');
    expect(resolveBotDisplayName('nexus', 'Nexus')).toBe('Júlia');
    expect(resolveBotDisplayName('orion', 'Orion')).toBe('Lucas');
  });
});
