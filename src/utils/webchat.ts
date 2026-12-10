export function openOpaChat(): boolean {
  // OPA atual usa .opa-widget-button; versões antigas usavam .opa_ico.
  // Clique programático funciona mesmo com o botão oculto por CSS.
  const ico = document.querySelector('.opa-widget-button, .opa_ico') as HTMLElement | null;
  if (!ico) return false;
  ico.click();
  return true;
}
