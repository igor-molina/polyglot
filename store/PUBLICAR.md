# Como publicar

Os textos de cada campo estão em [textos.md](textos.md) e as imagens em [imagens/](imagens/).

## 1. Antes de enviar

- [ ] Carregar a extensão no Chrome e no Firefox e testar: ícone, cartão, três abas, menu de contexto, `Alt+Shift+L`, popup, configurações e desativar por site.
- [ ] Commit e push, para o link da política de privacidade funcionar.
- [ ] Gerar os pacotes: `python3 scripts/package.py` (saem em `dist/`).

## 2. Firefox (grátis)

1. Entrar em <https://addons.mozilla.org/developers/> com uma conta Mozilla.
2. **Submit a New Add-on** → *On this site*.
3. Enviar `dist/polyglot-0.1.0-firefox.zip`.
4. Sobre código-fonte: responder **No** (não há minificação nem build).
5. Preencher nome, resumo, descrição, categoria, licença **MIT**, política de privacidade e notas para o revisor.

## 3. Edge (grátis)

1. Registrar-se no Partner Center: <https://partner.microsoft.com/dashboard/microsoftedge/>.
2. **Create new extension** e enviar `dist/polyglot-0.1.0-chromium.zip`.
3. Preencher a página da loja e o formulário de privacidade.

## 4. Chrome Web Store (US$ 5, uma vez)

1. Entrar em <https://chrome.google.com/webstore/devconsole>, pagar a taxa, verificar o e-mail de contato e ativar a verificação em duas etapas na conta Google.
2. **Novo item** e enviar `dist/polyglot-0.1.0-chromium.zip`.
3. Página da loja: descrição, categoria, screenshots 1280×800 e imagem promocional 440×280.
4. Aba **Privacidade**: usar as respostas de [textos.md](textos.md).
5. **Enviar para revisão**.

O e-mail de contato do desenvolvedor aparece publicamente em algumas lojas. Se preferir, crie um e-mail só para o projeto.

## Atualizações

Aumente `version` no `manifest.json` e no `package.json`, gere os zips e envie como nova versão em cada loja.
