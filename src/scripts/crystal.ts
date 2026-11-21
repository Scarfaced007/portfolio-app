/**
 * Hero crystal loader.
 *
 * Deliberately thin: it decides *whether* a 3D scene is appropriate, then
 * lazily imports the scene module (a separate chunk) so three.js never
 * competes with first paint. The page is complete without it — the CSS
 * fallback stays visible if WebGL is missing.
 */
const canvas = document.querySelector<HTMLCanvasElement>("[data-crystal]");
const host = document.querySelector<HTMLElement>("[data-stage]");
const fallback = document.querySelector<HTMLElement>("[data-fallback]");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function hasWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (probe.getContext("webgl2") || probe.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

async function boot(): Promise<void> {
  if (!canvas || !host) return;
  if (!hasWebGL()) return; // keep the CSS fallback

  try {
    const { mountCrystal } = await import("./crystal-scene");
    mountCrystal({ canvas, host, reduceMotion });

    // Cross-fade the static fallback out once GL is live.
    if (fallback) {
      fallback.classList.add("opacity-0", "transition-opacity", "duration-700");
    }
  } catch {
    // Keep the fallback: a failed 3D scene must never blank the hero.
  }
}

const idle = (cb: () => void) =>
  typeof requestIdleCallback === "function"
    ? requestIdleCallback(cb, { timeout: 1200 })
    : window.setTimeout(cb, 200);

if (document.readyState === "complete") {
  idle(boot);
} else {
  window.addEventListener("load", () => idle(boot), { once: true });
}
