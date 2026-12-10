# Roteiro — Pitch Voz Ativa (3 minutos)

> Ritmo-alvo: ~140–150 palavras/min. Total: ~390–450 palavras (somente as falas). Um único pedido.

---

## 0:00–0:20 — Gancho

Hoje, um morador de Santa Helena sai de casa, encontra um buraco na rua na frente de casa, tira foto com o celular — e não sabe para quem mandar. Liga para a prefeitura, cai em secretaria errada, desiste. O buraco continua lá na semana seguinte.

---

## 0:20–0:50 — Problema

Esse cidadão não tem canal. Não existe um lugar onde ele registre o problema, receba um número de protocolo e acompanhe o que está sendo feito. Do outro lado, o gestor municipal também sofre: as demandas chegam por WhatsApp informal, por ligação, por bilhete. Sem registro, sem prioridade, sem dados. Como decidir onde investir a verba de manutenção sem saber onde estão os problemas mais críticos da cidade?

---

## 0:50–1:40 — Solução + demo

É exatamente isso que o Voz Ativa resolve. Deixa eu mostrar.

[DEMO — tela 1: cidadão abre o app no celular, sem instalar nada da loja]

O cidadão acessa pelo navegador do celular. Em quatro passos — foto, categoria, localização e confirmação — o problema está registrado. Ele recebe na hora o protocolo **SHL-2026-0042**.

[DEMO — tela 2: tela "Meus Chamados" com status atual]

A qualquer momento ele pode acompanhar o status: Aberto, Em Análise, Em Execução, Resolvido.

[DEMO — tela 3: notificação WhatsApp chegando no celular]

Aquela frustração de nunca receber retorno? Quando a prefeitura atualiza o status, o cidadão recebe uma mensagem automática no WhatsApp — sem precisar abrir o app.

[DEMO — tela 4: mapa público de incidentes e dashboard admin]

> Nota ao apresentador: demonstrar o painel admin em ambiente de desenvolvimento (o painel ainda não está acessível em produção).

No painel da prefeitura, os incidentes aparecem no mapa, agrupados por proximidade e categoria. O gestor vê os KPIs, muda o status e, se precisar, gera um relatório em PDF por secretaria. Tudo rastreado, tudo documentado.

---

## 1:40–2:10 — Por que agora / diferencial

O produto está construído e funcionando. O cidadão consegue abrir um chamado com foto e GPS, acompanhar o status e ser notificado no WhatsApp — hoje, em ambiente de desenvolvimento. A prefeitura de Santa Helena não tem solução equivalente. E o início de mandato é o melhor momento para consolidar um canal de diálogo direto com o cidadão. A arquitetura foi desenhada para replicar em outros municípios — sem servidor próprio, sem custo de infraestrutura pesado.

---

## 2:10–2:40 — Mercado + modelo

O Brasil tem 5.570 municípios. A grande maioria não possui canal digital oficial para reporte de problemas urbanos. Começamos pelo Paraná. O modelo é simples: piloto gratuito agora em Santa Helena — sem contrato, sem licitação, sem desembolso. Após validação, o produto pode ser sustentado por uma mensalidade acessível por município, viabilizável por emenda parlamentar ou convênio com o estado, dentro dos limites de dispensa da Lei 14.133/2021.

---

## 2:40–3:00 — Pedido (CTA único)

O nosso pedido é um só: o apoio da Câmara Municipal de Santa Helena para lançar o piloto gratuito nos próximos trinta dias. Sem custo para a prefeitura, sem compromisso de continuidade. Só a chance de provar, com dados reais, que Santa Helena pode ser referência em gestão urbana participativa no Paraná.

---

## Colas para o Q&A da banca

- **"Quanto custa?"** → No piloto, zero para a prefeitura. A infraestrutura roda em planos gratuitos ou de baixíssimo custo (Supabase, Vercel, Cloudinary). Pós-piloto, a mensalidade por município é estimada em faixa acessível para pequenos municípios, viabilizável por emenda ou convênio.

- **"É seguro / LGPD?"** → Os dados ficam em banco Supabase com autenticação e Row-Level Security. O cidadão fornece apenas nome, telefone e localização do problema — sem dados sensíveis. A adequação formal à LGPD é um passo planejado antes do deploy de produção.

- **"Quem mantém?"** → A equipe de desenvolvimento mantém o produto durante o piloto. A sustentabilidade de longo prazo vem do modelo SaaS por município, com suporte incluso na mensalidade.

- **"Já funciona?"** → Os fluxos principais funcionam em ambiente de desenvolvimento: abertura de chamado com foto e GPS, protocolo, acompanhamento de status, mapa público, notificações WhatsApp e geração de PDF. Alguns ajustes de estabilização estão planejados antes do deploy de produção — o piloto nos dá o prazo para finalizá-los com dados reais.
