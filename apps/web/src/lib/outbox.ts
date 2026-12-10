/**
 * Outbox offline: chamados criados sem conexão ficam no IndexedDB até o
 * useOutboxSync conseguir enviá-los pelo fluxo normal (com blur e auth).
 *
 * Limites: no máximo MAX_PENDENTES itens; pendente com mais de EXPIRA_MS
 * é descartado na listagem seguinte (o chamador avisa o usuário).
 */

export interface DadosChamadoPendente {
  categoriaId: string
  titulo: string
  descricao: string | null
  endereco: string | null
  lat: number
  lng: number
}

export interface ChamadoPendente {
  id: string
  criadoEm: number
  // Blob + nome/tipo separados: File dentro do IndexedDB tem histórico de
  // bugs no Safari; Blob puro é estável em todo lugar
  foto: Blob
  fotoNome: string
  fotoTipo: string
  dados: DadosChamadoPendente
}

export const MAX_PENDENTES = 5
export const EXPIRA_MS = 7 * 24 * 60 * 60 * 1000 // 7 dias

const DB_NAME = 'voz-ativa-outbox'
const DB_VERSION = 1
const STORE = 'chamados_pendentes'

export class OutboxCheioError extends Error {
  constructor() {
    super(`Limite de ${MAX_PENDENTES} chamados aguardando envio atingido.`)
    this.name = 'OutboxCheioError'
  }
}

/** Evento customizado disparado quando a fila muda — o banner escuta isso */
export const OUTBOX_CHANGED_EVENT = 'outbox-changed'

function notificarMudanca() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OUTBOX_CHANGED_EVENT))
  }
}

function abrirDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não disponível neste ambiente.'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir o IndexedDB.'))
  })
}

function aguardarRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Operação no IndexedDB falhou.'))
  })
}

async function comStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await abrirDb()
  try {
    const store = db.transaction(STORE, mode).objectStore(STORE)
    return await fn(store)
  } finally {
    db.close()
  }
}

export async function salvarPendente(entrada: {
  foto: File
  dados: DadosChamadoPendente
}): Promise<ChamadoPendente> {
  return comStore('readwrite', async (store) => {
    const total = await aguardarRequest(store.count())
    if (total >= MAX_PENDENTES) throw new OutboxCheioError()

    const item: ChamadoPendente = {
      id: crypto.randomUUID(),
      criadoEm: Date.now(),
      foto: entrada.foto,
      fotoNome: entrada.foto.name || 'foto.jpg',
      fotoTipo: entrada.foto.type || 'image/jpeg',
      dados: entrada.dados,
    }
    await aguardarRequest(store.add(item))
    notificarMudanca()
    return item
  })
}

/**
 * Lista os pendentes em ordem de criação, removendo os expirados no caminho.
 * Devolve quantos foram descartados para o chamador avisar o usuário.
 */
export async function listarPendentes(): Promise<{
  pendentes: ChamadoPendente[]
  expirados: number
}> {
  return comStore('readwrite', async (store) => {
    const todos = await aguardarRequest(store.getAll() as IDBRequest<ChamadoPendente[]>)
    const limite = Date.now() - EXPIRA_MS

    const expirados = todos.filter((item) => item.criadoEm < limite)
    for (const item of expirados) {
      await aguardarRequest(store.delete(item.id))
    }

    const pendentes = todos
      .filter((item) => item.criadoEm >= limite)
      .sort((a, b) => a.criadoEm - b.criadoEm)

    return { pendentes, expirados: expirados.length }
  })
}

export async function removerPendente(id: string): Promise<void> {
  await comStore('readwrite', (store) => aguardarRequest(store.delete(id)))
  notificarMudanca()
}

export async function contarPendentes(): Promise<number> {
  return comStore('readonly', (store) => aguardarRequest(store.count()))
}
