"use client";

/** Delegated click handler for the "复制" buttons inside rendered code blocks. */
export async function handleCodeCopyClick(target: EventTarget | null): Promise<boolean> {
  if (!(target instanceof Element)) return false;
  const button = target.closest<HTMLButtonElement>("[data-code-copy]");
  if (!button) return false;
  const block = button.closest(".code-block");
  const code = block?.querySelector("pre.code-content code")?.textContent ?? "";
  if (!code) return true;
  let copied = false;
  try {
    await navigator.clipboard.writeText(code);
    copied = true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = code;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      copied = document.execCommand("copy");
      document.body.removeChild(area);
    } catch {
      copied = false;
    }
  }
  button.textContent = copied ? "已复制" : "复制失败";
  button.classList.toggle("is-copied", copied);
  window.setTimeout(() => {
    if (button.isConnected) {
      button.textContent = "复制";
      button.classList.remove("is-copied");
    }
  }, 1600);
  return true;
}
