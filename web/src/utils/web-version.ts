/** Compare Vite entry filenames. A tab can keep its old modules long after a deployment. */
export function checkWebVersion(current: string, read: () => Promise<string>, notify: () => void) {
  let pending = false,
    notified = false;
  return async () => {
    if (pending || notified) return;
    pending = true;
    try {
      const html = await read();
      const next = /<script\b[^>]*\btype="module"[^>]*\bsrc="(\/assets\/index-[\w-]+\.js)"/i.exec(
        html,
      )?.[1];
      if (next && next !== current) {
        notified = true;
        notify();
      }
    } catch {
      // Offline tabs retry on the next visibility change. Never interrupt an edit.
    } finally {
      pending = false;
    }
  };
}

export function watchWebVersion(notify: () => void) {
  const current = document
    .querySelector('script[type="module"][src^="/assets/index-"]')
    ?.getAttribute("src");
  if (!current) return;
  const check = checkWebVersion(
    current,
    async () => {
      const response = await fetch("/index.html", {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      return response.ok && !response.redirected ? response.text() : "";
    },
    notify,
  );
  const visible = () => {
    if (document.visibilityState === "visible") void check();
  };
  document.addEventListener("visibilitychange", visible);
  window.addEventListener("pageshow", visible);
  window.setInterval(visible, 300000);
}
