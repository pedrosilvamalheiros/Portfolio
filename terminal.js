import { HOSTS, inNetwork, known } from "./hosts.js";

// Terminal simulado. Nada aqui acessa a rede: as respostas saem de hosts.js.
const SERVICES = { 21: "ftp", 22: "ssh", 23: "telnet", 25: "smtp", 53: "domain", 80: "http", 110: "pop3", 139: "netbios-ssn", 143: "imap", 443: "https", 445: "microsoft-ds", 3306: "mysql", 3389: "ms-wbt-server", 5432: "postgresql", 8080: "http-proxy" };
const FILES = {
  "alvos.txt": ["# alvos fictícios deste terminal", ...HOSTS.map((h) => `${h.ip.padEnd(16)}${(h.name || "-").padEnd(14)}${h.city}`)],
  "notas.md": ["# Antes de qualquer scan", "- Ter autorização por escrito do dono da rede.", "- Combinar o escopo: quais alvos, portas e horários.", "- Registrar o que foi feito e avisar sobre o que foi encontrado."],
};
const BANNER = [
  "    .--------.      pedro@kali",
  "   /  .----.  \\     ----------",
  "  |  /      \\  |    Nome: Pedro Silva Malheiros",
  "  | |  .--.  | |    Trabalho: Estagiário de TI",
  "  | |  |  |  | |    Curso: Engenharia de Software, 5º período",
  "  | |  '--'  | |    Redes: OPNsense, MikroTik, VPN",
  "   \\ \\      / /     Código: Python, HTML, CSS, Git",
  "    \\ '----' /      Estudando: CRTA e Cisco",
  "     '------'       Objetivo: cibersegurança",
];
const COMMANDS = {
  help: "mostra esta lista",
  nmap: "faz um scan: nmap [-sV] [-A] [-p 22,80] <alvo>",
  shodan: "busca endereços no mapa: shodan search nginx",
  ping: "testa se o alvo responde",
  ls: "lista os arquivos",
  cat: "mostra um arquivo: cat alvos.txt",
  whoami: "mostra o usuário",
  id: "mostra usuário e grupos",
  pwd: "mostra a pasta atual",
  uname: "mostra o sistema: uname -a",
  ip: "mostra os endereços: ip a",
  history: "mostra os comandos usados",
  neofetch: "mostra quem usa esta máquina",
  curl: "mostra os cabeçalhos: curl -I alvo.lab",
  sudo: "executa como root: sudo nmap -sS alvo.lab",
  clear: "limpa a tela",
};

const term = document.querySelector(".term");
const screen = term.querySelector(".screen");
const out = term.querySelector(".out");
const form = term.querySelector(".prompt");
const input = form.querySelector("input");
const history = [];
let cursor = 0;
let job = 0; // muda a cada comando; um comando antigo para quando percebe a troca

const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((done) => setTimeout(done, instant ? 0 : ms));
// Avisa o mapa sobre o que está acontecendo.
const tell = (name, detail) => term.dispatchEvent(new CustomEvent(name, { detail }));

// Tudo entra como texto puro (textContent), então nada digitado vira HTML.
function print(text = "", kind = "") {
  const line = document.createElement("div");
  line.className = kind;
  line.textContent = text || " ";
  out.append(line);
  while (out.childElementCount > 300) out.firstChild.remove();
  screen.scrollTop = screen.scrollHeight;
}

function echo(text) {
  const line = form.querySelector(".ps1").cloneNode(true);
  const typed = document.createElement("span");
  typed.className = "typed";
  typed.textContent = text;
  line.append(typed);
  out.append(line);
  screen.scrollTop = screen.scrollHeight;
}

