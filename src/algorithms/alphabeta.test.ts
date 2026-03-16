import { describe, it, expect } from 'vitest';
import { generateGameTree } from './treeGenerator';
import { simulateAlphaBeta } from './alphabeta';
import { simulateMinimax } from './minimax';
import type { NimState } from '../features/nim/types';

describe('Alpha-Beta Pruning Algorithm', () => {
    it('should evaluate the identical final utility at the root as Minimax', () => {
        // Para un juego con múltiples ramas evaluaremos ambas y compararemos
        const state: NimState = { piles: [1, 2, 3], playerTurn: 'MAX' };
        
        // Limit depth to 5 for test speed
        const rootMinimax = generateGameTree(state, 5);
        const rootAlphaBeta = generateGameTree(state, 5);
        
        const simMimax = simulateMinimax(rootMinimax);
        const simAB = simulateAlphaBeta(rootAlphaBeta);
        
        // El valor final elegido en la raíz debe ser matemáticamente idéntico
        expect(simAB.evaluatedTree.value).toBe(simMimax.evaluatedTree.value);
    });

    it('should visit fewer nodes than pure Minimax on a complex tree', () => {
        const state: NimState = { piles: [1, 2, 3], playerTurn: 'MAX' };
        
        const rootMinimax = generateGameTree(state, 10);
        const rootAlphaBeta = generateGameTree(state, 10);
        
        const simMimax = simulateMinimax(rootMinimax);
        const simAB = simulateAlphaBeta(rootAlphaBeta);
        
        // Alpha-Beta tiene que visitar estrictamente menos nodos que minimax puro para este árbol
        expect(simAB.nodesVisited).toBeLessThan(simMimax.nodesVisited);
    });

    it('should mark pruned nodes correctly in the tree output', () => {
        // [2, 2] usually presents pruning opportunities early
        const state: NimState = { piles: [2, 2], playerTurn: 'MAX' };
        const root = generateGameTree(state, 5);
        
        const simAB = simulateAlphaBeta(root);
        
        // Function to find if any node is pruned in the tree
        const hasPrunedNodes = (node: any): boolean => {
            if (node.isPruned) return true;
            return node.children.some(hasPrunedNodes);
        };

        expect(hasPrunedNodes(simAB.evaluatedTree)).toBe(true);
    });
});
