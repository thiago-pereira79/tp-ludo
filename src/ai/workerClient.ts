import {
  AIDecision,
  AIDifficulty,
  AIPersonalityId,
  GameState,
  LabBotSlotConfig,
  LabExperimentResult,
  PlayerColor,
} from '../types/game';
import {computeBotDecision} from './algorithms/botDecisionEngine';
import type {AIWorkerRequest, AIWorkerResponse} from '../workers/ai.worker';

let sharedWorker: Worker | null = null;

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(new URL('../workers/ai.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      return null;
    }
  }
  return sharedWorker;
}

export interface PendingDecisionHandle {
  promise: Promise<AIDecision>;
  cancel: () => void;
}

/**
 * Computes bot decision asynchronously in Web Worker for heavy levels (4 & 5),
 * or synchronously with immediate resolution for lightweight levels (1-3),
 * with safe fallback and cancellation support.
 */
export function requestBotDecisionAsync(
  state: GameState,
  params: {
    personality: AIPersonalityId;
    difficulty: AIDifficulty;
    botId: string;
    botName: string;
  },
): PendingDecisionHandle {
  let cancelled = false;
  const requestId = `dec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // Levels 1..3 execute in < 1ms cleanly without worker messaging overhead
  if (params.difficulty <= 3) {
    return {
      cancel: () => {
        cancelled = true;
      },
      promise: Promise.resolve().then(() => {
        if (cancelled) {
          throw new Error('Cancelled');
        }
        return computeBotDecision(state, {
          personality: params.personality,
          difficulty: params.difficulty,
          botId: params.botId,
          botName: params.botName,
        });
      }),
    };
  }

  const worker = getWorker();
  if (!worker) {
    return {
      cancel: () => {
        cancelled = true;
      },
      promise: Promise.resolve().then(() => {
        if (cancelled) throw new Error('Cancelled');
        return computeBotDecision(state, {
          personality: params.personality,
          difficulty: params.difficulty,
          botId: params.botId,
          botName: params.botName,
          isCancelled: () => cancelled,
        });
      }),
    };
  }

  let cleanupListener: (() => void) | null = null;

  const promise = new Promise<AIDecision>((resolve, reject) => {
    const onMessage = (event: MessageEvent<AIWorkerResponse>) => {
      const msg = event.data;
      if (msg.requestId !== requestId) return;
      cleanupListener?.();
      if (cancelled) {
        reject(new Error('Cancelled'));
        return;
      }
      if (msg.type === 'MOVE_DECISION') {
        resolve(msg.decision);
      } else if (msg.type === 'ERROR') {
        // Fallback to guaranteed valid move if worker throws
        try {
          resolve(
            computeBotDecision(state, {
              personality: params.personality,
              difficulty: 3,
              botId: params.botId,
              botName: params.botName,
            }),
          );
        } catch (err) {
          reject(err);
        }
      }
    };

    const onError = () => {
      cleanupListener?.();
      if (cancelled) {
        reject(new Error('Cancelled'));
        return;
      }
      resolve(
        computeBotDecision(state, {
          personality: params.personality,
          difficulty: 3,
          botId: params.botId,
          botName: params.botName,
        }),
      );
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    cleanupListener = () => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
    };

    const req: AIWorkerRequest = {
      type: 'DECIDE_MOVE',
      requestId,
      state,
      personality: params.personality,
      difficulty: params.difficulty,
      botId: params.botId,
      botName: params.botName,
      simulationBudget: params.difficulty === 5 ? 240 : 96,
      timeBudgetMs: params.difficulty === 5 ? 750 : 480,
    };
    worker.postMessage(req);
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      cleanupListener?.();
      const cancelMsg: AIWorkerRequest = {type: 'CANCEL', requestId};
      worker.postMessage(cancelMsg);
    },
  };
}

export interface LabSimulationHandle {
  promise: Promise<LabExperimentResult>;
  cancel: () => void;
}

export function runLabSimulationInWorker(
  params: {
    experimentId: string;
    seed: number;
    matchesCount: number;
    slots: Record<PlayerColor, LabBotSlotConfig>;
    simulationBudget?: number;
  },
  onProgress: (completed: number, total: number) => void,
): LabSimulationHandle {
  const worker = getWorker();
  const requestId = `lab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (!worker) {
    return {
      cancel: () => {},
      promise: Promise.reject(new Error('Web Workers are unavailable in this browser.')),
    };
  }

  let cleanup: (() => void) | null = null;

  const promise = new Promise<LabExperimentResult>((resolve, reject) => {
    const onMessage = (event: MessageEvent<AIWorkerResponse>) => {
      const msg = event.data;
      if (msg.requestId !== requestId) return;
      if (msg.type === 'LAB_PROGRESS') {
        onProgress(msg.completed, msg.total);
      } else if (msg.type === 'LAB_COMPLETE') {
        cleanup?.();
        resolve(msg.result);
      } else if (msg.type === 'ERROR') {
        cleanup?.();
        reject(new Error(msg.message));
      }
    };

    const onError = (err: ErrorEvent) => {
      cleanup?.();
      reject(new Error(err.message || 'Worker execution error'));
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    cleanup = () => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
    };

    const req: AIWorkerRequest = {
      type: 'RUN_LAB_SIMULATION',
      requestId,
      ...params,
    };
    worker.postMessage(req);
  });

  return {
    promise,
    cancel: () => {
      const cancelReq: AIWorkerRequest = {type: 'CANCEL', requestId};
      worker.postMessage(cancelReq);
    },
  };
}