function clock() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, "0");
  const min = -d.getTimezoneOffset();
  const zone = min ? (min < 0 ? "-" : "+") + two(Math.floor(Math.abs(min) / 60)) + (min % 60 ? two(Math.abs(min) % 60) : "") : "UTC";
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())} ${zone}`;
}

// "22,80,100-110" ou "-" viram uma lista de intervalos; null se for inválido.
function parsePorts(text) {
  if (text === "-") return [[1, 65535]];
  const ranges = text.split(",").map((part) => {
    const m = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(part);
    return m && [Number(m[1]), Number(m[2] || m[1])];
  });
  return ranges.every((r) => r && r[0] >= 1 && r[0] <= r[1] && r[1] <= 65535) ? ranges : null;
}

const full = (h) => (h.name ? `${h.name} (${h.ip})` : h.ip);

function report(host, o) {
  const lines = [`Nmap scan report for ${full(host)}`, `Host is up (${(host.ms / 1000).toFixed(2)}s latency).`];
  if (o.ping) return lines;
  const state = host.closed;
  const why = state === "filtered" ? "no-response" : o.root ? "reset" : "conn-refused";
  const inside = (p) => !o.ranges || o.ranges.some(([a, b]) => p >= a && p <= b);
  const found = Object.keys(host.ports).map(Number).filter(inside);
  const asked = o.ranges ? new Set(o.ranges.flatMap(([a, b]) => (b - a > 5000 ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i)))) : new Set();
  const total = !o.ranges ? (o.fast ? 100 : 1000) : o.ranges.some(([a, b]) => b - a > 5000) ? Math.max(...o.ranges.map(([a, b]) => b - a + 1)) : asked.size;
  // Como no nmap, poucas portas fechadas aparecem uma a uma; muitas viram um resumo.
  const few = o.ranges && total <= 25;
  const shown = few ? [...asked].sort((a, b) => a - b) : found;
  const hidden = total - shown.length;
  if (!shown.length) {
    return [...lines, `All ${total} scanned ports on ${full(host)} are in ignored states.`, `Not shown: ${total} ${state} tcp ports (${why})`];
  }
  if (hidden) lines.push(`Not shown: ${hidden} ${state} tcp ports (${why})`);
  const rows = shown.map((p) => {
    const [service, version, scripts] = host.ports[p] || [];
    return { port: `${p}/tcp`, state: service ? "open" : state, service: (o.version && service) || SERVICES[p] || service || "unknown", version, scripts };
  });
  const w = (key, title) => Math.max(title.length, ...rows.map((r) => r[key].length)) + 1;
  const [a, b, c] = [w("port", "PORT"), w("state", "STATE"), w("service", "SERVICE")];
  const row = (p, s, v, x) => (p.padEnd(a) + s.padEnd(b) + v.padEnd(c) + (x || "")).trimEnd();
  lines.push(row("PORT", "STATE", "SERVICE", o.version && "VERSION"));
  for (const r of rows) {
    lines.push(row(r.port, r.state, r.service, o.version && r.version));
    if (o.scripts && r.scripts) lines.push(...r.scripts);
  }
  if (o.os && host.os) lines.push("Device type: general purpose", "Running: Linux 5.X|6.X", `OS details: ${host.os}`, `Network Distance: ${host.hops} hops`);
  return lines;
}

async function nmap(args, root, alive) {
  if (!args.length) args = ["-h"];
  const o = { root };
  const targets = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-h" || a === "--help") {
      return ["Nmap 7.95 ( https://nmap.org )", "Usage: nmap [Scan Type(s)] [Options] {target specification}", "  -sn: Ping Scan - disable port scan", "  -sS/sT: TCP SYN/Connect() scans", "  -p <port ranges>: Only scan specified ports", "  -F: Fast mode - Scan fewer ports than the default scan", "  -sV: Probe open ports to determine service/version info", "  -sC: equivalent to --script=default", "  -O: Enable OS detection", "  -A: Enable OS detection, version detection, script scanning", "  -T<0-5>: Set timing template (higher is faster)"].forEach((l) => print(l));
    }
    if (a.startsWith("-p")) {
      o.ranges = parsePorts(a.length > 2 ? a.slice(2) : args[++i] || "");
      if (!o.ranges) return print("Error #485: Your port specifications are illegal.  Example of proper form: \"-100,200-1024,T:3000-4000,U:60000-\"\nQUITTING!");
    } else if (a === "-sn") o.ping = true;
    else if (a === "-sV") o.version = true;
    else if (a === "-sC") o.scripts = true;
    else if (a === "-F") o.fast = true;
    else if (a === "-A") Object.assign(o, { version: true, scripts: true, os: root });
    else if (a === "-O") {
      if (!root) return print("TCP/IP fingerprinting (for OS scan) requires root privileges.\nQUITTING!");
      o.os = true;
    } else if (a === "-sS") {
      if (!root) return print("You requested a scan type which requires root privileges.\nQUITTING!");
    } else if (/^(-sT|-Pn|-n|-v+|-T[0-5]|--open|--reason)$/.test(a)) continue;
    else if (a.startsWith("-")) return print(`nmap: unrecognized option '${a}'\nSee the output of nmap -h for a summary of options.`);
    else targets.push(a);
  }
  const start = performance.now();
  print(`Starting Nmap 7.95 ( https://nmap.org ) at ${clock()}`);
  if (!targets.length) return print("WARNING: No targets were specified, so 0 hosts scanned.\nNmap done: 0 IP addresses (0 hosts up) scanned in 0.04 seconds");
  const unknown = targets.find((t) => !inNetwork(t) && !known(t));
  if (unknown) return print(`"${unknown}" fica fora da simulação.\nUse alvo.lab, firewall.lab, 192.0.2.0/24 ou um endereço do mapa.`, "warn");

  const hosts = [...new Set(targets.flatMap((t) => inNetwork(t) || [known(t)]))];
  const ranges = new Set(targets.filter(inNetwork));
  const total = ranges.size * 256 + hosts.filter((h) => ![...ranges].some((r) => inNetwork(r).includes(h))).length;
  tell("scan", hosts);
  await wait(o.ping ? 900 : 1400);
  for (const host of hosts) {
    if (!o.ping) await wait(o.version ? 1300 : 400);
    if (!alive()) return;
    const inside = (p) => !o.ranges || o.ranges.some(([a, b]) => p >= a && p <= b);
    tell("host", { host, scanned: !o.ping, ports: o.ping ? [] : Object.keys(host.ports).map(Number).filter(inside) });
    for (const line of report(host, o)) {
      print(line);
      await wait(35);
      if (!alive()) return;
    }
    if (!o.ping) print();
  }
  if (o.os) print("OS and Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .");
  else if (o.version && !o.ping) print("Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .");
  print(`Nmap done: ${total} IP address${total > 1 ? "es" : ""} (${hosts.length} host${hosts.length > 1 ? "s" : ""} up) scanned in ${((performance.now() - start) / 1000).toFixed(2)} seconds`);
}

