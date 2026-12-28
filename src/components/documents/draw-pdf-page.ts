import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

/** iPhone không vẽ được canvas lớn hơn mức này. */
const MAX_CANVAS_PIXELS = 16_000_000;

interface DrawnPage {
  canvas: HTMLCanvasElement;
  width: number;
}

/** Trả bộ nhớ ngay, Safari giữ canvas khá lâu sau khi bỏ khỏi trang. */
function release({ canvas }: DrawnPage) {
  canvas.width = 0;
  canvas.height = 0;
}

/** Giữ bản vẽ của trang đang xem và trang kế, không vẽ trước cả tệp. */
export class PageDrawer {
  private readonly drawn = new Map<number, DrawnPage>();

  constructor(private readonly pdf: PDFDocumentProxy) {}

  /**
   * Vẽ `page` vào `holder` rồi vẽ sẵn trang kế. Trả về hàm hủy, dùng khi đổi
   * trang hoặc đổi cỡ trước lúc vẽ xong.
   */
  show(
    holder: HTMLElement,
    page: number,
    width: number,
    onError: (error: unknown) => void,
  ): () => void {
    let isCancelled = false;
    let running: RenderTask | null = null;

    const draw = async (number: number) => {
      const ready = this.drawn.get(number);
      const proxy = await this.pdf.getPage(number);
      if (isCancelled) return;
      const base = proxy.getViewport({ scale: 1 });
      const height = (width * base.height) / base.width;
      if (number === page) {
        holder.style.aspectRatio = `${base.width} / ${base.height}`;
      }
      if (ready?.width === width) return;
      const density = Math.min(
        devicePixelRatio || 1,
        Math.sqrt(MAX_CANVAS_PIXELS / (width * height)),
      );
      const viewport = proxy.getViewport({
        scale: (width / base.width) * density,
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.className = "pdf-canvas";
      canvas.setAttribute("aria-hidden", "true");
      running = proxy.render({ canvas, viewport });
      await running.promise;
      running = null;
      if (isCancelled) {
        release({ canvas, width });
        return;
      }
      this.drawn.set(number, { canvas, width });
      if (number === page) holder.replaceChildren(canvas);
      if (ready !== undefined) release(ready);
    };

    for (const [number, item] of this.drawn) {
      if (number === page || number === page + 1) continue;
      release(item);
      this.drawn.delete(number);
    }
    // Bản vẽ cỡ cũ được kéo giãn tạm trong lúc vẽ lại cho nét.
    const existing = this.drawn.get(page);
    holder.replaceChildren(...(existing ? [existing.canvas] : []));

    void (async () => {
      try {
        await draw(page);
        if (!isCancelled && page < this.pdf.numPages) await draw(page + 1);
      } catch (error) {
        if (!isCancelled) onError(error);
      }
    })();

    return () => {
      isCancelled = true;
      running?.cancel();
    };
  }

  clear() {
    this.drawn.forEach(release);
    this.drawn.clear();
  }
}
