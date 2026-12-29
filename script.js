// Mapa de rede: mostra um item por vez e, se pedido, o HTML real desse item.
// Sem JavaScript, todos os textos continuam visíveis na página.
const nodes = document.querySelectorAll(".node");
const panels = document.querySelectorAll(".panels article");
const panelBox = document.querySelector(".panels");
const source = document.querySelector(".source");
const toggle = document.querySelector(".toggle");
let showCode = false;

function select(id) {
  nodes.forEach((n) => n.setAttribute("aria-pressed", n.dataset.panel === id));
  panels.forEach((p) => {
    p.hidden = p.id !== id;
    // textContent (e não innerHTML) mostra o código como texto, sem executá-lo.
    if (p.id === id) source.firstChild.textContent = p.outerHTML.replace(/\n {10}/g, "\n");
  });
}

nodes.forEach((n) => n.addEventListener("click", () => select(n.dataset.panel)));

toggle.addEventListener("click", () => {
  showCode = !showCode;
  panelBox.hidden = showCode;
  source.hidden = !showCode;
  toggle.textContent = showCode ? "Voltar ao texto" : "Ver o código deste item";
});

document.documentElement.classList.add("js");
toggle.hidden = false;
select("p-firewall");
