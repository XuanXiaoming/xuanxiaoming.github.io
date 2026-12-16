/**
 * Lock page scrolling without the horizontal layout jump caused by the
 * disappearing scrollbar. Modern browsers reserve the gutter via
 * `scrollbar-gutter: stable`; older ones get a right-padding fallback.
 */
export function lockBodyScroll(): () => void {
  const html = document.documentElement;
  const body = document.body;
  const gutterStable =
    typeof window.CSS?.supports === "function" && window.CSS.supports("scrollbar-gutter", "stable");
  const gap = gutterStable ? 0 : window.innerWidth - html.clientWidth;
  const prevOverflow = body.style.overflow;
  const prevPaddingRight = body.style.paddingRight;
  body.style.overflow = "hidden";
  if (gap > 0) body.style.paddingRight = `${gap}px`;
  return () => {
    body.style.overflow = prevOverflow;
    body.style.paddingRight = prevPaddingRight;
  };
}
