import React, { useRef, useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';

const CELL_SIZE = 200;
const LINE_WIDTH = 4;
const STROKE_COLOR = '#000';
const BG_COLOR = '#fff';

interface Props {
  characterCount: number;
  enabled: boolean;
}

export interface DrawingCanvasHandle {
  clear: () => void;
  toDataURL: () => string;
  disable: () => void;
}

export const DrawingCanvasComponent = forwardRef<DrawingCanvasHandle, Props>(
  ({ characterCount, enabled }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const cellsRef = useRef<Array<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; drawing: boolean }>>([]);
    const enabledRef = useRef(enabled);

    useEffect(() => {
      enabledRef.current = enabled;
    }, [enabled]);

    const clearCell = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = LINE_WIDTH;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = STROKE_COLOR;
    }, []);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      // Clean up old cells
      container.innerHTML = '';
      cellsRef.current = [];

      for (let i = 0; i < characterCount; i++) {
        const canvas = document.createElement('canvas');
        canvas.width = CELL_SIZE;
        canvas.height = CELL_SIZE;
        canvas.style.touchAction = 'none';
        const ctx = canvas.getContext('2d')!;
        const cell = { canvas, ctx, drawing: false };

        clearCell(ctx, canvas);

        const getPos = (e: MouseEvent | Touch) => {
          const rect = canvas.getBoundingClientRect();
          return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        };

        canvas.addEventListener('mousedown', (e) => {
          if (!enabledRef.current) return;
          cell.drawing = true;
          const p = getPos(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        });
        canvas.addEventListener('mousemove', (e) => {
          if (!enabledRef.current || !cell.drawing) return;
          const p = getPos(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        });
        canvas.addEventListener('mouseup', () => { cell.drawing = false; });
        canvas.addEventListener('mouseleave', () => { cell.drawing = false; });

        canvas.addEventListener('touchstart', (e) => {
          if (!enabledRef.current) return;
          e.preventDefault();
          cell.drawing = true;
          const p = getPos(e.touches[0]);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        });
        canvas.addEventListener('touchmove', (e) => {
          if (!enabledRef.current || !cell.drawing) return;
          e.preventDefault();
          const p = getPos(e.touches[0]);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        });
        canvas.addEventListener('touchend', (e) => {
          e.preventDefault();
          cell.drawing = false;
        });

        cellsRef.current.push(cell);
        container.appendChild(canvas);
      }
    }, [characterCount, clearCell]);

    useImperativeHandle(ref, () => ({
      clear() {
        for (const cell of cellsRef.current) {
          cell.ctx.beginPath();
          clearCell(cell.ctx, cell.canvas);
        }
      },
      toDataURL() {
        const cells = cellsRef.current;
        const totalWidth = cells.length * CELL_SIZE;
        const combined = document.createElement('canvas');
        combined.width = totalWidth;
        combined.height = CELL_SIZE;
        const cctx = combined.getContext('2d')!;
        cells.forEach((c, i) => cctx.drawImage(c.canvas, i * CELL_SIZE, 0));
        return combined.toDataURL('image/png');
      },
      disable() {
        enabledRef.current = false;
      },
    }), [clearCell]);

    return <div ref={containerRef} className="canvas-container" />;
  }
);

DrawingCanvasComponent.displayName = 'DrawingCanvasComponent';
