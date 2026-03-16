import type { NimState, NimMove, Player } from './types';

/**
 * Returns the opponent of the current player.
 */
export const getOpponent = (player: Player): Player => {
  return player === 'MAX' ? 'MIN' : 'MAX';
};

/**
 * Checks if the game is over (all piles are empty).
 * En el NIM clásico normal, quien toma la última ficha GANA.
 * O a la inversa dependiendo de la variante (Misère).
 * Aquí usaremos NIM normal: quien toma la última ficha GANA.
 */
export const isTerminalState = (state: NimState): boolean => {
  return state.piles.every((pile) => pile === 0);
};

/**
 * Returns the winner if the game is over.
 * Si el estado es terminal, significa que el jugador ANTERIOR tomó la última ficha.
 * Por lo tanto, el jugador anterior es el ganador.
 */
export const getWinner = (state: NimState): Player | null => {
  if (!isTerminalState(state)) return null;
  // If we are at a terminal state and it's 'MAX's turn, it means 'MIN' took the last piece.
  // So 'MIN' wins.
  return getOpponent(state.playerTurn);
};

/**
 * Generates all possible valid moves for a given state.
 */
export const getPossibleMoves = (state: NimState): NimMove[] => {
  const moves: NimMove[] = [];
  if (isTerminalState(state)) return moves;

  for (let i = 0; i < state.piles.length; i++) {
    const pileCount = state.piles[i];
    // Can remove from 1 up to all items in the pile
    for (let removedCount = 1; removedCount <= pileCount; removedCount++) {
      moves.push({ pileIndex: i, removedCount });
    }
  }
  return moves;
};

/**
 * Applies a move to a state and returns the new state (immutable).
 */
export const applyMove = (state: NimState, move: NimMove): NimState => {
  if (state.piles[move.pileIndex] < move.removedCount) {
    throw new Error('Invalid move: Not enough items in the pile.');
  }

  const newPiles = [...state.piles];
  newPiles[move.pileIndex] -= move.removedCount;

  return {
    piles: newPiles,
    playerTurn: getOpponent(state.playerTurn),
  };
};
