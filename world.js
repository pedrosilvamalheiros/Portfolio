// Mapa-múndi da seção de cibersegurança. Mostra o que o terminal encontra.
// Nada aqui acessa a rede: os endereços vêm de hosts.js.
import { HOME, HOSTS } from "./hosts.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const term = document.querySelector(".term");
const world = document.querySelector(".world");
const pins = world.querySelector(".pins");
const arcs = world.querySelector(".arcs");
const tag = world.querySelector(".tag");
const found = document.querySelector(".found");
const HEIGHT = 165.5; // altura do desenho, para 360 de largura
const TOP = 102.739;  // borda de cima (79° norte) na projeção de Miller

const place = (lon, lat) => [lon + 180, TOP - 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * Math.PI / 180)) * 180 / Math.PI];
const at = (el, [x, y]) => {
  el.style.setProperty("--x", `${(x / 360 * 100).toFixed(2)}%`);
  el.style.setProperty("--y", `${(y / HEIGHT * 100).toFixed(2)}%`);
};
const make = (name, text = "", kind = "") => {
  const el = document.createElement(name);
  el.textContent = text;
  if (kind) el.className = kind;
  return el;
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const spots = new Map();
for (const host of HOSTS) {
  const pin = make("button", "", "pin");
  const point = place(host.lon, host.lat);
  pin.type = "button";
  pin.setAttribute("aria-label", `Consultar ${host.label}, ${host.city}`);
  at(pin, point);
  // O atraso segue a longitude: os pontos acendem quando a faixa de busca passa.
  pin.style.setProperty("--d", (point[0] / 360).toFixed(3));
  pin.addEventListener("click", () => term.dispatchEvent(new CustomEvent("ask", { detail: Object.keys(host.ports).length ? `shodan host ${host.ip}` : `nmap ${host.label}` })));
  const hint = () => { if (!world.classList.contains("busy")) name(host); };
  pin.addEventListener("pointerenter", hint);
  pin.addEventListener("focus", hint);
  pins.append(pin);
  spots.set(host, { pin, point });
}
world.classList.add("ready");

function name(host) {
  const { point } = spots.get(host);
  tag.textContent = `${host.label}, ${host.city}`;
  tag.hidden = false;
  at(tag, point);
  // Perto das bordas, a etiqueta desliza para continuar inteira dentro do mapa.
  const half = tag.offsetWidth / 2;
  const x = point[0] / 360 * world.clientWidth;
  tag.style.setProperty("--x", `${Math.min(Math.max(x, half), world.clientWidth - half)}px`);
}

function reset() {
  world.classList.remove("searching");
  world.classList.add("focus");
  tag.hidden = true;
  arcs.replaceChildren();
  spots.forEach(({ pin }) => pin.classList.remove("on", "closed", "target"));
}

// Arco do Brasil até o alvo, com um pulso correndo por ele.
function arc(host) {
  const [a, b] = [place(...HOME), spots.get(host).point];
  const lift = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.28;
  const d = `M${a.join(" ")}Q${(a[0] + b[0]) / 2} ${Math.max(Math.min(a[1], b[1]) - lift, 4)} ${b.join(" ")}`;
  for (const kind of ["rail", "pulse"]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", kind);
    path.setAttribute("pathLength", 1);
    path.setAttribute("d", d);
    arcs.append(path);
  }
}

function card(host, ports, scanned) {
  const box = make("div", "", "card");
  const head = make("div");
  head.append(make("strong", host.label), make("span", `${host.name ? `${host.ip}, ` : ""}${host.city}, ${host.country}`));
  box.append(head);
  if (ports.length) {
    const list = make("ul", "", "ports");
    ports.forEach((port, i) => {
      const item = make("li");
      item.style.setProperty("--i", i);
      item.append(make("b", port), ` ${host.ports[port][1].split(" (")[0]}`);
      list.append(item);
    });
    box.append(list);
  } else box.append(make("p", scanned ? "Nenhuma porta aberta encontrada. O firewall descartou as tentativas." : "Responde na rede."));
  return box;
}

let hits = [];
term.addEventListener("scan", ({ detail: hosts }) => {
  reset();
  hits = [];
  world.classList.add("busy");
  hosts.forEach((h) => { spots.get(h).pin.classList.add("target"); arc(h); });
  found.replaceChildren(make("p", hosts.length === 1 ? `Enviando pacotes para ${hosts[0].label}…` : `Enviando pacotes para ${hosts.length} endereços…`));
});

term.addEventListener("host", ({ detail: { host, ports, scanned, only } }) => {
  if (only) { reset(); hits = []; }
  hits.push({ host, ports, scanned });
  const { pin } = spots.get(host);
  pin.classList.remove("target");
  pin.classList.add(scanned && !ports.length ? "closed" : "on");
  if (hits.length === 1) {
    name(host);
    found.replaceChildren(card(host, ports, scanned));
  } else {
    tag.hidden = true;
    summary(plural(hits.length, "endereço respondeu", "endereços responderam"), hits.map((h) => h.host));
  }
});

function summary(title, hosts) {
  const list = make("ul", "", "hits");
  for (const h of hosts) {
    const item = make("li");
    item.append(make("b", h.ip), ` ${h.city}`);
    list.append(item);
  }
  found.replaceChildren(make("strong", title), list);
}

term.addEventListener("search", ({ detail: { query, hosts } }) => {
  reset();
  void world.offsetWidth; // reinicia a faixa se outra busca acabou de rodar
  world.classList.add("searching", "busy");
  hosts.forEach((h) => spots.get(h).pin.classList.add("on"));
  found.replaceChildren(make("p", `Procurando ${query}…`));
  setTimeout(() => {
    if (!world.classList.contains("searching")) return;
    if (!hosts.length) return found.replaceChildren(make("p", `Nenhum endereço simulado combina com ${query}.`));
    summary(`${plural(hosts.length, "endereço", "endereços")} com ${query}`, hosts);
  }, calm ? 0 : 1200);
});

term.addEventListener("end", () => world.classList.remove("busy"));
