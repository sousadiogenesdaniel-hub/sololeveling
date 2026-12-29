// Rosto simples do forro do Manto de Annatar: varia pelo nome, e o de cada Fedai é sempre o mesmo.
export function rosto(s, meu = false) {
  let h = 7; for (const ch of s.nome) h = (h * 31 + ch.charCodeAt(0)) & 0x7fffffff;
  const pele = ["#e8c4a0", "#c99a72", "#a87850", "#8a5c3c", "#f0d4b8", "#6e4830"][h % 6], cab = ["#1c1410", "#3a2418", "#6a4a2c", "#8a8a90", "#4a1c14", "#c0a060"][(h >> 3) % 6], est = (h >> 6) % 4;
  return `<svg class="rosto${meu ? " meu" : ""}" viewBox="0 0 40 44" aria-hidden="true"><path d="M20 4C30 4 33 12 32 22C31 32 26 39 20 40C14 39 9 32 8 22C7 12 10 4 20 4Z" fill="${pele}"/>
    <path d="${["M8 20C6 6 14 1 20 1C27 1 34 6 32 20C30 12 26 9 20 9C14 9 10 12 8 20Z", "M7 26C4 8 12 1 20 1C28 1 36 8 33 26C32 14 28 10 20 10C12 10 8 14 7 26Z", "M8 16C10 3 30 3 32 16C26 9 14 9 8 16Z", "M6 18C6 4 34 4 34 18L30 12H10Z"][est]}" fill="${cab}"/>
    <g class="olho"><ellipse cx="15" cy="22" rx="2.2" ry="1.5" fill="#10141a"/><ellipse cx="25" cy="22" rx="2.2" ry="1.5" fill="#10141a"/></g><path d="M16 32C18 ${33 + h % 3} 22 ${33 + h % 3} 24 32" stroke="#5a3424" stroke-width="1.3" fill="none" stroke-linecap="round"/>${(h >> 9) % 3 === 0 ? `<path d="M12 30C14 38 26 38 28 30C26 36 24 34 20 34C16 34 14 36 12 30Z" fill="${cab}"/>` : ""}</svg>`;
}
