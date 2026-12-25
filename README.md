# MediaFire — Baixar arquivos selecionados em lote

[🇧🇷 Português](README.md) · [🇬🇧 English](README.en.md) · [🇷🇺 Русский](README.ru.md)

[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-userscript-2b6cb0?logo=tampermonkey)](https://www.tampermonkey.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/xkhalahari/mediafire-batch-download?style=social)](https://github.com/xkhalahari/mediafire-batch-download/stargazers)

Userscript para [Tampermonkey](https://www.tampermonkey.net/) (também funciona em Violentmonkey) que lista **todos os arquivos de uma pasta do MediaFire**, permite marcar os que você quer e baixá-los um por um, com intervalo, filtro e log de progresso.

## O que faz

- Lista os arquivos usando a própria API interna do MediaFire (com paginação, sem precisar rolar a página)
- Checkboxes para selecionar, botões **Todos / Nenhum / Inverter** e campo de filtro por nome
- Baixa os arquivos selecionados em sequência, resolvendo o link direto de cada um
- Atraso configurável entre downloads (padrão: 2,5 s)
- Opção **Incluir subpastas** (até 4 níveis)
- Botão **Parar**, painel recolhível e log com o resultado de cada arquivo

## Instalação

**[👉 Instalar com 1 clique no Tampermonkey](https://raw.githubusercontent.com/xkhalahari/mediafire-batch-download/main/mediafire-baixar-selecionados.user.js)** (o Tampermonkey detecta o `.user.js` e abre a tela de instalação; ou siga os passos manuais abaixo)

1. Instale o [Tampermonkey](https://www.tampermonkey.net/) no seu navegador
2. Abra o Tampermonkey → **Painel → Adicionar novo script**
3. Cole o conteúdo de [`mediafire-baixar-selecionados.user.js`](mediafire-baixar-selecionados.user.js) e salve (`Ctrl+S`)
4. Abra uma pasta do MediaFire (`https://www.mediafire.com/folder/...`)

## Uso

1. O painel aparece no canto inferior direito com os arquivos da pasta
2. Marque os arquivos desejados e clique em **⬇ Baixar selecionados**
3. Acompanhe o progresso e o log no próprio painel

## ⚠️ Permissões do navegador (importante)

Navegadores baseados em Chromium (Chrome, Edge, Brave) bloqueiam downloads automáticos em sequência por padrão. Libere para o MediaFire:

- **Configurações → Privacidade e segurança → Configurações de sites → Downloads automáticos → Permitir** (adicione `www.mediafire.com`)
- Permita também **pop-ups** para `www.mediafire.com` (usado apenas como fallback quando o link direto não vem no HTML da página)

## Limitações

- Não gera um ZIP da seleção: os downloads são individuais e sequenciais
- Arquivos protegidos por senha ou links privados sem login podem falhar
- Use com moderação para evitar limitação de taxa por parte do MediaFire

## Licença

MIT — use e modifique à vontade.
