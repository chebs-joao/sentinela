# SENTINELA · landing page

Página de apresentação do SENTINELA, a central de alertas, inventário, monitoramento e análise de rede de uma universidade estadual paranaense, com o simulador das telas em `/simulador/`.

Site estático, sem etapa de build: `index.html`, `entrar.html`, `css/`, `js/`, `assets/` e `simulador/`. As animações usam GSAP com ScrollTrigger, carregados do jsDelivr; sem eles, a página aparece inteira e parada.

As telas, os endereços e os números vêm de uma simulação com dados fictícios: nada aqui é da rede real.

## Acesso ao simulador

O simulador só abre com usuário e senha de teste. Quem cuida disso é o `middleware.js`, que a Vercel roda antes de entregar qualquer arquivo de `/simulador/`: sem sessão, a pessoa vai para `/entrar`; `/sair` encerra a sessão, que dura 12 horas.

O repositório é público, então não há senha aqui: o `middleware.js` guarda só o sal e um verificador de cada acesso (SHA-256 da chave PBKDF2 da senha). A tabela é gerada por quem mantém o projeto, a partir de uma lista que não fica no repositório. O `package.json` existe só para a Vercel tratar o `middleware.js` como módulo ES; não há dependências.

Testar no computador (o servidor do Python não roda o middleware, então ali o simulador abre sem login):

```
py -m http.server 8000
```

Publicação: Vercel, importando este repositório (Framework Preset: Other, sem comando de build, raiz do repositório).
