// Efeitos visuais e funções que reagem ao visitante. O conteúdo não depende deste arquivo.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (selector, root = document) => root.querySelector(selector);
const SVG = "http://www.w3.org/2000/svg";

/* Topo: fundo sólido depois da abertura e marca na seção atual */
const top = $(".top");
const menu = $("nav");
const links = [...document.querySelectorAll("nav a")];
const onScroll = () => top.classList.toggle("stuck", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true });
onScroll();
const spy = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  const link = links.find((a) => a.hash === `#${target.id}`);
  if (!link) return;
  if (!isIntersecting) return link.removeAttribute("aria-current");
  link.setAttribute("aria-current", "true");
  // No celular o menu rola de lado: mantém a seção atual visível.
  menu.scrollTo({ left: link.offsetLeft - 40, behavior: calm ? "auto" : "smooth" });
}), { rootMargin: "-45% 0px -54%" });
document.querySelectorAll("section[id]").forEach((s) => spy.observe(s));

/* Inclinação suave seguindo o mouse: grava --px e --py de -0.5 a 0.5 */
function follow(area, target = area) {
  let goal = [0, 0];
  let now = [0, 0];
  let frame = 0;
  const step = () => {
    now = now.map((v, i) => v + (goal[i] - v) * 0.09);
    target.style.setProperty("--px", now[0].toFixed(4));
    target.style.setProperty("--py", now[1].toFixed(4));
    const moving = now.some((v, i) => Math.abs(goal[i] - v) > 0.001);
    frame = moving ? requestAnimationFrame(step) : 0;
  };
  const go = (x, y) => { goal = [x, y]; frame ||= requestAnimationFrame(step); };
  area.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const box = area.getBoundingClientRect();
    go((e.clientX - box.x) / box.width - 0.5, (e.clientY - box.y) / box.height - 0.5);
  });
  area.addEventListener("pointerleave", () => go(0, 0));
}

/* Nome: cada letra é desenhada com os eixos de peso e largura da fonte */
function splitName(title) {
  const text = title.textContent;
  const letters = [];
  title.setAttribute("aria-label", text);
  // Em conexão lenta o nome já foi lido; animar de novo só faria o texto piscar.
  if (performance.now() < 1500) {
    title.classList.add("enter");
    // Sem a classe, girar o celular ou redimensionar a janela não repete a entrada.
    setTimeout(() => title.classList.remove("enter"), 2000);
  }
  title.replaceChildren(...text.split(" ").flatMap((word, w) => {
    const box = document.createElement("span");
    box.className = "word";
    box.setAttribute("aria-hidden", "true");
    for (const char of word) {
      const letter = document.createElement("span");
      letter.className = "letter";
      letter.textContent = char;
      letter.style.setProperty("--i", letters.length);
      letters.push(letter);
      box.append(letter);
    }
    return w ? [" ", box] : [box];
  }));
  let centers = [];
  let frame = 0;
  title.addEventListener("pointerenter", () => {
    centers = letters.map((l) => { const b = l.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  });
  title.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || innerWidth < 961) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => letters.forEach((l, i) => {
      const near = Math.max(0, 1 - Math.hypot(e.clientX - centers[i][0], e.clientY - centers[i][1]) / 130);
      l.style.setProperty("--g", near.toFixed(3));
    }));
  });
  title.addEventListener("pointerleave", () => {
    cancelAnimationFrame(frame);
    letters.forEach((l) => l.animate([{ fontWeight: getComputedStyle(l).fontWeight, fontStretch: getComputedStyle(l).fontStretch }, {}], { duration: 350, easing: "ease-out" }));
    letters.forEach((l) => l.style.setProperty("--g", 0));
  });
}

if (!calm) {
  splitName($("h1"));
  follow($(".hero"));
  const cover = $(".feature a");
  cover.classList.add("tilt");
  follow(cover);
}

/* Ataque simulado: uma onda de acessos chega pela internet e para no firewall */
const map = $(".map");
const storm = $(".storm");
const attack = $(".attack");
const status = $(".sr", map);
const WAVE = 24;
const FROM = [110.4, 84];
const TO = [284, 184];

function shape(tag, attributes) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  storm.append(el);
  return el;
}

function burst(x, y) {
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI * (0.6 + Math.random() * 1.1);
    const spark = shape("path", { d: `M${x} ${y}l${Math.cos(angle) * 9} ${Math.sin(angle) * 9}` });
    spark.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${Math.cos(angle) * 34}px, ${Math.sin(angle) * 34}px)`, opacity: 0 }], { duration: 380, easing: "ease-out" }).onfinish = () => spark.remove();
  }
}

async function packet(i) {
  await new Promise((go) => setTimeout(go, i * 110 + Math.random() * 90));
  const drift = (Math.random() - 0.5) * 46;
  const dot = shape("circle", { cx: FROM[0], cy: FROM[1], r: 4 + Math.random() * 2.5 });
  const [x, y] = [TO[0] - FROM[0], TO[1] - FROM[1] + drift];
  await dot.animate([{ transform: "none" }, { transform: `translate(${x}px, ${y}px)` }], { duration: 650 + Math.random() * 350, easing: "ease-in" }).finished;
  dot.remove();
  burst(FROM[0] + x, FROM[1] + y);
}

let calmDown = 0;
attack.addEventListener("click", async () => {
  if (map.classList.contains("under-attack")) return;
  clearTimeout(calmDown);
  map.classList.remove("contained");
  if (!calm) {
    let blocked = 0;
    map.classList.add("under-attack");
    attack.textContent = `Bloqueados: 0 de ${WAVE}`;
    await Promise.all(Array.from({ length: WAVE }, (_, i) => packet(i).then(() => { attack.textContent = `Bloqueados: ${++blocked} de ${WAVE}`; })));
    map.classList.remove("under-attack");
  }
  map.classList.add("contained");
  attack.textContent = `Ataque contido: ${WAVE} de ${WAVE}`;
  status.textContent = `Ataque simulado contido. O firewall bloqueou ${WAVE} de ${WAVE} acessos.`;
  calmDown = setTimeout(() => {
    map.classList.remove("contained");
    attack.textContent = "Simular ataque";
    status.textContent = "";
  }, 5000);
});

/* Radar: mostra o que o nmap do terminal encontra */
const term = $(".term");
const radar = $(".radar");
const found = $(".found");
term.addEventListener("scan", () => {
  radar.classList.add("scanning");
  radar.querySelectorAll(".blip").forEach((b) => b.classList.remove("seen", "closed"));
  found.replaceChildren();
});
term.addEventListener("end", () => radar.classList.remove("scanning"));
term.addEventListener("host", ({ detail: { name, scanned, ports } }) => {
  $(`[data-host="${name}"]`, radar).classList.add("seen", ...(scanned && !ports.length ? ["closed"] : []));
  const item = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = name;
  item.append(title);
  if (ports.length) {
    const list = document.createElement("div");
    list.className = "ports";
    ports.forEach((port, i) => {
      const chip = document.createElement("span");
      chip.textContent = port;
      chip.style.setProperty("--i", i);
      list.append(chip);
    });
    item.append("Portas abertas", list);
  } else item.append(scanned ? "Nenhuma porta aberta encontrada" : "Responde na rede");
  found.append(item);
});

/* Copiar o e-mail */
const copy = $(".copy");
if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("pedrosilvamalheiros@gmail.com");
      copy.textContent = "E-mail copiado";
    } catch {
      copy.textContent = "Não foi possível copiar";
    }
    setTimeout(() => { copy.textContent = "Copiar e-mail"; }, 2500);
  });
}
