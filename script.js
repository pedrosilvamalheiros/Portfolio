// Cena de rede: mostra um item por vez e, se pedido, o HTML real desse item.
// Sem JavaScript, todos os textos continuam visíveis na página.
const nodes = document.querySelectorAll(".node");
const objects = document.querySelectorAll(".obj");
const panels = document.querySelectorAll(".panels article");
const panelBox = document.querySelector(".panels");
const source = document.querySelector(".source");
const toggle = document.querySelector(".toggle");
let showCode = false;

function select(id) {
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

// Desenvolvimento: os botões mudam a página de exemplo e o código ao lado.
const studio = document.querySelector(".studio");
const controls = document.querySelector(".controls");
controls.hidden = false;
controls.addEventListener("click", ({ target: button }) => {
  const { color, size } = button.dataset;
  if (color) studio.style.setProperty("--page", color);
  if (size) studio.style.setProperty("--size", size);
  if (!color && !size) return;
  studio.querySelector(color ? ".color" : ".size").textContent = color || size;
  for (const b of button.parentNode.children) b.setAttribute("aria-pressed", b === button);
});

// Cibersegurança: o visitante procura o registro suspeito.
const cyber = document.querySelector(".cyber");
const verdict = document.querySelector(".verdict");
document.querySelectorAll(".log button").forEach((button) => button.addEventListener("click", () => {
  const found = "threat" in button.dataset;
  button.classList.add(found ? "threat" : "ok");
  if (cyber.classList.contains("solved")) return;
  cyber.classList.toggle("solved", found);
  verdict.className = found ? "verdict yes" : "verdict no";
}));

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
  pause.hidden = false;
  pause.addEventListener("click", () => {
    paused = !paused;
    run(!paused);
    pause.textContent = paused ? "Continuar animação" : "Pausar animação";
  });
  // Fora da tela, a cena para e economiza bateria.
  new IntersectionObserver(([e]) => run(e.isIntersecting && !paused)).observe(map);

  // O código e os cabos dos cursos animam uma vez, ao aparecer.
  const once = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.replace("wait", "play");
    once.unobserve(e.target);
  }), { threshold: 0.35 });
  document.querySelectorAll(".studio, .shield, .rack").forEach((el) => {
    el.classList.add("wait");
    once.observe(el);
  });
  document.querySelectorAll(".obj, .rack li").forEach((el) => {
    el.style.setProperty("--i", [...el.parentNode.children].indexOf(el) % 8);
  });
}
