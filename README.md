# Portfólio de Pedro Silva Malheiros

Site pessoal sobre meus projetos de desenvolvimento, meus estudos em cibersegurança e meu trabalho com redes e suporte.

**Site:** https://pedrosilvamalheiros.github.io/Portfolio/

## Como foi feito

HTML, CSS e JavaScript puros, com apoio do Claude (IA). Não há bibliotecas nem etapa de build. A rede da abertura é um desenho SVG, animado com SVG e CSS.

```
index.html    conteúdo
style.css     aparência
script.js     interação da rede e controle das animações
terminal.js   terminal simulado da seção de cibersegurança
hosts.js      endereços fictícios usados pelo terminal e pelo mapa
world.js      mapa-múndi que mostra o que o terminal encontra
effects.js    efeitos da tela, ataque simulado e cópia do e-mail
assets/       fonte, ícone e imagens
dona-metade/  site de demonstração de uma pizzaria fictícia
```

## Rodar no computador

```bash
git clone https://github.com/pedrosilvamalheiros/Portfolio.git
cd Portfolio
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.

## Animações

Quem pede menos movimento no sistema vê tudo parado. A cena da abertura tem botão de pausa e para sozinha fora da tela. Os efeitos ligados à rolagem usam `animation-timeline`; navegadores sem esse recurso mostram a página pronta, sem o efeito.

## Cuidados de segurança

- A política de segurança (CSP) no `index.html` só aceita arquivos do próprio site. Por isso, não use `style="..."`, `onclick="..."` nem scripts de outros endereços.
- O terminal é uma simulação: não faz scan nem acessa a rede, e tudo o que é digitado aparece como texto puro.
- O site não usa cookies nem rastreadores.
- A rede da abertura é ilustrativa. Não publique endereços, nomes de equipamentos ou regras reais do trabalho.
- Os endereços em `hosts.js` ficam nas redes reservadas para documentação (RFC 5737). Não use IPs reais ali.
- Antes de publicar, revise as mudanças e confira se não há senha, chave ou dado de terceiros.

## Dona Metade

Demonstração em https://pedrosilvamalheiros.github.io/Portfolio/dona-metade/. Nomes, preços e contatos são fictícios, e nenhum pedido é enviado. As animações são feitas em SVG, CSS e Web Animations, sem bibliotecas, e ficam paradas para quem pede menos movimento no sistema. O pedido fica só na aba aberta do navegador (`sessionStorage`). Para adaptar a um cliente real, troque os textos do `index.html`, preencha `ZAP` no `script.js` e retire o `noindex`.

## Créditos

Fonte [Archivo](https://github.com/Omnibus-Type/Archivo), licença SIL Open Font License (`assets/archivo-OFL.txt`). Rubik e Shrikhand, na mesma licença (`dona-metade/OFL.txt`).

O contorno do mapa-múndi vem do Natural Earth, de domínio público.
