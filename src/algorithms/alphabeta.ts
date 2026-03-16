import type { TreeNode } from '../features/nim/types';
import { getWinner } from '../features/nim/nimLogic';
import type { EvaluationStep, SimulationResult } from './minimax';

/**
 * Función pura que calcula Minimax con Poda Alfa-Beta de manera recursiva.
 * Al mismo tiempo, genera el árbol modificado de resultados y la lista de pasos para animar.
 */
export const simulateAlphaBeta = (rootNode: TreeNode): SimulationResult => {
    // Clonación profunda del árbol de entrada para no mutar el referencial inicial UI
    const tree = JSON.parse(JSON.stringify(rootNode)) as TreeNode;
    
    const steps: EvaluationStep[] = [];
    let visitedCount = 0;
    let prunedCount = 0; // Contaremos explícitamente cortes directos de ramas

    const getTerminalUtility = (node: TreeNode): number => {
        const winner = getWinner({ piles: node.state.piles, playerTurn: node.state.playerTurn });
        if (winner === 'MAX') return 1;
        if (winner === 'MIN') return -1;
        return 0;
    };

    /**
     * Marca un subárbol completo como podado (isPruned = true),
     * esto sirve para renderizar las ramas en gris.
     */
    const markAsPruned = (node: TreeNode) => {
        node.isPruned = true;
        for (const child of node.children) {
            markAsPruned(child);
        }
    };

    /**
     * Función recursiva principal
     */
    const solveAlphaBeta = (node: TreeNode, alpha: number, beta: number): number => {
        visitedCount++;

        const isMaxNode = node.state.playerTurn === 'MAX';
        
        // Registrar visita al nodo
        steps.push({
            type: 'EVALUATING',
            nodeId: node.id,
            explanation: `El algoritmo visita el nodo. Es el turno de ${node.state.playerTurn}. Alfa: ${alpha === -Infinity ? '-∞' : alpha}, Beta: ${beta === Infinity ? '+∞' : beta}`,
            currentAlpha: alpha,
            currentBeta: beta,
            currentValue: node.value || null
        });

        // Caso Base
        if (node.isTerminal || node.children.length === 0) {
            const utility = getTerminalUtility(node);
            node.value = utility;
            
            steps.push({
                type: 'RESULT_COMPUTED',
                nodeId: node.id,
                explanation: `Nodo terminal. El ganador es ${getWinner(node.state) || 'Desconocido'}. Utilidad asignada: ${utility}.`,
                currentAlpha: alpha,
                currentBeta: beta,
                currentValue: utility
            });
            return utility;
        }

        // Caso Recursivo
        let bestValue = isMaxNode ? -Infinity : Infinity;
        let localAlpha = alpha;
        let localBeta = beta;

        for (let i = 0; i < node.children.length; i++) {
            const child = node.children[i];
            
            const childValue = solveAlphaBeta(child, localAlpha, localBeta);

            if (isMaxNode) {
                bestValue = Math.max(bestValue, childValue);
                localAlpha = Math.max(localAlpha, bestValue);
                
                // Actualizar log para mostrar cambio de Alpha
                steps.push({
                    type: 'EVALUATING',
                    nodeId: node.id,
                    explanation: `MAX actualiza el mejor valor a ${bestValue} y su Alfa a ${localAlpha === -Infinity ? '-∞' : localAlpha}.`,
                    currentAlpha: localAlpha,
                    currentBeta: localBeta,
                    currentValue: bestValue
                });

                if (localBeta <= localAlpha) {
                    prunedCount += (node.children.length - 1 - i);
                    // Marcar los hijos restantes como podados
                    for (let p = i + 1; p < node.children.length; p++) {
                        markAsPruned(node.children[p]);
                    }
                    steps.push({
                        type: 'PRUNED',
                        nodeId: node.id,
                        explanation: `Corte Beta detectado (Beta ${localBeta} <= Alfa ${localAlpha}). ¡Se podan las ramas restantes!`,
                        currentAlpha: localAlpha,
                        currentBeta: localBeta,
                        currentValue: bestValue
                    });
                    break;
                }
            } else {
                bestValue = Math.min(bestValue, childValue);
                localBeta = Math.min(localBeta, bestValue);
                
                steps.push({
                    type: 'EVALUATING',
                    nodeId: node.id,
                    explanation: `MIN actualiza el mejor valor a ${bestValue} y su Beta a ${localBeta === Infinity ? '+∞' : localBeta}.`,
                    currentAlpha: localAlpha,
                    currentBeta: localBeta,
                    currentValue: bestValue
                });

                if (localBeta <= localAlpha) {
                    prunedCount += (node.children.length - 1 - i);
                    // Marcar los hijos restantes como podados
                    for (let p = i + 1; p < node.children.length; p++) {
                        markAsPruned(node.children[p]);
                    }
                    steps.push({
                        type: 'PRUNED',
                        nodeId: node.id,
                        explanation: `Corte Alfa detectado (Beta ${localBeta} <= Alfa ${localAlpha}). ¡Se podan las ramas restantes!`,
                        currentAlpha: localAlpha,
                        currentBeta: localBeta,
                        currentValue: bestValue
                    });
                    break;
                }
            }
        }

        node.value = bestValue;
        
        steps.push({
            type: 'RESULT_COMPUTED',
            nodeId: node.id,
            explanation: `${isMaxNode ? 'MAX' : 'MIN'} terminó de evaluar hijos. Valor final seleccionado: ${bestValue}.`,
            currentAlpha: alpha, // The alpha that was passed down here originally, though we could show local if we want
            currentBeta: beta,
            currentValue: bestValue
        });

        return bestValue;
    };

    solveAlphaBeta(tree, -Infinity, Infinity);

    // Contamos los nodos del árbol para generar las estadísticas
    let totalGenerated = 0;
    const countNodes = (root: TreeNode) => {
        totalGenerated++;
        for (const child of root.children) {
            countNodes(child);
        }
    };
    countNodes(tree);

    return {
        evaluatedTree: tree,
        steps,
        nodesVisited: visitedCount,
        nodesGenerated: totalGenerated
    };
};
