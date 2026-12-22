# JP Burguer — Cardápio Digital

Cardápio digital interativo da **JP Burguer**. O cliente monta o pedido pelo celular, escolhe adicionais, revisa o carrinho e envia o pedido pronto pelo **WhatsApp**.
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
