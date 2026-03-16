import { useState, useMemo, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Info, AlertTriangle, Maximize2, Minimize2 } from 'lucide-react';
import type { NimState, Player } from './features/nim/types';
import { generateGameTree } from './algorithms/treeGenerator';
import { simulateMinimax } from './algorithms/minimax';
import { simulateAlphaBeta } from './algorithms/alphabeta';
import type { EvaluationStep } from './algorithms/minimax';
import { NimTree } from './components/tree/NimTree';
import './App.css';

function App() {
  const [pilesInput, setPilesInput] = useState('1, 3');
  const [playerTurn, setPlayerTurn] = useState<Player>('MAX');
  const [algorithm, setAlgorithm] = useState<'Minimax' | 'Alpha-Beta'>('Minimax');
  
  // Validation State
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Simulation states
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showPanels, setShowPanels] = useState(true);
  const playSpeedMs = 500; // time between steps during auto-play
  
  // Parse and validate state
  const currentState = useMemo((): NimState | null => {
    const piles = pilesInput.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n > 0);
    
    // Safety check: NIM tree grows factorially/exponentially. If we have > 12 stones total, it might crash the browser.
    const sum = piles.reduce((a, b) => a + b, 0);
    if (sum > 14) {
      return null; // Return null to flag invalid state
    }
    
    return {
      piles: piles.length > 0 ? piles : [1, 3],
      playerTurn
    };
  }, [pilesInput, playerTurn]);

  // Handle setting error message outside of render cycle securely via useEffect
  useEffect(() => {
    const piles = pilesInput.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n > 0);
    const sum = piles.reduce((a, b) => a + b, 0);
    if (sum > 14) {
      setErrorMsg(`¡Advertencia! Hay ${sum} piezas en total. Árboles con más de 14 piezas generarán millones de nodos y pueden congelar tu navegador de forma irrecuperable. Por favor, reduce la cantidad.`);
    } else {
      setErrorMsg(null);
    }
  }, [pilesInput]);

  // Generate Base Tree
  const rawGameTree = useMemo(() => {
    if (!currentState) {
      // Return a dummy small tree if state is invalid so the UI doesn't break
      return generateGameTree({ piles: [1], playerTurn: 'MAX' }, 2);
    }
    return generateGameTree(currentState, 14); // Allow up to depth 14 logically now that sum is capped
  }, [currentState]);

  // Generate Trace
  const simulationData = useMemo(() => {
    if (algorithm === 'Alpha-Beta') {
      return simulateAlphaBeta(rawGameTree);
    }
    return simulateMinimax(rawGameTree);
  }, [rawGameTree, algorithm]);

  // Derived visible tree based on current step index (playback state)
  const visibleTree = useMemo(() => {
    // We deep clone the raw tree to progressively inject calculated values
    const tree = JSON.parse(JSON.stringify(rawGameTree));
    const activeSteps = simulationData.steps.slice(0, currentStepIndex + 1);

    // Apply recorded states onto the tree nodes with recursive pruning awarenes
    const applyNodeStep = (node: any, isBranchPruned: boolean = false) => {
      // Look for the last step that touched this node
      const nodeSteps = activeSteps.filter(s => s.nodeId === node.id);
      
      node.isPruned = isBranchPruned;
      
      if (nodeSteps.length > 0) {
        const lastStep = nodeSteps[nodeSteps.length - 1];
        node.value = lastStep.currentValue;
        node.isEvaluating = lastStep.type === 'EVALUATING';
        node.alpha = lastStep.currentAlpha;
        node.beta = lastStep.currentBeta;
      } else {
        node.value = null; // Blank if not reached yet
        node.isEvaluating = false;
        node.alpha = undefined;
        node.beta = undefined;
      }
      
      // If this node triggered a PRUNED step during the active replay, 
      // all of its unvisited children are effectively the ones being pruned.
      const triggeredCutoff = nodeSteps.some(s => s.type === 'PRUNED' || s.explanation?.includes('Corte'));

      const visibleChildren: any[] = [];

      node.children.forEach((child: any) => {
         const childSteps = activeSteps.filter(s => s.nodeId === child.id);
         const shouldPruneChild = isBranchPruned || (triggeredCutoff && childSteps.length === 0);
         
         // A child node is visible if it has been evaluated OR it was pruned
         const isChildVisible = childSteps.length > 0 || shouldPruneChild;

         if (isChildVisible) {
           applyNodeStep(child, shouldPruneChild);
           visibleChildren.push(child);
         }
      });
      
      node.children = visibleChildren;
      node.children = visibleChildren;
    };

    applyNodeStep(tree, false);
    
    // Si la simulación está completa, marcamos el "camino óptimo"
    if (currentStepIndex >= simulationData.steps.length - 1 && tree.value !== null) {
      const markOptimal = (n: any) => {
        n.isOptimalMove = true;
        if (n.children && n.children.length > 0) {
           const bestChild = n.children.find((c: any) => c.value === n.value && !c.isPruned);
           if (bestChild) {
             markOptimal(bestChild);
           }
        }
      };
      
      const bestChild = tree.children.find((c: any) => c.value === tree.value && !c.isPruned);
      if (bestChild) {
        markOptimal(bestChild);
      }
    }

    return tree;
  }, [rawGameTree, simulationData, currentStepIndex]);

  // Navigation commands
  const resetSimulation = () => {
    setCurrentStepIndex(-1);
    setIsPlaying(false);
  };

  const advanceStep = () => {
    setCurrentStepIndex(prev => {
      if (prev >= simulationData.steps.length - 1) {
        setIsPlaying(false);
        return prev;
      }
      return prev + 1;
    });
  };

  const traverseBackwards = () => {
    setCurrentStepIndex(prev => Math.max(prev - 1, -1));
    setIsPlaying(false);
  };

  const toggleAutoPlay = () => {
    if (currentStepIndex >= simulationData.steps.length - 1) {
      // Restart from beginning if hitting play at the very end
      setCurrentStepIndex(0);
    }
    setIsPlaying(!isPlaying);
  };
  
  // Autoplay Effect Hook
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (isPlaying) {
      intervalId = setInterval(() => {
        advanceStep();
      }, playSpeedMs);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isPlaying, simulationData.steps.length]);
  
  // Teclado (Keyboard Shortcuts)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Evitar que las teclas afecten cuando el usuario está escribiendo en el input
      if (document.activeElement?.tagName === 'INPUT') return;

      if (e.key === 'ArrowRight') {
        advanceStep();
      } else if (e.key === 'ArrowLeft') {
        traverseBackwards();
      } else if (e.key === ' ') {
        e.preventDefault(); // Mute background scroll
        toggleAutoPlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentStepIndex, simulationData.steps.length]); // Dependencies to ensure closures get latest state

  const loadExample = () => {
    setPilesInput('2, 2, 3');
    setAlgorithm('Alpha-Beta');
    setPlayerTurn('MAX');
    setCurrentStepIndex(-1);
    setIsPlaying(false);
  };

  const currentStepInfo: EvaluationStep | null = 
      currentStepIndex >= 0 ? simulationData.steps[currentStepIndex] : null;

  return (
    <div className="container">
      {/* HEADER */}
      <header className="top-header">
        <div className="header-left">
          <h1>Simulador del Juego de NIM</h1>
          <p>Visualización de Minimax y Alfa-Beta</p>
        </div>
        <div className="header-right">
          <div className="header-controls">
            <span>Algoritmo</span>
            <select 
              className="algo-select" 
              value={algorithm} 
              onChange={(e) => {
                setAlgorithm(e.target.value as 'Minimax' | 'Alpha-Beta');
                setCurrentStepIndex(-1); // Reset simul. on change
              }}
            >
              <option value="Minimax">Minimax</option>
              <option value="Alpha-Beta">Alpha-Beta</option>
            </select>
          </div>
          <button 
            className="btn-secondary" 
            onClick={() => setShowPanels(!showPanels)}
            title={showPanels ? "Ocultar Paneles" : "Mostrar Paneles"}
            style={{ padding: '0.4rem 0.6rem', display: 'flex', alignItems: 'center' }}
          >
            {showPanels ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
          </button>
          <button className="btn-secondary" onClick={resetSimulation}>Reiniciar</button>
          <button className="btn-primary" onClick={loadExample}>Cargar Ejemplo</button>
        </div>
      </header>

      {/* WORKSPACE */}
      <main className="main-workspace">
        
        {/* LEFT SIDEBAR: Settings & Metrics */}
        {showPanels && (
          <aside className="sidebar-panel">
          
          <div className="sidebar-section">
            <h2 className="section-title">Estado Inicial</h2>
            <label className="input-label">Pilas (separadas por comas)</label>
            <input 
              type="text" 
              className="text-input" 
              value={pilesInput}
              onChange={(e) => setPilesInput(e.target.value)}
            />
            <div className="pill-group">
              <button className="pill" onClick={() => setPilesInput('1, 3')}>[1,3]</button>
              <button className="pill" onClick={() => setPilesInput('1, 3, 5')}>[1,3,5]</button>
              <button className="pill" onClick={() => setPilesInput('2, 2, 3')}>[2,2,3]</button>
            </div>
          </div>

          <div className="sidebar-section">
            <h2 className="section-title">Jugador Inicial</h2>
            <div className="toggle-group">
              <button 
                className={`toggle-btn ${playerTurn === 'MAX' ? 'active' : ''}`}
                onClick={() => setPlayerTurn('MAX')}
              >
                MAX
              </button>
              <button 
                className={`toggle-btn ${playerTurn === 'MIN' ? 'active' : ''}`}
                onClick={() => setPlayerTurn('MIN')}
              >
                MIN
              </button>
            </div>
          </div>

          {errorMsg && (
            <div style={{ margin: '0 1.5rem', padding: '1rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '4px', color: '#991b1b', fontSize: '0.8rem', display: 'flex', gap: '0.5rem', alignItems: 'start' }}>
               <AlertTriangle size={16} />
               <span>{errorMsg}</span>
            </div>
          )}

          <div className="sidebar-section">
            <h2 className="section-title">Controles de Simulación</h2>
            <button className="btn-generate" onClick={resetSimulation}>Reiniciar Árbol y Simulación</button>
            <div className="playback-controls">
              <button className="playback-btn" onClick={traverseBackwards} disabled={currentStepIndex < 0 || isPlaying} title="Paso Anterior"><SkipBack size={18} /></button>
              <button 
                className="playback-btn" 
                onClick={toggleAutoPlay} 
                title={isPlaying ? "Pausar" : "Auto Reproducir"}
                style={{ background: isPlaying ? '#eff6ff' : 'white', borderColor: isPlaying ? '#3b82f6' : 'var(--border-color)' }}
              >
                {isPlaying ? <Pause size={18} color="#3b82f6"/> : <Play size={18} />}
              </button>
              <button className="playback-btn" onClick={advanceStep} disabled={currentStepIndex >= simulationData.steps.length - 1 || isPlaying} title="Siguiente Paso"><SkipForward size={18} /></button>
            </div>
            <div style={{textAlign: 'center', fontSize: '11px', color: '#94a3b8', marginTop: '10px'}}>
              Paso {currentStepIndex + 1} de {simulationData.steps.length}
            </div>
          </div>

          <div style={{ flex: 1 }}></div>

          <div className="sidebar-section" style={{ borderBottom: 'none', borderTop: '1px solid var(--border-color)' }}>
            <h2 className="section-title">Métricas</h2>
            <div className="metric-row">
              <span>Nodos generados</span>
              <span className="metric-val">{simulationData.nodesGenerated}</span>
            </div>
            <div className="metric-row">
              <span>Nodos visitados</span>
              <span className="metric-val">{currentStepIndex >= simulationData.steps.length - 1 ? simulationData.nodesVisited : '?'}</span>
            </div>
            <div className="metric-row">
              <span>Nodos podados</span>
              {/* Only populated dynamically for AB trace length, but we know total visited difference implicitly or we can show static based on trace */}
              <span className="metric-val pruned-val">{algorithm === 'Alpha-Beta' && currentStepIndex >= simulationData.steps.length - 1 ? simulationData.nodesGenerated - simulationData.nodesVisited : 0}</span>
            </div>
            <div className="metric-row">
              <span>Pasos de Simulación</span>
              <span className="metric-val">{simulationData.steps.length}</span>
            </div>
          </div>

        </aside>
        )}

        {/* CENTER PANEL: Tree Visualization */}
        <section className="tree-workspace">
          {/* We wrap NimTree with a div that fills space so we can get its dimensions if needed later */}
          <div style={{ width: '100%', height: '100%' }}>
            {/* Hardcoded 800x600 for now, later we'll make it responsive */}
            <NimTree data={visibleTree} width={1000} height={800} />
          </div>

          <div className="tree-legend">
            <div className="legend-item"><div className="legend-dot dot-max"></div> MAX</div>
            <div className="legend-item"><div className="legend-dot dot-min"></div> MIN</div>
            <div className="legend-item"><div className="legend-dot dot-leaf"></div> Hoja</div>
            <div className="legend-item"><div className="legend-dot dot-pruned"></div> Podado</div>
            <div className="legend-item"><div className="legend-dot dot-optimal"></div> Mejor Jugada</div>
          </div>
        </section>

        {/* RIGHT SIDEBAR: Explanation */}
        {showPanels && (
          <aside className="sidebar-panel right-panel">
          
          <div className="sidebar-section">
            <h2 className="section-title">Paso Actual</h2>
            <div className="eval-status" style={{ background: currentStepInfo?.type === 'RESULT_COMPUTED' ? '#dcfce7' : (currentState ? '#eff6ff' : '#fee2e2'), color: currentStepInfo?.type === 'RESULT_COMPUTED' ? '#166534' : (currentState ? '#1e3a8a' : '#991b1b') }}>
              {!currentState ? 'Estado Inválido / Peligroso' : (currentStepInfo 
                 ? (currentStepInfo.type === 'EVALUATING' ? 'Evaluando Nodo' : 'Utilidad Calculada') 
                 : 'Simulación Lista')}
            </div>
          </div>

          <div className="sidebar-section">
            <h2 className="section-title">Valores del Nodo ({algorithm})</h2>
            <div className="node-values-grid">
              <div className="val-box">
                <span className="val-label">Alpha</span>
                <span className="val-number val-alpha">
                  {currentStepInfo?.currentAlpha === -Infinity ? '-∞' : currentStepInfo?.currentAlpha !== undefined ? currentStepInfo.currentAlpha : '-∞'}
                </span>
              </div>
              <div className="val-box">
                <span className="val-label">Beta</span>
                <span className="val-number val-beta">
                  {currentStepInfo?.currentBeta === Infinity ? '+∞' : currentStepInfo?.currentBeta !== undefined ? currentStepInfo.currentBeta : '+∞'}
                </span>
              </div>
              <div className="val-box">
                <span className="val-label">Valor</span>
                <span className="val-number val-score">
                    {currentStepInfo?.currentValue !== null && currentStepInfo?.currentValue !== undefined
                      ? (currentStepInfo.currentValue > 0 ? '+1' : currentStepInfo.currentValue < 0 ? '-1' : '0') 
                      : '?'}
                </span>
              </div>
            </div>
          </div>

          <div className="sidebar-section" style={{ flex: 1 }}>
            <h2 className="section-title">Explicación</h2>
            <div className="explanation-box">
              <p>{currentStepInfo?.explanation || `Presiona el botón avanzar (>>) para iniciar la simulación de evaluación con ${algorithm}.`}</p>
              
              {currentStepInfo?.type === 'PRUNED' && (
                <div className="prune-alert" style={{ display: 'block' }}>
                  ¡Corte detectado! La rama secundaria y sus descendientes serán descartados (podados) por ser innecesarios.
                </div>
              )}
            </div>
          </div>

          <div className="footer-tip">
            <Info size={14} style={{ flexShrink: 0 }} /> Usa las flechas [←] y [→] de tu teclado para avanzar/retroceder la simulación, o [Espacio] para pausar/reproducir.
          </div>

        </aside>
        )}

      </main>
    </div>
  );
}

export default App;
