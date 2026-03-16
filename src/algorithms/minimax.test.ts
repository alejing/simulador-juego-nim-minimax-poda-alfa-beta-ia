import { describe, it, expect } from 'vitest';
import { generateGameTree } from './treeGenerator';
import { simulateMinimax } from './minimax';
import type { NimState } from '../features/nim/types';

describe('Minimax Algorithm', () => {
    it('should correctly evaluate a forced win for MAX', () => {
        // [1] piece left, MAX's turn. 
        // MAX takes 1 piece, game over. State becomes [0] with MIN's turn. Min will realize MAX took the last piece.
        const state: NimState = { piles: [1], playerTurn: 'MAX' };
        const root = generateGameTree(state);
        
        const sim = simulateMinimax(root);
        
        // El valor minimax en la raíz debería ser +1 (MAX gana)
        expect(sim.evaluatedTree.value).toBe(1);
    });

    it('should correctly evaluate a forced win for MIN', () => {
        // [1] piece left, MIN's turn.
        // MIN takes 1 piece, game over. MIN wins.
        const state: NimState = { piles: [1], playerTurn: 'MIN' };
        const root = generateGameTree(state);
        
        const sim = simulateMinimax(root);
        
        // El valor minimax en la raíz debería ser -1 (MIN gana)
        expect(sim.evaluatedTree.value).toBe(-1);
    });

    it('should propagate utility upwards on a small tree [1, 2] MAX to move', () => {
        const state: NimState = { piles: [1, 2], playerTurn: 'MAX' };
        // MAX can take 1 from pile 0 -> [0, 2]
        // MAX can take 1 from pile 1 -> [1, 1]
        // MAX can take 2 from pile 1 -> [1, 0]
        // For [1,1] MIN will take 1, leaving [0,1] for MAX -> MAX wins (Value = +1)
        // For [1,0] MIN will take 1, leaving [0,0] for MAX -> MIN wins (Value = -1)
        // Since MAX has at least one path to win, the root should evaluate to +1.
        
        const root = generateGameTree(state, 5);
        const sim = simulateMinimax(root);
        
        expect(sim.evaluatedTree.value).toBe(1); // MAX should win if plays optimally
        
        // Verificamos que al menos un hijo tenga valor +1 (la mejor jugada para MAX)
        const bestChildValue = sim.evaluatedTree.children.some(c => c.value === 1);
        expect(bestChildValue).toBe(true);

        // Verificamos que se haya generado historial de evaluación
        expect(sim.steps.length).toBeGreaterThan(0);
        
        // El último step debería ser el resultado de la raíz
        const lastStep = sim.steps[sim.steps.length - 1];
        expect(lastStep.nodeId).toBe(root.id);
        expect(lastStep.type).toBe('RESULT_COMPUTED');
        expect(lastStep.currentValue).toBe(1);
    });
});