// Como a ferramenta de linha de comando do Shodan: texto livre e filtros como port:22.
function search(words) {
  const tests = words.map((word) => {
    const [, key, value] = /^(port|country|product|city|net):"?(.+?)"?$/i.exec(word) || [, "", word];
    const v = value.toLowerCase();
    const has = (text) => text.toLowerCase().includes(v);
    return {
      port: (h, p) => p === v,
      country: (h) => h.code.toLowerCase() === v,
      city: (h) => has(h.city),
      net: (h) => h.ip === v || inNetwork(v)?.includes(h),
      product: (h, p) => has(h.ports[p][1]),
    }[key.toLowerCase()] || ((h, p) => has(`${h.ports[p][0]} ${h.ports[p][1]} ${h.city} ${h.country} ${h.name}`));
  });
  return HOSTS.flatMap((h) => Object.keys(h.ports).filter((p) => tests.every((t) => t(h, p))).map((port) => ({ host: h, port: Number(port) })));
}

async function shodan([action, ...words], alive) {
  if (action === "host") {
    const host = HOSTS.find((h) => h.ip === words[0]);
    if (!words[0]) return print("Usage: shodan host [OPTIONS] <ip address>");
    await wait(500);
    if (!alive()) return;
    const ports = host ? Object.keys(host.ports) : [];
    if (!ports.length) return print("Error: No information available for that IP.");
    tell("host", { host, scanned: true, ports: ports.map(Number), only: true });
    const line = (k, v) => print(k.padEnd(25) + v);
    print(host.ip);
    if (host.name) line("Hostnames:", host.name);
    line("City:", host.city);
    line("Country:", host.country);
    line("Organization:", "TEST-NET");
    line("Number of open ports:", String(ports.length));
    print();
    print("Ports:");
    return ports.forEach((p) => print(`${p.padStart(7)}/tcp ${host.ports[p][1].split(" (")[0]}`));
  }
  if (action !== "search" && action !== "count") {
    return print("Usage: shodan [OPTIONS] COMMAND [ARGS]...\n\nCommands:\n  count   Returns the number of results for a search\n  host    View all available information for an IP address\n  search  Search the Shodan database\n\nFiltros: port:22  country:US  city:Tóquio  product:nginx");
  }
  if (!words.length) return print("Error: Empty search query");
  const results = search(words);
  const hosts = [...new Set(results.map((r) => r.host))];
  tell("search", { query: words.join(" "), hosts });
  await wait(1300);
  if (!alive()) return;
  if (action === "count") return print(String(results.length));
  if (!results.length) return print("Error: No search results found");
  for (const { host, port } of results) {
    print(`${host.ip.padEnd(16)}${String(port).padEnd(6)}${host.code}  ${host.ports[port][1].split(" (")[0]}`);
    await wait(40);
    if (!alive()) return;
  }
}

