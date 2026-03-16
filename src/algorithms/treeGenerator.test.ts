import { describe, it, expect } from 'vitest';
import { generateGameTree } from './treeGenerator';
import type { NimState } from '../features/nim/types';

describe('Tree Generator', () => {
    it('should generate a trivial single-node tree for state [0, 0]', () => {
        const initialState: NimState = { piles: [0, 0], playerTurn: 'MAX' };
        const root = generateGameTree(initialState);
        
        expect(root.children).toHaveLength(0);
        expect(root.isTerminal).toBe(true);
        expect(root.id).toBe('node-0');
    });

    it('should generate a tree for state [1, 2] and validate turns alternative', () => {
        const initialState: NimState = { piles: [1, 2], playerTurn: 'MAX' };
        const root = generateGameTree(initialState, 10);
        
        expect(root.children).toHaveLength(3); // (0,1), (1,1), (1,2)
        expect(root.state.playerTurn).toBe('MAX');
        expect(root.isTerminal).toBe(false);

        // Validating the turn alternated to MIN in all children
        for (const child of root.children) {
            expect(child.state.playerTurn).toBe('MIN');
        }

        // Example: child 0 is taking 1 from pile 0 -> state [0, 2]
        const child02 = root.children.find(c => c.state.piles[0] === 0 && c.state.piles[1] === 2);
        expect(child02).toBeDefined();
        if (child02) {
             // From [0, 2] moving to min, MIN has 2 options: remove 1 or 2 from pile 1.
             expect(child02.children).toHaveLength(2);
             // Both grandchildren should belong to MAX's turn
             expect(child02.children[0].state.playerTurn).toBe('MAX');
        }
    });

    it('should respect the max depth parameter', () => {
        // Un gran árbol inicial, por ejemplo [3, 4, 5] es demasiado grande,
        // pero probaremos limitando la profundidad a 1.
        const initialState: NimState = { piles: [3, 4, 5], playerTurn: 'MAX' };
        const rootDepth1 = generateGameTree(initialState, 1);
        
        // Depth 1 means only root and its 1 level of children are generated?
        // Wait, currentDepth=0 at root. If maxDepth=1, when it generates children, those are at depth 1.
        // buildNode returns early if currentDepth >= maxDepth.
        // So the root's children will have .children = [] because currentDepth=1 >= maxDepth=1.
        expect(rootDepth1.children.length).toBeGreaterThan(0);
        
        // Verify that grandchildren don't exist
        for (const child of rootDepth1.children) {
            expect(child.children).toHaveLength(0);
        }
    });
});
