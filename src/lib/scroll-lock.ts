/**
 * Lock page scrolling without the horizontal layout jump caused by the
 * disappearing scrollbar. `scrollbar-gutter: stable` handles modern browsers;
 * the padding fallback covers older ones.
 */
export function lockBodyScroll(): () => void {
  const html = document.documentElement;
  const body = document.body;
  const gap = window.innerWidth - html.clientWidth;
  const prevOverflow = body.style.overflow;
  const prevPaddingRight = body.style.paddingRight;
  body.style.overflow = "hidden";
  if (gap > 0) body.style.paddingRight = `${gap}px`;
  return () => {
    body.style.overflow = prevOverflow;
    body.style.paddingRight = prevPaddingRight;
  };
}
