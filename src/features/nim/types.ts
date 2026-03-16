export type Player = 'MAX' | 'MIN';

export interface NimState {
  piles: number[]; // e.g., [1, 3, 5]
  playerTurn: Player;
}

export interface NimMove {
  pileIndex: number;
  removedCount: number;
}

// Resulting state after a move or just the evaluation
export interface NimStateInfo {
  state: NimState;
  isTerminal: boolean;
  winner: Player | null; // Null if not terminal
}

export interface TreeNode {
  id: string;                // ej: "node-0" para identificarlo en las animaciones
  state: NimState;
  move: NimMove | null;      // qué jugada llevó a este nodo (null si es la raíz)
  children: TreeNode[];      // posibles estados futuros
  isTerminal: boolean;       // true si el juego acabó aquí
  value: number | null;      // Valor Minimax calculado (ej. +1 o -1), null si no se ha evaluado
  isEvaluating?: boolean;    // Para resaltado en UI cuando el algoritmo evalua
  alpha?: number;            // Alfa temporal
  beta?: number;             // Beta temporal
  isPruned?: boolean;        // Si la poda de Alfa-Beta descartó explorar sus hijos (o a este mismo)
  isEvaluated?: boolean;     // True si la evaluación final ha terminado temporalmente
  isOptimalMove?: boolean;   // True si este nodo forma parte del camino de la mejor jugada
}
