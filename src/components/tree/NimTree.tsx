import React, { useMemo, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { TreeNode } from '../../features/nim/types';
import './NimTree.css';

interface NimTreeProps {
  data: TreeNode;
  width?: number;
  height?: number;
}

export const NimTree: React.FC<NimTreeProps> = ({ data, width = 800, height = 600 }) => {
  const margin = { top: 40, right: 40, bottom: 40, left: 40 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !gRef.current) return;

    const svg = d3.select(svgRef.current);
    const g = d3.select(gRef.current);

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Initial transform to center the tree slightly
    const initialTransform = d3.zoomIdentity.translate(0, 0).scale(1);
    svg.call(zoom.transform, initialTransform);
    
  }, [width, height]);

  const { nodes, links } = useMemo(() => {
    // 1. Convertir la data al formato de d3-hierarchy
    const root = d3.hierarchy<TreeNode>(data);

    // 2. Crear el layout de árbol (tree o flex tree). tree() deja distancias fijas.
    const treeLayout = d3.tree<TreeNode>().size([innerWidth, innerHeight]);
    
    // 3. Ejecutar el layout para calcular las (x, y) de cada nodo
    const layoutNode = treeLayout(root);

    return {
      nodes: layoutNode.descendants(),
      links: layoutNode.links(),
    };
  }, [data, innerWidth, innerHeight]);

  return (
    <div className="nim-tree-container" style={{ width, height }}>
      <svg width="100%" height="100%" ref={svgRef} style={{ cursor: 'grab' }}>
        {/* Outer G intercepts the zooming/panning scaling transforms without blowing up internal coordinates */}
        <g ref={gRef}>
          {/* Inner G keeps our layout margins safe */}
          <g transform={`translate(${margin.left},${margin.top})`}>
          {/* Dibujar los enlaces (líneas conectivas entre nodos) */}
          {links.map((link, i) => {
            const pathData = `
              M ${link.source.x},${link.source.y}
              L ${link.target.x},${link.target.y}
            `;
            return (
                <path
                  key={`link-${i}`}
                  d={pathData}
                  fill="none"
                  strokeWidth={link.target.data.isOptimalMove ? 3 : 2}
                  className={link.target.data.isPruned ? 'link-pruned' : link.target.data.isOptimalMove ? 'link-optimal' : 'link-active'}
                />
            );
          })}

          {/* Dibujar los nodos */}
          {nodes.map((node) => {
            const { x, y, data: nodeData } = node;
            const isMax = nodeData.state.playerTurn === 'MAX';
            const isLeaf = nodeData.isTerminal;
            const isPruned = nodeData.isPruned;
            const isEvaluating = nodeData.isEvaluating;
            const isOptimal = nodeData.isOptimalMove;
            
            return (
              <g key={nodeData.id} transform={`translate(${x},${y})`} className={`node-group ${isEvaluating ? 'evaluating' : ''}`}>
                
                {/* Shapes based on node type */}
                <title>
                  Estado: [{nodeData.state.piles.join(', ')}]{'\n'}
                  Turno: {nodeData.state.playerTurn}{'\n'}
                  {nodeData.value !== null ? `Valor Calculado: ${nodeData.value}` : 'Sin evaluar'}
                  {isPruned ? '\n(Podado por Alfa-Beta)' : ''}
                </title>

                {isMax || isLeaf ? (
                   <circle 
                     r={18} 
                     className={`node-circle ${isPruned ? 'pruned' : isOptimal ? 'optimal' : isLeaf ? 'leaf' : 'max'}`} 
                   />
                ) : (
                   <rect 
                     x={-18} 
                     y={-18} 
                     width={36} 
                     height={36} 
                     className={`node-rect ${isPruned ? 'pruned' : isOptimal ? 'optimal' : 'min'}`}
                   />
                )}
                
                {/* Texto: Estado del montón */}
                <text
                  className="node-state-text"
                  dy=".3em"
                  textAnchor="middle"
                >
                  [{nodeData.state.piles.join(',')}]
                </text>

                {/* Etiqueta del Turno (arriba del nodo) */}
                {!isLeaf && (
                  <text
                    className="node-turn-label"
                    y={-28}
                    textAnchor="middle"
                  >
                    {isMax ? 'MAX' : 'MIN'}
                  </text>
                )}

                {/* Texto: Valor Minimax (si está calculado) */}
                {nodeData.value !== null && (
                  <text
                    className="node-value-text"
                    y={34}
                    textAnchor="middle"
                  >
                    V={nodeData.value > 0 ? '+1' : nodeData.value < 0 ? '-1' : '0'}
                  </text>
                )}

                {/* Texto: Valor Alfa (si existe y no es hoja) */}
                {!isLeaf && nodeData.alpha !== undefined && (
                  <text className="node-alpha-text" y={48} textAnchor="middle">
                    α: {nodeData.alpha === -Infinity ? '-∞' : nodeData.alpha > 0 ? '+1' : nodeData.alpha < 0 ? '-1' : '0'}
                  </text>
                )}

                {/* Texto: Valor Beta (si existe y no es hoja) */}
                {!isLeaf && nodeData.beta !== undefined && (
                  <text className="node-beta-text" y={60} textAnchor="middle">
                    β: {nodeData.beta === Infinity ? '+∞' : nodeData.beta > 0 ? '+1' : nodeData.beta < 0 ? '-1' : '0'}
                  </text>
                )}
              </g>
            );
          })}
          </g>
        </g>
      </svg>
    </div>
  );
};
