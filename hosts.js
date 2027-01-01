// Endereços fictícios do terminal e do mapa. As três redes são reservadas para
// documentação (RFC 5737): não pertencem a ninguém. As cidades só ilustram.
const ssh = ["ssh", "OpenSSH 9.6p1 Ubuntu 3ubuntu13 (Ubuntu Linux; protocol 2.0)"];
const nginx = ["http", "nginx 1.24.0 (Ubuntu)", ["|_http-server-header: nginx/1.24.0 (Ubuntu)", "|_http-title: Laboratório de testes"]];
const nginxTls = ["ssl/http", "nginx 1.24.0 (Ubuntu)", ["|_http-title: Laboratório de testes"]];
const apache = ["http", "Apache httpd 2.4.58 ((Ubuntu))", ["|_http-server-header: Apache/2.4.58 (Ubuntu)", "|_http-title: Laboratório de testes"]];
const mysql = ["mysql", "MySQL 8.0.36", []];
const ftp = ["ftp", "vsftpd 3.0.5"];
const samba = ["netbios-ssn", "Samba smbd 4"];

// De onde saem os scans no mapa: Paraíba do Sul (longitude, latitude).
export const HOME = [-43.3, -22.2];

// ip, nome, cidade, país, sigla, longitude, latitude, portas abertas
export const HOSTS = [
  ["192.0.2.1", "firewall.lab", "Santiago", "Chile", "CL", -70.6, -33.4, {}],
  ["192.0.2.10", "alvo.lab", "Frankfurt", "Alemanha", "DE", 8.7, 50.1, { 22: ssh, 80: nginx, 443: nginxTls, 3306: mysql }],
  ["192.0.2.20", "arquivos.lab", "Tóquio", "Japão", "JP", 139.7, 35.7, { 22: ssh, 139: samba, 445: samba }],
  ["192.0.2.77", "", "Lagos", "Nigéria", "NG", 3.4, 6.5, { 80: nginx }],
  ["198.51.100.14", "", "Nova York", "Estados Unidos", "US", -74, 40.7, { 80: nginx, 443: nginxTls }],
  ["198.51.100.23", "", "São Francisco", "Estados Unidos", "US", -122.4, 37.8, { 22: ssh, 443: nginxTls }],
  ["198.51.100.37", "", "Cidade do México", "México", "MX", -99.1, 19.4, { 21: ftp, 80: apache }],
  ["198.51.100.90", "", "Reykjavik", "Islândia", "IS", -21.9, 64.1, { 22: ssh }],
  ["198.51.100.141", "", "Cairo", "Egito", "EG", 31.2, 30, { 21: ftp, 22: ssh }],
  ["203.0.113.5", "", "Mumbai", "Índia", "IN", 72.9, 19.1, { 80: apache, 3306: mysql }],
  ["203.0.113.18", "", "Singapura", "Singapura", "SG", 103.8, 1.4, { 22: ssh, 80: nginx, 443: nginxTls }],
  ["203.0.113.66", "", "Sydney", "Austrália", "AU", 151.2, -33.9, { 80: nginx }],
  ["203.0.113.104", "", "Cidade do Cabo", "África do Sul", "ZA", 18.4, -33.9, { 22: ssh, 80: apache }],
  ["203.0.113.212", "", "Nairóbi", "Quênia", "KE", 36.8, -1.3, { 21: ftp }],
].map(([ip, name, city, country, code, lon, lat, ports]) => {
  // Tempo de resposta coerente com a distância até o interior do Rio de Janeiro.
  const rad = Math.PI / 180;
  const cos = Math.sin(lat * rad) * Math.sin(HOME[1] * rad) + Math.cos(lat * rad) * Math.cos(HOME[1] * rad) * Math.cos((lon - HOME[0]) * rad);
  const ms = 6 + Math.acos(cos) * 6371 / 75;
  const open = Object.keys(ports).length > 0;
  return { ip, name, city, country, code, lon, lat, ports, ms, label: name || ip, hops: 8 + Math.round(ms / 30), closed: open ? "closed" : "filtered", os: open && "Linux 5.4 - 6.8" };
});

// "192.0.2.0/24" e as outras duas redes: devolve os endereços simulados dela.
export const inNetwork = (text) => {
  const m = /^(192\.0\.2|198\.51\.100|203\.0\.113)\.0\/24$/.exec(text);
  return m && HOSTS.filter((h) => h.ip.startsWith(`${m[1]}.`));
};
export const known = (target) => HOSTS.find((h) => h.name === target || h.ip === target);
