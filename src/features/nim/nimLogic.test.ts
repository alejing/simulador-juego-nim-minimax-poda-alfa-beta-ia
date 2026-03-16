import { describe, it, expect } from 'vitest';
import { getPossibleMoves, applyMove, isTerminalState, getWinner } from './nimLogic';
import type { NimState } from './types';

describe('NIM Game Logic', () => {
    it('should correctly identify terminal states', () => {
        const nonTerminal: NimState = { piles: [0, 1], playerTurn: 'MAX' };
        const terminal: NimState = { piles: [0, 0], playerTurn: 'MIN' };
        
        expect(isTerminalState(nonTerminal)).toBe(false);
        expect(isTerminalState(terminal)).toBe(true);
    });

    it('should correctly determine the winner', () => {
        // En estado terminal, gana el jugador anterior (el que nos dejó en este estado de [0,0])
        const stateWhereMaxWon: NimState = { piles: [0, 0], playerTurn: 'MIN' }; // Le toca a MIN, pero ya no hay fichas, así que MAX tomó la última.
        const stateWhereMinWon: NimState = { piles: [0, 0], playerTurn: 'MAX' }; // Le toca a MAX, no hay fichas, MIN tomó la última.
        const nonTerminal: NimState = { piles: [1, 2], playerTurn: 'MAX' };

        expect(getWinner(stateWhereMaxWon)).toBe('MAX');
        expect(getWinner(stateWhereMinWon)).toBe('MIN');
        expect(getWinner(nonTerminal)).toBe(null);
    });

    it('should generate all valid moves for a state', () => {
        const state: NimState = { piles: [1, 2], playerTurn: 'MAX' };
        const moves = getPossibleMoves(state);
        
        expect(moves).toHaveLength(3); // Quitar 1 del montón 0; Quitar 1 del montón 1; Quitar 2 del montón 1
        expect(moves).toContainEqual({ pileIndex: 0, removedCount: 1 });
        expect(moves).toContainEqual({ pileIndex: 1, removedCount: 1 });
        expect(moves).toContainEqual({ pileIndex: 1, removedCount: 2 });
    });

    it('should correctly apply a move and change turn', () => {
        const state: NimState = { piles: [1, 2], playerTurn: 'MAX' };
        const move = { pileIndex: 1, removedCount: 2 };
        
        const nextState = applyMove(state, move);
        
        expect(nextState.piles).toEqual([1, 0]);
        // Validar el cambio de turno rigurosamente
        expect(nextState.playerTurn).toBe('MIN');
    });

    it('should not mutate the original state when applying a move', () => {
         const state: NimState = { piles: [1, 2], playerTurn: 'MAX' };
         const move = { pileIndex: 0, removedCount: 1 };
         applyMove(state, move);
         
         expect(state.piles).toEqual([1, 2]); // Original debe seguir igual
         expect(state.playerTurn).toBe('MAX');
    });
});
