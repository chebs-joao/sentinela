# SENTINELA · landing page

Página de apresentação do SENTINELA, a central de alertas, inventário, monitoramento e análise de rede de uma universidade estadual paranaense, com o simulador das telas em `/simulador/`.

Site estático, sem etapa de build: `index.html`, `css/`, `js/`, `assets/` e `simulador/`. As animações usam GSAP com ScrollTrigger, carregados do jsDelivr; sem eles, a página aparece inteira e parada.

As telas, os endereços e os números vêm de uma simulação com dados fictícios: nada aqui é da rede real.

Testar no computador:

```
py -m http.server 8000
```

Publicação: Vercel, importando este repositório (Framework Preset: Other, sem comando de build, raiz do repositório).
