import type { TreeNode, NimState, NimMove } from '../features/nim/types';
import { getPossibleMoves, applyMove, isTerminalState } from '../features/nim/nimLogic';

let nodeIdCounter = 0;

/**
 * Generates the full game tree (or up to a valid terminal state) for NIM.
 * Note: NIM trees can grow exponentially. It's recommended to use small initial states.
 */
export const generateGameTree = (
    initialState: NimState,
    maxDepth: number = 15 // Safety limit for visualizer
): TreeNode => {
    nodeIdCounter = 0; // Reset counter for new tree
    
    return buildNode(initialState, null, 0, maxDepth);
};

const buildNode = (
    state: NimState,
    moveLeadingToState: NimMove | null,
    currentDepth: number,
    maxDepth: number
): TreeNode => {
    const id = `node-${nodeIdCounter++}`;
    const isTerminal = isTerminalState(state);
    
    const node: TreeNode = {
        id,
        state,
        move: moveLeadingToState,
        children: [],
        isTerminal,
        value: null
    };

    if (isTerminal || currentDepth >= maxDepth) {
        return node;
    }

    const possibleMoves = getPossibleMoves(state);
    
    // Generamos recursivamente los hijos
    for (const move of possibleMoves) {
        const nextState = applyMove(state, move);
        const childNode = buildNode(nextState, move, currentDepth + 1, maxDepth);
        node.children.push(childNode);
    }

    return node;
};
