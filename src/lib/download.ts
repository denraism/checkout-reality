"use client";

/** Renders a DOM node to PNG and triggers a download in the visitor's browser. */
export async function downloadNodeAsPng(node: HTMLElement, filename: string) {
  const { toPng } = await import("html-to-image");
  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: "#FAF9F6",
    // External product photos would taint the canvas; shareables only use local art.
    filter: (el) => !(el instanceof HTMLImageElement && /^https?:/.test(el.src) && !el.src.startsWith(window.location.origin)),
  });
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
