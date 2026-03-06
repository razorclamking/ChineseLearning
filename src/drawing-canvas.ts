export interface DrawingCanvas {
  enable(characterCount: number): void;
  disable(): void;
  clear(): void;
  getCellCount(): number;
  getImageData(): ImageData;
  toDataURL(): string;
  onSubmit(callback: (imageData: string) => void): void;
}

interface CellState {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  drawing: boolean;
}

const CELL_SIZE = 200;
const LINE_WIDTH = 4;
const STROKE_COLOR = "#000";
const BACKGROUND_COLOR = "#fff";

export function createDrawingCanvas(container: HTMLElement): DrawingCanvas {
  let cells: CellState[] = [];
  let submitCallback: ((imageData: string) => void) | null = null;
  let enabled = false;

  function clearCell(cell: CellState): void {
    cell.ctx.fillStyle = BACKGROUND_COLOR;
    cell.ctx.fillRect(0, 0, cell.canvas.width, cell.canvas.height);
  }

  function getPointerPos(
    canvas: HTMLCanvasElement,
    e: MouseEvent | Touch
  ): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function setupCellEvents(cell: CellState): void {
    const { canvas, ctx } = cell;

    // --- Mouse events ---
    canvas.addEventListener("mousedown", (e: MouseEvent) => {
      if (!enabled) return;
      cell.drawing = true;
      const pos = getPointerPos(canvas, e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    });

    canvas.addEventListener("mousemove", (e: MouseEvent) => {
      if (!enabled || !cell.drawing) return;
      const pos = getPointerPos(canvas, e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    });

    canvas.addEventListener("mouseup", () => {
      cell.drawing = false;
    });

    canvas.addEventListener("mouseleave", () => {
      cell.drawing = false;
    });

    // --- Touch events ---
    canvas.addEventListener("touchstart", (e: TouchEvent) => {
      if (!enabled) return;
      e.preventDefault();
      cell.drawing = true;
      const touch = e.touches[0];
      const pos = getPointerPos(canvas, touch);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    });

    canvas.addEventListener("touchmove", (e: TouchEvent) => {
      if (!enabled || !cell.drawing) return;
      e.preventDefault();
      const touch = e.touches[0];
      const pos = getPointerPos(canvas, touch);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    });

    canvas.addEventListener("touchend", (e: TouchEvent) => {
      e.preventDefault();
      cell.drawing = false;
    });
  }

  function createCell(): CellState {
    const canvas = document.createElement("canvas");
    canvas.width = CELL_SIZE;
    canvas.height = CELL_SIZE;
    canvas.style.border = "1px solid #ccc";
    canvas.style.margin = "0 4px";
    canvas.style.touchAction = "none";

    const ctx = canvas.getContext("2d")!;
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = STROKE_COLOR;

    const cell: CellState = { canvas, ctx, drawing: false };
    clearCell(cell);
    setupCellEvents(cell);
    return cell;
  }

  function enable(characterCount: number): void {
    // Remove any existing cells
    disable();

    for (let i = 0; i < characterCount; i++) {
      const cell = createCell();
      cells.push(cell);
      container.appendChild(cell.canvas);
    }
    enabled = true;
  }

  function disable(): void {
    enabled = false;
    for (const cell of cells) {
      cell.canvas.remove();
    }
    cells = [];
  }

  function clear(): void {
    for (const cell of cells) {
      cell.ctx.beginPath();
      clearCell(cell);
      // Restore stroke settings after clearing
      cell.ctx.lineWidth = LINE_WIDTH;
      cell.ctx.lineCap = "round";
      cell.ctx.lineJoin = "round";
      cell.ctx.strokeStyle = STROKE_COLOR;
    }
  }

  function getCellCount(): number {
    return cells.length;
  }

  function getImageData(): ImageData {
    const totalWidth = cells.length * CELL_SIZE;
    const combinedCanvas = document.createElement("canvas");
    combinedCanvas.width = totalWidth;
    combinedCanvas.height = CELL_SIZE;
    const combinedCtx = combinedCanvas.getContext("2d")!;

    for (let i = 0; i < cells.length; i++) {
      combinedCtx.drawImage(cells[i].canvas, i * CELL_SIZE, 0);
    }

    return combinedCtx.getImageData(0, 0, totalWidth, CELL_SIZE);
  }

  function toDataURL(): string {
    const totalWidth = cells.length * CELL_SIZE;
    const combinedCanvas = document.createElement("canvas");
    combinedCanvas.width = totalWidth;
    combinedCanvas.height = CELL_SIZE;
    const combinedCtx = combinedCanvas.getContext("2d")!;

    for (let i = 0; i < cells.length; i++) {
      combinedCtx.drawImage(cells[i].canvas, i * CELL_SIZE, 0);
    }

    return combinedCanvas.toDataURL("image/png");
  }

  function onSubmit(callback: (imageData: string) => void): void {
    submitCallback = callback;
  }

  return {
    enable,
    disable,
    clear,
    getCellCount,
    getImageData,
    toDataURL,
    onSubmit,
  };
}
