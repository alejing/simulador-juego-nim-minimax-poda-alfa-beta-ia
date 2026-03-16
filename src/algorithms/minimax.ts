import type { TreeNode } from '../features/nim/types';
import { getWinner } from '../features/nim/nimLogic';

/**
 * Representa un momento particular en la simulación del algoritmo.
 * Sirve para la visualización del "Paso a paso".
 */
export interface EvaluationStep {
    type: 'EVALUATING' | 'RESULT_COMPUTED' | 'PRUNED';
    nodeId: string;
    explanation: string;
    // Estado de los valores EN ESTE MOMENTO EXACTO en el nodo
    currentAlpha?: number; 
    currentBeta?: number;
    currentValue: number | null;
}

/**
 * Estructura de retorno de la simulación del árbol completo.
 */
export interface SimulationResult {
    evaluatedTree: TreeNode; // Un clon del árbol original pero con los campos 'value' rellenados
    steps: EvaluationStep[]; // Lista lineal de todos los eventos ocurridos para poder animarlos
    nodesVisited: number;
    nodesGenerated: number; // Esto ya nos lo dio el generador del árbol, pero lo podemos rastrear
}

/**
 * SIMULADOR DE MINIMAX - NÚCLEO ALGORÍTMICO
 * ---------------------------------------------------------
 * Este archivo contiene la implementación pura del algoritmo Minimax clásico
 * adaptado para propósitos didácticos. A diferencia de un evaluador estándar,
 * esta función no solo devuelve el "mejor valor", sino que inyecta su progreso 
 * en una variable reactiva (`steps`) paso a paso.
 * 
 * Conceptos clave para alumnos:
 * 1. MAX busca maximizar el resultado (+1).
 * 2. MIN busca minimizar el resultado (-1).
 * 3. La recursividad viaja hasta abajo (hojas), evalúa, y sube (propaga).
 */

/**
 * Función pura que calcula Minimax de manera recursiva.
 * Al mismo tiempo, genera el árbol modificado de resultados y la lista de pasos para animar.
 */
export const simulateMinimax = (rootNode: TreeNode): SimulationResult => {
    // Clonación profunda del árbol de entrada para no mutar el referencial inicial UI.
    const tree = JSON.parse(JSON.stringify(rootNode)) as TreeNode;
    
    const steps: EvaluationStep[] = [];
    let visitedCount = 0;

    /**
     * Calcula la utilidad de las hojas.
     * En Nim Clásico normal: gana quien toma la última pieza. 
     * Retorno: +1 si la hoja favorece a MAX. -1 si la hoja favorece a MIN.
     */
    const getTerminalUtility = (node: TreeNode): number => {
        const winner = getWinner({ piles: node.state.piles, playerTurn: node.state.playerTurn });
        if (winner === 'MAX') return 1;
        if (winner === 'MIN') return -1;
        return 0; // Por si acaso hay empates visuales o error, pero Nim no empata.
    };

    /**
     * Recursive Minimax solver that populates the tree and logs steps.
     */
    const solveMinimax = (node: TreeNode): number => {
        visitedCount++;

        // PASO 1: Anunciar que estamos evaluando el nodo actual
        const isMaxNode = node.state.playerTurn === 'MAX';
        steps.push({
            type: 'EVALUATING',
            nodeId: node.id,
            explanation: `El algoritmo visita el nodo. Es el turno de ${node.state.playerTurn}.`,
            currentValue: node.value || null
        });

        // ==========================================
        // CASO BASE: Nodos Terminales (Hojas del Árbol)
        // ==========================================
        // Si el juego ha terminado en este punto, no hay más hijos que explorar.
        // Calculamos directamente quién ganó y asignamos +1 si ganó MAX, o -1 si ganó MIN.
        if (node.isTerminal || node.children.length === 0) {
            const utility = getTerminalUtility(node);
            node.value = utility;
            
            steps.push({
                type: 'RESULT_COMPUTED',
                nodeId: node.id,
                explanation: `Nodo terminal alcanzado. El ganador es ${getWinner(node.state) || 'Desconocido'}. Utilidad asignada: ${utility}.`,
                currentValue: utility
            });
            return utility;
        }

        // ==========================================
        // CASO RECURSIVO: Propagación hacia las hojas
        // ==========================================
        // Definimos el peor escenario inicial para iniciar las comparaciones:
        // Si juega MAX, su peor escenario es -Infinito (para poder superarlo).
        // Si juega MIN, su peor escenario es +Infinito (para poder bajarlo).
        let bestValue = isMaxNode ? -Infinity : Infinity;

        // Iteramos sobre todos los universos paralelos (hijos) derivados de esta jugada
        for (const child of node.children) {
            const childValue = solveMinimax(child);
            
            // Si es el turno de MAX, elige el camino con el valor más grande (+1)
            // Si es el turno de MIN, elige el camino con el valor más pequeño (-1)
            if (isMaxNode) {
                bestValue = Math.max(bestValue, childValue);
            } else {
                bestValue = Math.min(bestValue, childValue);
            }
        }

        // Nodo completamente evaluado, guardamos bestValue en el nodo.
        node.value = bestValue;
        
        steps.push({
            type: 'RESULT_COMPUTED',
            nodeId: node.id,
            explanation: `${isMaxNode ? 'MAX' : 'MIN'} seleccionó el mejor valor posible de sus hijos: ${bestValue}.`,
            currentValue: bestValue
        });

        return bestValue;
    };

    solveMinimax(tree);

    return {
        evaluatedTree: tree,
        steps,
        nodesVisited: visitedCount,
        nodesGenerated: countNodes(tree)
    };
};

const countNodes = (root: TreeNode): number => {
    let count = 1;
    for (const child of root.children) {
        count += countNodes(child);
    }
    return count;
};
