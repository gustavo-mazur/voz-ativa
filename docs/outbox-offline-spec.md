# Mini-spec — Outbox offline de chamados

**Objetivo:** cidadão consegue registrar um chamado sem internet; o app guarda no
aparelho e envia sozinho quando a conexão voltar.

## Comportamento

1. **Salvar offline.** No envio (passo confirmar), se `navigator.onLine` for
   falso — ou a conexão cair no meio do envio — o chamado inteiro (foto como
   blob, categoria, título, descrição, endereço, coordenadas) é salvo no
   IndexedDB (`voz-ativa-outbox` / store `chamados_pendentes`) e o wizard vai
   pro passo de sucesso em **modo pendente**: sem protocolo, com a mensagem
   "salvo no aparelho — será enviado quando houver conexão".
2. **Sincronizar.** Um hook global (`useOutboxSync`, montado no `_app`) drena a
   fila: na abertura do app, quando o evento `online` dispara e quando o
   usuário/perfil terminam de carregar. Cada item passa pelo fluxo normal de
   envio (**compressão → blur YOLO → Cloudinary → RPC de protocolo → insert**),
   então nenhuma foto sobe sem blur. Sucesso: item sai da fila + toast com o
   protocolo. Falha: para e tenta na próxima janela de conexão.
3. **Limites.** Máximo **5 pendentes** (o 6º é recusado com aviso). Pendente
   com mais de **7 dias** é descartado na próxima sincronização, com toast
   avisando o usuário.

## Decisões de desenho

- **Protocolo só nasce no envio real** — a RPC `gerar_proximo_protocolo` roda no
  banco; offline não há como reservar número. O usuário vê o protocolo via
  toast na sincronização e na lista "Meus chamados".
- **Reenvio no contexto do app, não no service worker** — funciona em iOS e
  Android, reaproveita a sessão Supabase (refresh automático) e o código de
  envio existente. Background Sync API (Android/Chrome) fica como melhoria
  futura por cima do mesmo outbox.
- **Login continua obrigatório** — a sessão Supabase persiste localmente, então
  usuário logado consegue registrar offline. Sem login, o fluxo atual (pedir
  login) não muda.
- **Foto fica sem blur no IndexedDB até o envio** — aceitável: está no aparelho
  do próprio autor; o blur acontece na saída, como hoje.

## Peças

| Peça                     | Papel                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| `lib/outbox.ts`          | CRUD IndexedDB: `salvarPendente` (limite 5), `listarPendentes` (purga expirados), `removerPendente` |
| `lib/chamado-envio.ts`   | `enviarChamado()` — núcleo de envio extraído do `useNovoChamadoSubmit`, usado também pelo sync      |
| `hooks/useOutboxSync.ts` | Drena a fila; montado no `_app`                                                                     |
| `useNovoChamadoSubmit`   | Detecta offline e salva no outbox                                                                   |
| `NovoChamadoStepSucesso` | Variante `pendente` (sem protocolo)                                                                 |