async function ping(args, alive) {
  const target = args.filter((a, i) => !a.startsWith("-") && args[i - 1] !== "-c")[0];
  if (!target) return print("ping: usage error: Destination address required");
  const host = known(target);
  if (!host) return print(`ping: ${target}: Name or service not known`);
  const count = Math.min(Math.max(parseInt(args[args.indexOf("-c") + 1], 10) || 4, 1), 10);
  print(`PING ${host.label} (${host.ip}) 56(84) bytes of data.`);
  const times = [];
  for (let i = 1; i <= count; i++) {
    await wait(i > 1 ? 600 : 100);
    if (!alive()) return;
    times.push(host.ms + Math.random() * 6);
    print(`64 bytes from ${full(host)}: icmp_seq=${i} ttl=${64 - host.hops} time=${times[i - 1].toFixed(3)} ms`);
  }
  const avg = times.reduce((x, y) => x + y) / count;
  const dev = Math.sqrt(times.reduce((s, t) => s + (t - avg) ** 2, 0) / count);
  print();
  print(`--- ${host.label} ping statistics ---\n${count} packets transmitted, ${count} received, 0% packet loss, time ${(count - 1) * 1000 + 12}ms\nrtt min/avg/max/mdev = ${[Math.min(...times), avg, Math.max(...times), dev].map((n) => n.toFixed(3)).join("/")} ms`);
}

