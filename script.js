// Cena de rede: mostra um item por vez e, se pedido, o HTML real desse item.
// Sem JavaScript, todos os textos continuam visíveis na página.
const nodes = document.querySelectorAll(".node");
const objects = document.querySelectorAll(".obj");
const panels = document.querySelectorAll(".panels article");
const panelBox = document.querySelector(".panels");
const source = document.querySelector(".source");
const toggle = document.querySelector(".toggle");
let showCode = false;

// Cabos que acendem com cada item, na ordem em que aparecem no desenho.
const cables = document.querySelectorAll(".cables path");
const routes = { "p-internet": [0], "p-vpn": [1], "p-firewall": [0, 1, 2], "p-rede": [2], "p-pcs": [3, 4], "p-monitor": [5], "p-print": [6] };

function select(id) {
  cables.forEach((c, i) => c.classList.toggle("live", routes[id].includes(i)));
  nodes.forEach((n) => n.setAttribute("aria-pressed", n.dataset.panel === id));
  objects.forEach((o) => o.classList.toggle("on", o.dataset.panel === id));
  panels.forEach((p) => {
    p.hidden = p.id !== id;
    // textContent (e não innerHTML) mostra o código como texto, sem executá-lo.
    if (p.id === id) source.firstChild.textContent = p.outerHTML.replace(/\n {10}/g, "\n");
  });
}

[...nodes, ...objects].forEach((n) => n.addEventListener("click", () => select(n.dataset.panel)));

toggle.addEventListener("click", () => {
  showCode = !showCode;
  panelBox.hidden = showCode;
  source.hidden = !showCode;
  toggle.textContent = showCode ? "Voltar ao texto" : "Ver o código deste item";
});

document.documentElement.classList.add("js");
toggle.hidden = false;
select("p-firewall");

// Desenvolvimento: os textos do código são editáveis e aparecem na página ao lado.
document.querySelectorAll(".edit").forEach((field) => {
  const target = document.querySelector(`.${field.dataset.for}`);
  field.contentEditable = "true";
  field.spellcheck = false;
  field.setAttribute("role", "textbox");
  field.setAttribute("aria-label", field.dataset.label);
  field.addEventListener("beforeinput", (e) => {
    // Só texto simples, em uma linha e curto. Colar também passa por aqui.
    const extra = e.data ?? e.dataTransfer?.getData("text/plain") ?? "";
    const selected = String(getSelection()).length;
    if (/Paragraph|LineBreak|format/.test(e.inputType) || field.textContent.length - selected + extra.length > 30) return e.preventDefault();
    if (/Paste|Drop/.test(e.inputType)) {
      e.preventDefault();
      const range = getSelection().getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(extra.replace(/\s+/g, " ")));
      range.collapse(false);
      target.textContent = field.textContent;
    }
  });
  field.addEventListener("input", () => { target.textContent = field.textContent; });
});

// A cor nova se espalha a partir do lado do botão escolhido.
function paint(color, button) {
  const ink = studio.querySelector(".ink");
  const done = () => studio.style.setProperty("--page", color);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  const box = ink.getBoundingClientRect();
  const from = button.getBoundingClientRect();
  const x = Math.min(Math.max(from.x + from.width / 2 - box.x, 0), box.width);
  ink.style.background = color;
  ink.animate([{ clipPath: `circle(0 at ${x}px 100%)` }, { clipPath: `circle(150% at ${x}px 100%)` }], { duration: 650, easing: "ease-out" })
    .finished.then(() => { done(); ink.style.background = ""; }, () => {});
}

// Desenvolvimento: os botões mudam a página de exemplo e o código ao lado.
const studio = document.querySelector(".studio");
const controls = document.querySelector(".controls");
controls.hidden = false;
controls.addEventListener("click", ({ target: button }) => {
  const { color, size } = button.dataset;
  if (color) paint(color, button);
  if (size) studio.style.setProperty("--size", size);
  if (!color && !size) return;
  studio.querySelector(color ? ".color" : ".size").textContent = color || size;
  for (const b of button.parentNode.children) b.setAttribute("aria-pressed", b === button);
});

// Animações. Quem pediu menos movimento no sistema vê tudo parado e completo.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const map = document.querySelector(".map");
  const scene = map.querySelector("svg");
  const pause = document.querySelector(".pause");
  let paused = false;

  const run = (on) => {
    on ? scene.unpauseAnimations() : scene.pauseAnimations();
    map.classList.toggle("paused", !on);
  };
  const setPaused = (value) => {
    paused = value;
    run(!paused);
    pause.textContent = paused ? "Continuar animação" : "Pausar animação";
  };
  pause.addEventListener("click", () => setPaused(!paused));
  document.querySelector(".attack").addEventListener("click", () => { if (paused) setPaused(false); });
  // Fora da tela, a cena para e economiza bateria.
  new IntersectionObserver(([e]) => run(e.isIntersecting && !paused)).observe(map);

  // O código e os cabos dos cursos animam uma vez, ao aparecer.
  const once = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.replace("wait", "play");
    once.unobserve(e.target);
  }), { threshold: 0.35 });
  document.querySelectorAll(".studio, .shield, .rack, .link").forEach((el) => {
    el.classList.add("wait");
    once.observe(el);
  });
  document.querySelectorAll(".obj, .rack li").forEach((el) => {
    el.style.setProperty("--i", [...el.parentNode.children].indexOf(el) % 8);
  });
} else {
  document.querySelector(".pause").hidden = true;
}
document.querySelector(".scene-controls").hidden = false;
