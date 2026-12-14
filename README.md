# Care Saúde Animal · Landing page

Landing page de venda do **plano de saúde pet da Care** (cães e gatos), feita a partir do modelo B aprovado no Figma, com versão para celular e fluxo de contratação até o pagamento.

- **Ver a página no ar:** https://andremdros.github.io/care-lp/
- **Arquivo único:** `index.html` abre sozinho, sem servidor (imagens e código embutidos).

| Celular (390px) | Computador (1440px) |
|---|---|
| ![Topo no celular](docs/topo-celular-390.jpg) | ![Topo no computador](docs/topo-computador-1440.jpg) |

> **Protótipo.** Nada é enviado nem cobrado. Nomes, CPF, e-mail, QR code do Pix recorrente, boleto e depoimentos são de exemplo (tutora fictícia: Ana Souza; pet: Paçoca).

---

## O que tem na página

1. **Topo:** "O melhor plano de saúde pet", campo "Como se chama seu pet?" e etiqueta "A partir de R$ 29,90/mês" (o preço fica só na etiqueta).
   - Computador: igual ao Figma (texto à esquerda, foto à direita, duas patinhas turquesa), com faixa amarela em "de saúde pet". O topo tem só o menu e o botão "Contratar" (sem "Área do cliente").
   - Celular: tudo centralizado e todo azul, com a mesma faixa amarela e foto quadrada.
   - A etiqueta fica presa no canto superior esquerdo da foto por um pino e um cordão curto, balança de leve e se endireita ao passar o mouse.
   - O botão amarelo do campo tem seta azul-marinho e vira "Ver planos" quando o nome é digitado.
2. **Faixa corrida** com os diferenciais (sem coparticipação, mesmo preço para qualquer raça, telemedicina 24h…).
3. **Números:** +300 clínicas, telemedicina 24h, 8 estados, 0% de coparticipação.
   - **Clínicas perto de você** (14/12): o botão "Usar minha localização" pede permissão ao navegador e mostra as 3 clínicas credenciadas mais próximas; também aceita CEP ou cidade, ou a escolha do estado e da cidade em "Onde tem rede Care". Logo depois do topo há uma barra de busca da rede. Base: rede credenciada do site da Care.
4. **Planos:** Fast, Clássico, Plus (destaque), Premium e Max, com troca de cão/gato e de idade (0 a 5, 6 a 9, 10 a 14 anos).
5. **Comparativo de coberturas** com busca ("castração", "raio X"…) e carências.
6. **Depoimentos** (textos provisórios do Figma) com rastro de patinhas amarelas animado.
7. **Rodapé.**

## Fluxo de contratação

![Nome do pet, Ver planos e escolha do plano no celular](docs/fluxo-ver-planos.jpg)

![Escolha do plano no computador](docs/escolha-do-plano.jpg)

1. A pessoa digita o nome do pet: a seta vira **"Ver planos"**.
2. Abre a tela cheia **"Escolha o plano de {pet}"** (não é modal: não fecha ao tocar fora, só pelo "Voltar"): idade e plano. O preço já vem ajustado pela idade. No computador, os 5 planos aparecem em colunas lado a lado, cada um com seu botão "Continuar" abaixo da lista; no celular, um embaixo do outro, e o "Continuar" fica só na barra de baixo.
3. **Continuar** leva ao checkout (`#contratar/<plano>/<idade>`) com o nome do pet preenchido.
4. Checkout em 4 passos: pet, plano, dados (o **CPF vem primeiro** e preenche nome, e-mail e celular com dados de exemplo) e pagamento.
5. Uma tela para cada forma de pagamento, depois **"Compra confirmada"** e **"{pet} agora tem Care."** com o recibo "Plano pago".

![Cartão, Pix, boleto, compra confirmada e plano pago](docs/checkout-pagamento.jpg)

## Decisões e diferenças para o Figma

- **Sem a seção "Tem Care perto de você"** (pedido do cliente).
- **Celular feito do zero**: o Figma só tem o computador.
- **Etiqueta de preço** no topo (escolhida entre 5 opções de selo).
- **Painel de planos, checkout e telas de pagamento** não estão no Figma.
- **CEP removido** do cadastro. Atenção: a regra de negócio pede endereço completo do tutor.
- **Formas de pagamento:** cartão de crédito, boleto e Pix recorrente (autoriza uma vez no banco e a mensalidade é paga sozinha todo mês), definidas em 14/12. Gateway Asaas.
- **Preços** vêm da tabela de planos do site (`site/src/site/data.ts`).

## Pendências

- Trocar os **depoimentos provisórios** (todos "Bruno Rodrigues / Tutor da Amora") por reais, com autorização.
- Definir **endereço** no cadastro e a lista final de **formas de pagamento**.
- Ligar o checkout ao **Asaas** (hoje é só simulação).
- Link do WhatsApp ("Mais de 14 anos?") e, quando existir, a entrada da Área do cliente.

## Código

A página faz parte do projeto `site` (Vite + React + TypeScript) e abre pela rota `#lp`. A pasta `codigo/` guarda só as partes da LP e do checkout, para consulta:

| Pasta | O que é |
|---|---|
| `codigo/lp/LP.tsx` | A página: topo, faixa, números, planos, comparativo, depoimentos, rodapé |
| `codigo/lp/Contratacao.tsx` | Tela cheia "Escolha o plano" |
| `codigo/lp/lp.css` | Estilos da LP (celular primeiro; computador a partir de 900px) |
| `codigo/rede/geo.ts` | Distâncias, busca por CEP/cidade e localização do usuário (usado pelo bloco de clínicas) |
| `codigo/checkout/` | Checkout, telas de pagamento (`Pagamento.tsx`) e máscaras |
| `codigo/assets/` | Imagens e ícones exportados do Figma |

Para gerar o `index.html` de novo, dentro de `site/`:

```bash
python3 scripts/export-html.py --hash lp --out ../care-lp.html
```

O arquivo gerado abre direto na LP, inclusive em prévias que não deixam mudar o endereço. Os caminhos de imagem precisam ser escritos por inteiro (`/assets/lp/...`) para entrarem no arquivo único.