async function execute([name, ...args], root, alive) {
  if (name === "sudo") return args.length ? execute(args, true, alive) : print("usage: sudo command [arg ...]");
  if (name === "nmap") return nmap(args, root, alive);
  if (name === "shodan") return shodan(args, alive);
  if (name === "ping") return ping(args, alive);
  if (name === "clear") return out.replaceChildren();
  if (name === "help") return Object.entries(COMMANDS).forEach(([c, d]) => print(c.padEnd(9) + d));
  if (name === "whoami") return print(root ? "root" : "pedro");
  if (name === "id") return print(root ? "uid=0(root) gid=0(root) groups=0(root)" : "uid=1000(pedro) gid=1000(pedro) groups=1000(pedro),27(sudo)");
  if (name === "echo") return print(args.join(" "));
  if (name === "neofetch") return BANNER.forEach((l) => print(l));
  if (name === "curl") {
    const host = known((args.find((a) => !a.startsWith("-")) || "").replace(/^https?:\/\//, "").replace(/\/.*$/, ""));
    if (!host) return print("curl: (6) Could not resolve host");
    if (!host.ports[80]) return print(`curl: (7) Failed to connect to ${host.label} port 80: ${host.closed === "filtered" ? "Connection timed out" : "Connection refused"}`);
    return print(args.includes("-I") ? `HTTP/1.1 200 OK\n${host.ports[80][2][0].replace("|_http-server-header", "Server")}\nContent-Type: text/html; charset=utf-8\nContent-Security-Policy: default-src 'self'\nX-Content-Type-Options: nosniff` : "<!DOCTYPE html>\n<title>Laboratório de testes</title>");
  }
  if (name === "pwd") return print("/home/pedro");
  if (name === "uname") return print(args[0] === "-a" ? "Linux kali 6.12.25-amd64 #1 SMP PREEMPT_DYNAMIC Kali 6.12.25-1kali1 x86_64 GNU/Linux" : "Linux");
  if (name === "ls") return print(Object.keys(FILES).join("  "));
  if (name === "ip") return print("1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP\n    inet 10.0.2.15/24 brd 10.0.2.255 scope global eth0");
  if (name === "history") return history.forEach((h, i) => print(`${String(i + 1).padStart(5)}  ${h}`));
  if (name === "cat") {
    if (!args.length) return print("usage: cat <arquivo>");
    return args.forEach((f) => (Object.hasOwn(FILES, f) ? FILES[f].forEach((l) => print(l)) : print(`cat: ${f}: No such file or directory`)));
  }
  print(`${name}: command not found`);
}

async function run(text) {
  const command = text.trim();
  const mine = ++job;
  const alive = () => job === mine;
  echo(command);
  input.value = "";
  if (command) {
    history.push(command);
    term.classList.add("busy");
    await execute(command.split(/\s+/), false, alive);
  }
  cursor = history.length;
  if (alive()) finish();
}

function finish() {
  term.classList.remove("busy");
  tell("end");
  screen.scrollTop = screen.scrollHeight;
}

function stop() {
  job++;
  if (term.classList.contains("busy")) print("^C");
  else echo(`${input.value}^C`);
  input.value = "";
  finish();
}

// Digita o exemplo letra por letra e executa.
async function type(text) {
  if (term.classList.contains("busy")) stop();
  const mine = ++job;
  input.value = "";
  for (const letter of text) {
    input.value += letter;
    await wait(45);
    if (job !== mine) return;
  }
  await wait(250);
  if (job === mine) run(text);
}

function complete() {
  const words = input.value.split(" ");
  const last = words.pop();
  const options = words[0] === "cat" ? Object.keys(FILES) : words.at(-1) === "shodan" ? ["search", "host", "count"] : words.some((w) => w && w !== "sudo") ? HOSTS.map((h) => h.label) : Object.keys(COMMANDS);
  const matches = last ? options.filter((x) => x.startsWith(last) && x !== last) : [];
  if (matches.length !== 1) return false;
  input.value = [...words, matches[0]].join(" ") + " ";
  return true;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!term.classList.contains("busy")) run(input.value);
});
input.addEventListener("beforeinput", (e) => { if (term.classList.contains("busy")) e.preventDefault(); else job++; });
input.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey && key === "c" && input.selectionStart === input.selectionEnd && !String(getSelection())) {
    e.preventDefault();
    stop();
  } else if (e.ctrlKey && key === "l") {
    e.preventDefault();
    out.replaceChildren();
  } else if (key === "tab" && !e.shiftKey) {
    // Só segura o Tab quando há o que completar; senão ele segue para o próximo item.
    if (complete()) e.preventDefault();
  } else if ((key === "arrowup" || key === "arrowdown") && !term.classList.contains("busy")) {
    e.preventDefault();
    cursor = Math.min(Math.max(cursor + (key === "arrowup" ? -1 : 1), 0), history.length);
    input.value = history[cursor] || "";
  }
});
// Clicar na tela leva ao campo, sem atrapalhar quem está selecionando texto.
screen.addEventListener("click", () => { if (!String(getSelection())) input.focus({ preventScroll: true }); });
document.querySelectorAll(".examples button").forEach((b) => b.addEventListener("click", () => type(b.textContent)));

// Um ponto clicado no mapa vira comando aqui.
term.addEventListener("ask", (e) => type(e.detail));

// Com JavaScript, o exemplo pronto da página dá lugar ao terminal de verdade.
form.hidden = false;
document.querySelector(".examples").hidden = false;
if (!instant) {
  out.replaceChildren();
  new IntersectionObserver(([e], observer) => {
    if (!e.isIntersecting) return;
    observer.disconnect();
    if (!history.length && !input.value) type("shodan search nginx");
  }, { threshold: 0.4 }).observe(term);
}
