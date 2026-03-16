# 🎮 Simulador del Juego de NIM (Minimax & Alpha-Beta)

![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![D3.js](https://img.shields.io/badge/d3%20js-F9A03C?style=for-the-badge&logo=d3.js&logoColor=white) 

Un visualizador interactivo de vanguardia diseñado didácticamente para ayudar a estudiantes de Inteligencia Artificial (IA) a comprender la mecánica matemática de los algoritmos de búsqueda adversaria en teoría de juegos.

La aplicación permite simular partidas hipotéticas del clásico **Juego de NIM**, generando dinámicamente el árbol de estados y permitiendo una navegación "paso a paso" para auditar en tiempo real cómo evalúan y razonan los algoritmos de **Minimax** y su versión optimizada con **Poda Alfa-Beta**.

![Captura de pantalla del Simulador resolviendo el Juego de NIM](./images/screenshot.png)
<br>

## 🌟 Características Principales

- **Árbol de Juegos Dinámico**: Generación en tiempo real de geometrías de nodos (D3.js) basadas en `Pilas` (ej: `[1, 3]`) y turnos (`MAX`/`MIN`).
- **Navegación Cronológica ⏳**: Motor Reactivo que permite reproducir, pausar, avanzar o retroceder a placer sobre el cálculo algorítmico, como si fuera un video.
- **Transparencia Algorítmica (Rayos-X) 🔬**: Visualización directa de las cotas **Alfa** (Naranja) y **Beta** (Azul) reajustándose constantemente en la periferia de cada rama.
- **Rastro de Oro (Mejor Jugada) 🟡**: Iluminación del sub-trayecto con la táctica óptima al finalizar el cálculo total.
- **Soporte de Atajos por Teclado ⌨️**: Navega cómodamente con las flechas direccionales e iteractúa con la barra espaciadora.

## 🚀 Instalación y Ejecución Local

Necesitarás tener [Node.js](https://nodejs.org/) instalado en tu equipo.

```bash
# 1. Clona el repositorio
git clone <tu-repositorio-url>

# 2. Navega al directorio
cd nim_ai_sim_ag

# 3. Instala todas las dependencias
npm install D3 d3-hierarchy lucide-react (revisa package.json) o npm i

# 4. Inicia el servidor de desarrollo
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

---

## 🤖 Contexto para Agentes de IA Futuros (Developer AI Context)

> **Esta sección es exclusiva para dar contexto rápido a cualquier LLM o Agente de IA que asuma o retome el desarrollo de este código base en el futuro.**

**Arquitectura General del Proyecto:**
- **Stack Tecnológico:** React 18, TypeScript estricto, Vite, y CSS Vanilla puro (sin Tailwind para mayor ligereza de empaquetado y control de micro-animaciones SVG).
- **Core Lógico:**
  - `src/features/nim/nimLogic.ts`: Lógica determinista del juego NIM (movimientos legales, fin de juego).
  - `src/algorithms/treeGenerator.ts`: Expandir un juego completo partiendo de configuraciones como `[2, 2, 3]` usando BFS limitando topes para no bloquear el navegador de DOM.
  - `src/algorithms/minimax.ts` y `alphabeta.ts`: Corazón algorítmico. En lugar de mutar un estado, clonan el árbol y empujan reportes detallados en un arreglo lineal `steps`. Estos pasos permiten a la UI renderizar estados pasados o futuros de simulación temporal reactivamente.
- **Core Visual:**
  - `App.tsx`: Orquestador principal, estado reactivo del reloj (`playback index`) e interconexión de paneles informativos.
  - `src/components/tree/NimTree.tsx`: Renderizador reactivo híbrido. Toma la topología algorítmica y la traza en SVG haciendo uso intensivo de `d3-hierarchy` para posicionamiento matemático y `d3-zoom` para el paneo/zoom libre de lienzo infinito.
- **Reglas de UI Importantes**: Los nodos MAX son círculos. Los nodos MIN son cuadrados. Los nodos hojas en verde marcan resultados finales. Trazos naranjas/oro dictaminan jugadas viables sugeridas para la decisión. No se usa Tailwind CSS.
- **Estado de Tests:** El proyecto tiene validaciones pre-programadas bajo la suite `vitest`. Comando para comprobar sanidad lógica: `npx vitest run`.

Puedes agregar nuevos algoritmos instanciando su función pura al estilo de Minimax, acoplando sus reportes de pasos a `SimulationResult` e integrándolos al Hook de simulación del componente base `App.tsx`.

## 📄 Licencia
Este proyecto es de uso educativo y libre.

---
**Desarrollado por José Alejandro Franco Calderon con el ❤️ para los estudiantes de Inteligencia Artificial.**