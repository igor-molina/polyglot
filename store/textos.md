# Textos para as lojas

Nome: **Polyglot**
Categoria: Ferramentas (Chrome: *Tools*; Edge: *Productivity*; Firefox: *Language Support*)
Política de privacidade: https://github.com/igor-molina/polyglot/blob/main/PRIVACY.md
Suporte: https://github.com/igor-molina/polyglot/issues

## Resumo (até 132 caracteres)

**pt-BR:** Selecione um texto em qualquer site para ver definição, Wikipédia e tradução em um cartão. Centenas de idiomas.

**en:** Select text on any website to see its definition, Wikipedia summary and translation. Hundreds of languages.

## Descrição (pt-BR)

Selecione uma palavra ou um trecho em qualquer site e veja um cartão simples ao lado, sem sair da página.

• Dicionário: definições do Wiktionary para palavras de milhares de idiomas (as definições são em inglês).
• Wikipédia: resumo do artigo no idioma do texto.
• Tradução: para o seu idioma, com cerca de 250 idiomas pelo serviço aberto da Wikimedia.

Recursos:
• Abre por um ícone, automaticamente ou segurando uma tecla
• Menu de contexto e atalho Alt+Shift+L
• Pronúncia em voz alta, quando o navegador tem voz para o idioma
• Temas claro, sépia e escuro, com três tamanhos de texto
• Desative nos sites que quiser
• Gratuito, de código aberto, sem anúncios e sem rastreamento

Privacidade: o texto consultado é enviado aos serviços que respondem à consulta (Wikimedia e, como reserva na tradução, MyMemory). Não consulte informações confidenciais.

## Descrição (en)

Select a word or a passage on any website and get a simple card next to it, without leaving the page.

• Dictionary: Wiktionary definitions for words in thousands of languages (definitions are in English).
• Wikipedia: article summary in the language of the text.
• Translation: into your language, with about 250 languages through Wikimedia's open service.

Features:
• Opens from an icon, automatically, or while holding a key
• Context menu and Alt+Shift+L shortcut
• Read-aloud pronunciation, when your browser has a voice for the language
• Light, sepia and dark themes, three text sizes
• Turn it off on any site
• Free, open source, no ads and no tracking

Privacy: the text you look up is sent to the services that answer the lookup (Wikimedia and, as a translation fallback, MyMemory). Do not look up confidential information.

## Formulário de privacidade (Chrome e Edge)

Os formulários pedem as respostas em inglês.

**Single purpose**

> Show information about the text the user selects on a web page: dictionary definition, Wikipedia summary and translation.

**Justificativas das permissões**

| Permissão | Texto |
| --- | --- |
| `storage` | Saves the user's settings: languages, theme, how the card opens and disabled sites. |
| `contextMenus` | Adds a "Look up with Polyglot" item to the right-click menu for selected text. |
| `activeTab` | Lets the toolbar popup show the current site's name so the user can turn the extension off on it, and lets the keyboard shortcut act on the current tab. |
| Content script em todos os sites (`http`, `https`, `file`) | The user can select text on any page, so the script must be present to detect the selection and show the lookup card next to it. It does not collect or send page content other than the text the user looks up. Local files need a separate opt-in in the browser. |
| `*.wikipedia.org`, `*.wiktionary.org` | Fetch article summaries and dictionary definitions for the selected text. |
| `cxserver.wikimedia.org` | Wikimedia's machine translation service (MinT). |
| `api.mymemory.translated.net` | Fallback translation service. |
| `https://*/*`, `http://*/*` (opcionais) | Not granted at install. Requested only if the user enters their own LibreTranslate server, and only for that server's origin. |

**Remote code:** *No*. Todo o código vai no pacote; das APIs vêm apenas dados.

**Data usage:** marque **Website content** (o texto selecionado) e confirme as três declarações (não vende dados, não usa para outra finalidade, não usa para análise de crédito).

**Authentication information:** a chave do LibreTranslate é opcional, fica no navegador e só vai para o servidor do próprio usuário. Não marque como dado coletado pelo desenvolvedor.

## Notas para o revisor (Firefox)

> No build step and no minified code: the package contains the source as written. To test, open any page, select a word and click the icon that appears. No account or key is needed. Repository: https://github.com/igor-molina/polyglot
