# JP Burguer — Cardápio Digital

Cardápio digital *mobile first* da **JP Burguer** ("O melhor que tá tendo"). O cliente monta o pedido e o finaliza pelo **WhatsApp** com uma mensagem já preenchida.
HTML, CSS e JavaScript puro, sem backend e sem dependências. Pronto para hospedagem estática (Cloudflare Pages).

## Configurado
- WhatsApp: +55 81 9361-4736 (`js/config.js` → `whatsappNumber`)
- Horários: segunda fechado · terça a quinta 18:30–23:00 · sexta a domingo 18:00–23:00
- Fora do horário, o cardápio pode ser consultado, mas a finalização fica bloqueada (o carrinho continua salvo).

## ⚠️ Pendências com o cliente

| Item | Arquivo |
|---|---|
| Agendamento deve existir no site? (`enabled: true` ativa) | `js/config.js` → `scheduling` |
| Faz entrega? Taxa fixa, por bairro ou a combinar? | `js/config.js` → `orderTypes`, `delivery` |
| Composição do "Combo Simples" (5 hambúrguer por R$ 44,00?) | `js/products.js` |
| Combos 3Queijos / Duplo Coalheeg / Duplo Cheddar incluem batata e refrigerante? | `js/products.js` |
| Descrição do Cachorro Quente e da Coxinha; sabores de refrigerante | `js/products.js` |
| Em quais itens os adicionais (R$ 2,00) são permitidos | `js/products.js` |
| Fotos reais dos produtos (sem foto, o site usa o logo) | `assets/images/` + campo `image` |

## Estrutura
```
cardapio-digital/
├── index.html            # Página e modais
├── _headers              # Cabeçalhos de segurança (Cloudflare Pages)
├── css/style.css         # Estilos (cores da marca em :root)
├── js/
│   ├── config.js         # Dados do estabelecimento
│   ├── products.js       # Cardápio
│   ├── utils.js          # Utilitários
│   ├── catalog.js        # Regras (adicionais, preços, aberto/fechado, horários)
│   ├── cart.js           # Carrinho + LocalStorage
│   ├── checkout.js       # Formulário, validação, mensagem e WhatsApp
│   └── main.js           # Interface e eventos
├── assets/images/logo.webp
└── assets/icons/         # Favicons
```

## Rodar localmente
VS Code → botão direito no `index.html` → **Open with Live Server**. No celular (mesmo Wi-Fi): `http://IP-DO-PC:5500`.

## Publicação
### GitHub
```bash
git init
git add .
git commit -m "feat: cardápio digital JP Burguer"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/jp-burguer-cardapio.git
git push -u origin main
```
### Cloudflare Pages
1. Conta Cloudflare (de preferência do estabelecimento): **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Selecione o repositório. **Framework preset:** None · **Build command:** (vazio) · **Output directory:** `/`
3. **Save and Deploy** → `https://<projeto>.pages.dev`. Cada `git push` atualiza o site.
4. Domínio próprio: **Custom domains** → **Set up a custom domain**.
