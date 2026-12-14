# Polyglot

Extensão de navegador: selecione um texto em qualquer site e veja na hora um cartão com **definição**, **resumo da Wikipédia** e **tradução**, no estilo do dicionário do Kindle. Funciona com centenas de idiomas.

- **Dicionário**: Wiktionary, com entradas para palavras de milhares de idiomas (definições em inglês).
- **Wikipédia**: resumo do artigo na edição do idioma do texto (~340 edições), com busca de fallback.
- **Tradução**: Wikimedia MinT (código aberto, ~250 idiomas, sem chave), com fallback para MyMemory; LibreTranslate opcional (auto-hospedável).
- **Detecção de idioma** que combina sistema de escrita, `lang` da página e o detector do navegador, o que funciona bem até em palavras soltas.
- Pronúncia pela síntese de voz do navegador, temas claro/sépia/escuro, três modos de abertura (ícone, automático ou com uma tecla pressionada), menu de contexto e atalho `Alt+Shift+L`.
- Interface em português, inglês e espanhol.

## Instalar para desenvolvimento

Não há etapa de build: a pasta do projeto é a extensão.

**Chrome, Edge, Brave, Opera, Vivaldi**
1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative o **Modo do desenvolvedor**.
3. **Carregar sem compactação** e escolha esta pasta.

**Firefox (140+)**
1. Abra `about:debugging#/runtime/this-firefox`.
2. **Carregar extensão temporária** e escolha o `manifest.json`.

Depois de editar o código, clique em recarregar na página de extensões e recarregue a aba de teste.

## Desenvolvimento

| Tarefa | Comando |
| --- | --- |
| Testes unitários (offline) | `node --test tests/` |
| Testes contra as APIs reais | `POLYGLOT_LIVE=1 node --test tests/live.test.js` |
| Página de preview | `python3 -m http.server 8765` e abrir <http://localhost:8765/dev/preview.html> |
| Regerar ícones | `python3 scripts/make_icons.py` |
| Gerar zips para as lojas | `python3 scripts/package.py` → `dist/` |

A **página de preview** (`dev/preview.html`) roda o content script e o background de verdade numa página comum, com um shim da API de extensões, sem instalar nada. Parâmetros úteis: `?select=w-saudade` abre o cartão para uma palavra, `&tab=wikipedia` troca de aba, `&theme=sepia`, `&locale=en`, `&trigger=icon`.

## Arquitetura

```
manifest.json            MV3 único para Chromium e Firefox
src/
  background/
    index.js             wiring: mensagens, menu de contexto, atalho
    router.js            responde às mensagens do content script (usado também pelo preview)
    detect.js            detecção de idioma (escrita + lang da página + CLD do navegador)
    http.js              fetch com timeout, cache LRU, HTML → texto
    providers/           wiktionary.js, wikipedia.js, translate.js (MinT, MyMemory, LibreTranslate)
  content/
    styles.js            CSS do cartão (Shadow DOM fechado, isolado da página)
    content.js           seleção, ícone, cartão, posicionamento, voz
  options/               página de configurações
  popup/                 popup da barra de ferramentas (ativar/desativar por site)
  shared/                settings, lista de idiomas, i18n, CSS das páginas
_locales/                textos da interface (en, pt_BR, es)
```

Fluxo: o content script detecta a seleção e pede ao background `detect` e depois `lookup` (`dictionary` | `wikipedia` | `translation`). Toda a rede passa pelo background, de modo que o CSP e o CORS das páginas nunca interferem. O cartão só busca a aba visível. Se o dicionário não achar nada, ele cai para a tradução automaticamente.

**Compatibilidade entre navegadores.** O código usa `globalThis.browser ?? globalThis.chrome` e APIs com Promise. O manifest declara `background.service_worker` (Chromium) e `background.scripts` (Firefox), e cada navegador usa o seu. O `scripts/package.py` gera um manifest limpo para cada loja.

## Limitações conhecidas

- As definições vêm do Wiktionary em inglês. Para leitores de outros idiomas, a aba Tradução complementa.
- O MinT às vezes alucina em frases muito curtas ou trata palavras com inicial maiúscula como nomes próprios.
- O MyMemory (fallback) tem cota de 5.000 caracteres/dia por IP e mistura memória de tradução colaborativa, de qualidade irregular.
- Não funciona em páginas internas do navegador nem na Chrome Web Store/AMO, onde extensões não podem rodar.

## Antes de publicar

- Escolher uma licença e adicionar um `LICENSE`.
- Trocar o id do Firefox (`browser_specific_settings.gecko.id`) por um definitivo.
- Escrever uma política de privacidade: Chrome Web Store e AMO exigem uma, porque o texto selecionado é enviado a serviços de terceiros.
- Testar o fluxo de permissão do LibreTranslate no Firefox.

## Próximos passos sugeridos

- Dicionários monolíngues (pt.wiktionary, de.wiktionary…) e tradução das definições para o idioma do leitor.
- Tradução local com a Translator API do Chrome (on-device, privada) quando disponível.
- Histórico de consultas e exportação de vocabulário (ex.: Anki).
- Safari (conversão via `xcrun safari-web-extension-converter`) e Firefox para Android.
