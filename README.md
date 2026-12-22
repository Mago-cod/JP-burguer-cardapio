# JP Burguer — Cardápio Digital

Cardápio digital interativo da **JP Burguer** ("O melhor que tá tendo"). O cliente monta o pedido pelo celular, escolhe adicionais, revisa o carrinho e envia o pedido pronto pelo **WhatsApp**.
HTML, CSS e JavaScript puro, *mobile first*, sem backend e sem dependências.

## Funcionalidades
- Cardápio por categorias, busca, destaques e aviso de aberto/fechado
- Adicionais, escolhas obrigatórias e observações por item
- Carrinho salvo no aparelho (LocalStorage)
- Finalização com entrega ou retirada, endereço completo e **forma de pagamento** (Pix, cartão ou dinheiro com troco)
- **Número do pedido** (ex.: `#2212-1932-K7`) para identificar o pedido no balcão
- **Meus dados**: nome, telefone, endereço e pagamento lembrados no aparelho para o próximo pedido
- **Prévia do link** no WhatsApp e nas redes sociais (Open Graph)

## Configurado
- WhatsApp: +55 81 9361-4736 (`js/config.js` → `whatsappNumber`)
- Horários: segunda fechado · terça a quinta 18:30–23:00 · sexta a domingo 18:00–23:00

## ⚠️ Antes de publicar
No `index.html`, troque **`SEU-USUARIO`** pelo seu usuário do GitHub nas tags `og:url` e `og:image`. Sem isso, a prévia do link não aparece.

## ⚠️ Pendências com o cliente
| Item | Arquivo |
|---|---|
| Formas de pagamento aceitas | `js/config.js` → `paymentMethods` |
| Agendamento deve existir no site? | `js/config.js` → `scheduling.enabled` |
| Faz entrega? Taxa fixa, por bairro ou a combinar? | `js/config.js` → `orderTypes`, `delivery` |
| Composição do "Combo Simples" (5 hambúrguer por R$ 44,00?) | `js/products.js` |
| Combos 3Queijos / Duplo Coalheeg / Duplo Cheddar incluem batata e refrigerante? | `js/products.js` |
| Descrição do Cachorro Quente e da Coxinha; sabores de refrigerante | `js/products.js` |
| Em quais itens os adicionais (R$ 2,00) são permitidos | `js/products.js` |
| Fotos reais dos produtos (sem foto, o site usa o logo) | `assets/images/` + campo `image` |

## Estrutura
```
├── index.html            # Página, modais e tags de prévia (Open Graph)
├── _headers              # Segurança (Cloudflare Pages)
├── .nojekyll             # Publica os arquivos como estão no GitHub Pages
├── css/style.css
├── js/
│   ├── config.js         # Dados do estabelecimento
│   ├── products.js       # Cardápio
│   ├── utils.js          # Utilitários
│   ├── catalog.js        # Regras do cardápio e horários
│   ├── cart.js           # Carrinho
│   ├── customer.js       # "Meus dados" (salvos só no aparelho)
│   ├── checkout.js       # Finalização, pagamento, nº do pedido e WhatsApp
│   └── main.js           # Interface
└── assets/
    ├── images/           # logo.webp, og-image.jpg
    └── icons/            # favicons
```

## Rodar localmente
VS Code → botão direito no `index.html` → **Open with Live Server**.

## Publicar (GitHub Pages)
```bash
git add .
git commit -m "feat: pagamento, número do pedido, meus dados e prévia do link"
git push
```
**Settings → Pages → Deploy from a branch → `main` / `(root)`**.
