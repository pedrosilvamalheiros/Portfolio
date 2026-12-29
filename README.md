# Portfólio de Pedro Silva Malheiros

Site pessoal sobre meu trabalho com redes e suporte, meus estudos em cibersegurança e meus projetos de desenvolvimento.

**Site:** https://pedrosilvamalheiros.github.io/Portfolio/

## Como foi feito

HTML, CSS e JavaScript puros, com apoio do Claude (IA). Não há bibliotecas nem etapa de build.

```
index.html    conteúdo
style.css     aparência
script.js     interação do mapa de rede
assets/       fonte, ícone e imagem de compartilhamento
```

## Rodar no computador

```bash
git clone https://github.com/pedrosilvamalheiros/Portfolio.git
cd Portfolio
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.

## Cuidados de segurança

- A política de segurança (CSP) no `index.html` só aceita arquivos do próprio site. Por isso, não use `style="..."`, `onclick="..."` nem scripts de outros endereços.
- O site não usa cookies, formulários ou rastreadores.
- O mapa de rede é ilustrativo. Não publique endereços, nomes de equipamentos ou regras reais do trabalho.
- Antes de publicar, revise as mudanças e confira se não há senha, chave ou dado de terceiros.

## Créditos

Fonte [Archivo](https://github.com/Omnibus-Type/Archivo), licença SIL Open Font License (`assets/archivo-OFL.txt`).
