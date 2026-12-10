-- ============================================================
-- urbana-app — seed.sql
-- Dados iniciais de desenvolvimento
-- Rodar APÓS 001_init.sql no Supabase SQL Editor
-- ============================================================

-- ── 0. LIMPAR dados existentes (para re-rodar o seed) ─────────────
-- Desativar triggers temporariamente para evitar conflitos
SET session_replication_role = replica;

DELETE FROM notificacoes_pendentes;
DELETE FROM historico_incidentes;
DELETE FROM historico_chamados;
DELETE FROM chamados;
DELETE FROM incidentes;
-- Apenas admins fictícios do seed (preserva admins reais da equipe)
DELETE FROM admins WHERE id IN (
  '22222222-0000-0000-0000-000000000002',
  '22222222-0000-0000-0000-000000000003',
  '22222222-0000-0000-0000-000000000004',
  '22222222-0000-0000-0000-000000000005'
);
DELETE FROM usuarios;
DELETE FROM categorias;
DELETE FROM municipios;

-- Limpar auth.users de teste (apenas UUIDs do seed)
DELETE FROM auth.users WHERE email IN (
  'alberto@dev.urbana.app',
  'ana@dev.urbana.app',
  'roberto@dev.urbana.app',
  'admin@santahelena.pr.gov.br',
  'superadmin@dev.urbana.app'
);

SET session_replication_role = DEFAULT;

-- ============================================================
-- 1. MUNICÍPIOS
-- ============================================================

INSERT INTO municipios (id, slug, nome, estado, primary_color, logo_url, ativo, latitude, longitude) VALUES
  (
    '11111111-0000-0000-0000-000000000001',
    'santahelena',
    'Santa Helena',
    'PR',
    '#1A56DB',
    NULL,
    true,
    -24.8621,
    -54.3312
  ),
  -- Município extra para testes de isolamento multi-tenant
  (
    '11111111-0000-0000-0000-000000000002',
    'toledo',
    'Toledo',
    'PR',
    '#16A34A',
    NULL,
    true,
    -24.7273,
    -53.7417
  );

-- ============================================================
-- 2. USUÁRIOS AUTH (auth.users — Supabase Auth internal)
-- IDs fixos para facilitar desenvolvimento e depuração
-- ============================================================

-- Alberto: cidadão persona primária
INSERT INTO auth.users (
  id, instance_id, email, encrypted_password,
  email_confirmed_at, raw_user_meta_data,
  aud, role, created_at, updated_at
) VALUES (
  '22222222-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'alberto@dev.urbana.app',
  '',                                    -- sem senha (OTP por email)
  now(),
  '{"nickname": "AlbertoSH", "telefone": "+5545999110001"}',
  'authenticated',
  'authenticated',
  now(), now()
);

-- Ana: servidora da Secretaria de Obras (cidadã comum + acesso admin separado)
INSERT INTO auth.users (
  id, instance_id, email, encrypted_password,
  email_confirmed_at, raw_user_meta_data,
  aud, role, created_at, updated_at
) VALUES (
  '22222222-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000000',
  'ana@dev.urbana.app',
  '',
  now(),
  '{"nickname": "AnaObrasSH", "telefone": "+5545999220002"}',
  'authenticated',
  'authenticated',
  now(), now()
);

-- Roberto: secretário / gestor
INSERT INTO auth.users (
  id, instance_id, email, encrypted_password,
  email_confirmed_at, raw_user_meta_data,
  aud, role, created_at, updated_at
) VALUES (
  '22222222-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000000',
  'roberto@dev.urbana.app',
  '',
  now(),
  '{"nickname": "RobertoGestor", "telefone": "+5545999330003"}',
  'authenticated',
  'authenticated',
  now(), now()
);

-- Admin dev (login no painel — acesso via apps/admin)
INSERT INTO auth.users (
  id, instance_id, email, encrypted_password,
  email_confirmed_at, raw_user_meta_data,
  aud, role, created_at, updated_at
) VALUES (
  '22222222-0000-0000-0000-000000000004',
  '00000000-0000-0000-0000-000000000000',
  'admin@santahelena.pr.gov.br',
  '',
  now(),
  '{"nome": "Admin Santa Helena"}',
  'authenticated',
  'authenticated',
  now(), now()
);

-- Superadmin dev (papel SUPERADMIN — acesso irrestrito)
INSERT INTO auth.users (
  id, instance_id, email, encrypted_password,
  email_confirmed_at, raw_user_meta_data,
  aud, role, created_at, updated_at
) VALUES (
  '22222222-0000-0000-0000-000000000005',
  '00000000-0000-0000-0000-000000000000',
  'superadmin@dev.urbana.app',
  '',
  now(),
  '{"nome": "Superadmin Dev"}',
  'authenticated',
  'authenticated',
  now(), now()
);

-- Fix GoTrue NULL scan error for seeded users
-- GoTrue (>= v2.x) não aceita NULL em nenhuma destas colunas de texto;
-- uma única linha com NULL quebra TODAS as operações de auth do projeto.
UPDATE auth.users SET
  confirmation_token         = COALESCE(confirmation_token, ''),
  recovery_token             = COALESCE(recovery_token, ''),
  email_change               = COALESCE(email_change, ''),
  email_change_token_new     = COALESCE(email_change_token_new, ''),
  email_change_token_current = COALESCE(email_change_token_current, ''),
  phone_change               = COALESCE(phone_change, ''),
  phone_change_token         = COALESCE(phone_change_token, ''),
  reauthentication_token     = COALESCE(reauthentication_token, '');

-- Usuários inseridos manualmente precisam de uma identity para login OTP
INSERT INTO auth.identities (
  id, user_id, provider_id, provider, identity_data,
  last_sign_in_at, created_at, updated_at
)
SELECT
  gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now(), now()
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM auth.identities i
  WHERE i.user_id = u.id AND i.provider = 'email'
);

-- ============================================================
-- 3. USUÁRIOS (tabela pública — estende auth.users)
-- ============================================================

INSERT INTO usuarios (
  id, municipio_id, telefone, nickname,
  consentimento_lgpd, consentimento_at,
  nivel, total_chamados, total_resolvidos, criado_em
) VALUES
  -- Alberto: OBSERVADOR com alguns chamados
  (
    '22222222-0000-0000-0000-000000000001',
    '11111111-0000-0000-0000-000000000001',
    '+5545999110001',
    'AlbertoSH',
    true, now() - INTERVAL '30 days',
    'OBSERVADOR', 3, 1,
    now() - INTERVAL '30 days'
  ),
  -- Ana: FISCAL (nível mais alto — também usa o painel via admins)
  (
    '22222222-0000-0000-0000-000000000002',
    '11111111-0000-0000-0000-000000000001',
    '+5545999220002',
    'AnaObrasSH',
    true, now() - INTERVAL '60 days',
    'FISCAL', 5, 4,
    now() - INTERVAL '60 days'
  ),
  -- Roberto: OBSERVADOR (acessa painel como GESTOR via admins)
  (
    '22222222-0000-0000-0000-000000000003',
    '11111111-0000-0000-0000-000000000001',
    '+5545999330003',
    'RobertoGestor',
    true, now() - INTERVAL '90 days',
    'OBSERVADOR', 0, 0,
    now() - INTERVAL '90 days'
  )
ON CONFLICT (id) DO UPDATE SET
  municipio_id = EXCLUDED.municipio_id,
  telefone = EXCLUDED.telefone,
  nickname = EXCLUDED.nickname,
  consentimento_lgpd = EXCLUDED.consentimento_lgpd,
  consentimento_at = EXCLUDED.consentimento_at,
  nivel = EXCLUDED.nivel,
  total_chamados = EXCLUDED.total_chamados,
  total_resolvidos = EXCLUDED.total_resolvidos,
  criado_em = EXCLUDED.criado_em;

-- ============================================================
-- 4. ADMINS (painel prefeitura)
-- ============================================================

INSERT INTO admins (id, municipio_id, nome, role, criado_em) VALUES
  (
    '22222222-0000-0000-0000-000000000004',
    '11111111-0000-0000-0000-000000000001',
    'Admin Santa Helena',
    'OPERADOR',
    now() - INTERVAL '60 days'
  ),
  (
    '22222222-0000-0000-0000-000000000002',
    '11111111-0000-0000-0000-000000000001',
    'Ana Secretaria Obras',
    'GESTOR',
    now() - INTERVAL '60 days'
  ),
  (
    '22222222-0000-0000-0000-000000000003',
    '11111111-0000-0000-0000-000000000001',
    'Roberto Secretário',
    'GESTOR',
    now() - INTERVAL '90 days'
  ),
  (
    '22222222-0000-0000-0000-000000000005',
    '11111111-0000-0000-0000-000000000001',
    'Superadmin Dev',
    'SUPERADMIN',
    now() - INTERVAL '90 days'
  );

-- ============================================================
-- 5. CATEGORIAS
-- Baseadas nas categorias típicas de municípios pequenos do PR
-- ============================================================

INSERT INTO categorias (id, municipio_id, nome, icone, nivel_risco, ativa) VALUES
  -- Santa Helena
  (
    '33333333-0000-0000-0000-000000000001',
    '11111111-0000-0000-0000-000000000001',
    'Buraco na Via',
    '🕳️',
    'ALTO',      -- risco alto: pode causar acidente
    true
  ),
  (
    '33333333-0000-0000-0000-000000000002',
    '11111111-0000-0000-0000-000000000001',
    'Iluminação Pública',
    '💡',
    'MEDIO',
    true
  ),
  (
    '33333333-0000-0000-0000-000000000003',
    '11111111-0000-0000-0000-000000000001',
    'Descarte Irregular de Lixo',
    '🗑️',
    'MEDIO',
    true
  ),
  (
    '33333333-0000-0000-0000-000000000004',
    '11111111-0000-0000-0000-000000000001',
    'Árvore / Galho de Risco',
    '🌳',
    'ALTO',      -- risco alto: queda pode ferir pessoas
    true
  ),
  (
    '33333333-0000-0000-0000-000000000005',
    '11111111-0000-0000-0000-000000000001',
    'Esgoto / Água Parada',
    '💧',
    'BAIXO',
    true
  ),
  -- Toledo (município extra — isolamento multi-tenant)
  (
    '33333333-0000-0000-0000-000000000006',
    '11111111-0000-0000-0000-000000000002',
    'Buraco na Via',
    '🕳️',
    'ALTO',
    true
  );

-- ============================================================
-- 6. INCIDENTES
-- Criados antes dos chamados para que os chamados já
-- venham com incidente_id (simulando o clustering já rodado)
-- ============================================================

INSERT INTO incidentes (
  id, municipio_id, categoria_id,
  status, urgencia, score_urgencia,
  secretaria, resolvido_em, criado_em, atualizado_em
) VALUES
  -- Incidente CRÍTICO: 3 buracos na mesma rua (Av. Brasil)
  (
    '44444444-0000-0000-0000-000000000001',
    '11111111-0000-0000-0000-000000000001',
    '33333333-0000-0000-0000-000000000001',  -- Buraco na Via
    'ABERTO',
    'CRITICO',
    76.0,   -- score: ALTO(40) + 3 vizinhos(9) + 27 dias(13.5) ≈ 76 → CRITICO
    'Secretaria de Obras e Infraestrutura',
    NULL,
    now() - INTERVAL '27 days',
    now() - INTERVAL '1 day'
  ),
  -- Incidente ATENÇÃO: 2 lâmpadas queimadas no mesmo bairro
  (
    '44444444-0000-0000-0000-000000000002',
    '11111111-0000-0000-0000-000000000001',
    '33333333-0000-0000-0000-000000000002',  -- Iluminação Pública
    'EM_ANALISE',
    'ATENCAO',
    42.0,   -- score: MEDIO(20) + 2 vizinhos(6) + 16 dias(8) ≈ 34 + correções ≈ 42
    'Secretaria de Obras e Infraestrutura',
    NULL,
    now() - INTERVAL '16 days',
    now() - INTERVAL '2 days'
  ),
  -- Incidente NORMAL: lixo descartado irregularmente
  (
    '44444444-0000-0000-0000-000000000003',
    '11111111-0000-0000-0000-000000000001',
    '33333333-0000-0000-0000-000000000003',  -- Descarte Irregular
    'EM_EXECUCAO',
    'NORMAL',
    22.0,
    'Secretaria de Meio Ambiente',
    NULL,
    now() - INTERVAL '4 days',
    now() - INTERVAL '1 day'
  ),
  -- Incidente RESOLVIDO: esgoto entupido (exemplo de caso encerrado)
  (
    '44444444-0000-0000-0000-000000000004',
    '11111111-0000-0000-0000-000000000001',
    '33333333-0000-0000-0000-000000000005',  -- Esgoto
    'RESOLVIDO',
    'NORMAL',
    12.0,
    'Sanepar / Secretaria de Obras',
    now() - INTERVAL '5 days',
    now() - INTERVAL '20 days',
    now() - INTERVAL '5 days'
  );

-- ============================================================
-- 7. CHAMADOS
-- Coordenadas reais de Santa Helena, PR
-- Longitude primeiro: POINT(lng lat) — padrão PostGIS
-- ============================================================

INSERT INTO chamados (
  id, protocolo,
  municipio_id, usuario_id, categoria_id, incidente_id,
  titulo, descricao, foto_url,
  localizacao, endereco,
  status, urgencia, score_urgencia,
  resolvido_em, criado_em, atualizado_em
) VALUES

  -- ── INCIDENTE 1: Buracos na Av. Brasil ─────────────────────────

  -- Chamado 1 (Alberto): buraco grande, primeiro reporte
  (
    '55555555-0000-0000-0000-000000000001',
    'SHL-2026-0001',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000001',  -- Alberto
    '33333333-0000-0000-0000-000000000001',  -- Buraco na Via
    '44444444-0000-0000-0000-000000000001',  -- Incidente CRITICO
    'Buraco enorme na Av. Brasil',
    'Buraco de aproximadamente 80cm de diâmetro no meio da pista, perto da esquina com a Rua das Flores. Já vi duas motos quase caírem.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-buraco-01.webp',
    ST_SetSRID(ST_MakePoint(-54.3312, -24.8621), 4326)::geography,
    'Av. Brasil, 1240 — Santa Helena, PR',
    'ABERTO', 'CRITICO', 76.0,
    NULL,
    now() - INTERVAL '27 days',
    now() - INTERVAL '1 day'
  ),

  -- Chamado 2 (Ana): segundo buraco, mesma área (<200m)
  (
    '55555555-0000-0000-0000-000000000002',
    'SHL-2026-0002',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000002',  -- Ana
    '33333333-0000-0000-0000-000000000001',
    '44444444-0000-0000-0000-000000000001',
    'Outro buraco perto da Av. Brasil',
    'Buraco menor mas perigoso para ciclistas. Está a uns 100 metros do buraco que já foi reportado.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-buraco-02.webp',
    ST_SetSRID(ST_MakePoint(-54.3318, -24.8628), 4326)::geography,
    'Av. Brasil, 1180 — Santa Helena, PR',
    'ABERTO', 'CRITICO', 76.0,
    NULL,
    now() - INTERVAL '20 days',
    now() - INTERVAL '1 day'
  ),

  -- Chamado 3 (Roberto): terceiro buraco
  (
    '55555555-0000-0000-0000-000000000003',
    'SHL-2026-0003',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000003',  -- Roberto
    '33333333-0000-0000-0000-000000000001',
    '44444444-0000-0000-0000-000000000001',
    'Trecho inteiro com buracos na Av. Brasil',
    'Parece que o asfalto cedeu por causa da chuva. Tem pelo menos 3 buracos em sequência.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-buraco-03.webp',
    ST_SetSRID(ST_MakePoint(-54.3308, -24.8615), 4326)::geography,
    'Av. Brasil, 1300 — Santa Helena, PR',
    'ABERTO', 'CRITICO', 76.0,
    NULL,
    now() - INTERVAL '10 days',
    now() - INTERVAL '1 day'
  ),

  -- ── INCIDENTE 2: Iluminação bairro Jardim América ───────────────

  -- Chamado 4: lâmpada queimada #1
  (
    '55555555-0000-0000-0000-000000000004',
    'SHL-2026-0004',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000001',  -- Alberto
    '33333333-0000-0000-0000-000000000002',  -- Iluminação
    '44444444-0000-0000-0000-000000000002',
    'Lâmpada apagada há semanas no Jardim América',
    'A lâmpada no poste em frente ao número 45 está apagada faz 16 dias. A rua fica muito escura à noite.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-lamp-01.webp',
    ST_SetSRID(ST_MakePoint(-54.3287, -24.8655), 4326)::geography,
    'Rua Curitiba, 45 — Jardim América, Santa Helena, PR',
    'EM_ANALISE', 'ATENCAO', 42.0,
    NULL,
    now() - INTERVAL '16 days',
    now() - INTERVAL '2 days'
  ),

  -- Chamado 5: lâmpada queimada #2 (próxima — mesmo incidente)
  (
    '55555555-0000-0000-0000-000000000005',
    'SHL-2026-0005',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000002',  -- Ana
    '33333333-0000-0000-0000-000000000002',
    '44444444-0000-0000-0000-000000000002',
    'Mais uma lâmpada apagada no mesmo bairro',
    'Dois postes seguidos apagados. Deve ser problema na fiação do trecho.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-lamp-02.webp',
    ST_SetSRID(ST_MakePoint(-54.3291, -24.8660), 4326)::geography,
    'Rua Curitiba, 120 — Jardim América, Santa Helena, PR',
    'EM_ANALISE', 'ATENCAO', 42.0,
    NULL,
    now() - INTERVAL '12 days',
    now() - INTERVAL '2 days'
  ),

  -- ── INCIDENTE 3: Lixo irregular ─────────────────────────────────

  -- Chamado 6: descarte de lixo
  (
    '55555555-0000-0000-0000-000000000006',
    'SHL-2026-0006',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000001',  -- Alberto
    '33333333-0000-0000-0000-000000000003',  -- Lixo
    '44444444-0000-0000-0000-000000000003',
    'Entulho descartado no terreno baldio',
    'Alguém jogou entulho de obra no terreno baldio da esquina. Tem telhas, madeira e sacos de cimento.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-lixo-01.webp',
    ST_SetSRID(ST_MakePoint(-54.3341, -24.8598), 4326)::geography,
    'Rua das Flores, esquina com Rua Rio Paraná — Santa Helena, PR',
    'EM_EXECUCAO', 'NORMAL', 22.0,
    NULL,
    now() - INTERVAL '4 days',
    now() - INTERVAL '1 day'
  ),

  -- ── INCIDENTE 4: Esgoto (RESOLVIDO) ─────────────────────────────

  -- Chamado 7: esgoto resolvido (aparece no mapa público)
  (
    '55555555-0000-0000-0000-000000000007',
    'SHL-2026-0007',
    '11111111-0000-0000-0000-000000000001',
    '22222222-0000-0000-0000-000000000002',  -- Ana
    '33333333-0000-0000-0000-000000000005',  -- Esgoto
    '44444444-0000-0000-0000-000000000004',
    'Bueiro entupido causando alagamento',
    'Bueiro na Rua Paraná estava entupido e causando alagamento na calçada. Resolvido pela Sanepar.',
    'https://res.cloudinary.com/demo/image/upload/v1/urbana/chamados/seed-esgoto-01.webp',
    ST_SetSRID(ST_MakePoint(-54.3265, -24.8642), 4326)::geography,
    'Rua Paraná, 330 — Santa Helena, PR',
    'RESOLVIDO', 'NORMAL', 12.0,
    now() - INTERVAL '5 days',
    now() - INTERVAL '20 days',
    now() - INTERVAL '5 days'
  );

-- ============================================================
-- 8. HISTÓRICO (audit trail de exemplo)
-- ============================================================

-- Histórico do incidente 2 (foi de ABERTO para EM_ANALISE)
INSERT INTO historico_incidentes (
  id, incidente_id,
  status_antes, status_depois,
  nota, admin_id, criado_em
) VALUES (
  '66666666-0000-0000-0000-000000000001',
  '44444444-0000-0000-0000-000000000002',
  'ABERTO', 'EM_ANALISE',
  'Encaminhado para análise da equipe de iluminação pública. Verificar circuito do trecho.',
  '22222222-0000-0000-0000-000000000004',
  now() - INTERVAL '2 days'
);

-- Histórico do incidente 3 (foi para EM_EXECUCAO)
INSERT INTO historico_incidentes (
  id, incidente_id,
  status_antes, status_depois,
  nota, admin_id, criado_em
) VALUES (
  '66666666-0000-0000-0000-000000000002',
  '44444444-0000-0000-0000-000000000003',
  'ABERTO', 'EM_EXECUCAO',
  'Equipe de limpeza agendada para amanhã às 8h.',
  '22222222-0000-0000-0000-000000000004',
  now() - INTERVAL '1 day'
);

-- Histórico do incidente 4 (RESOLVIDO)
INSERT INTO historico_incidentes (
  id, incidente_id,
  status_antes, status_depois,
  nota, admin_id, criado_em
) VALUES (
  '66666666-0000-0000-0000-000000000003',
  '44444444-0000-0000-0000-000000000004',
  'EM_EXECUCAO', 'RESOLVIDO',
  'Bueiro desentupido pela Sanepar em 18/04/2026. Calçada normalizada.',
  '22222222-0000-0000-0000-000000000004',
  now() - INTERVAL '5 days'
);

-- Histórico do chamado 7 (atualizado junto com o incidente)
INSERT INTO historico_chamados (
  id, chamado_id,
  status_antes, status_depois,
  nota, admin_id, criado_em
) VALUES (
  '77777777-0000-0000-0000-000000000001',
  '55555555-0000-0000-0000-000000000007',
  'EM_EXECUCAO', 'RESOLVIDO',
  'Resolvido junto com o incidente. Sanepar desentupiu o bueiro.',
  '22222222-0000-0000-0000-000000000004',
  now() - INTERVAL '5 days'
);

-- ============================================================
-- 9. VERIFICAÇÃO DO SEED
-- ============================================================

DO $$
DECLARE
  v_municipios   INT;
  v_usuarios     INT;
  v_admins       INT;
  v_categorias   INT;
  v_incidentes   INT;
  v_chamados     INT;
BEGIN
  SELECT COUNT(*) INTO v_municipios  FROM municipios;
  SELECT COUNT(*) INTO v_usuarios    FROM usuarios;
  SELECT COUNT(*) INTO v_admins      FROM admins;
  SELECT COUNT(*) INTO v_categorias  FROM categorias;
  SELECT COUNT(*) INTO v_incidentes  FROM incidentes;
  SELECT COUNT(*) INTO v_chamados    FROM chamados;

  RAISE NOTICE '── Seed concluído ──────────────────────────';
  RAISE NOTICE 'Municípios:  %', v_municipios;
  RAISE NOTICE 'Usuários:    %', v_usuarios;
  RAISE NOTICE 'Admins:      %', v_admins;
  RAISE NOTICE 'Categorias:  %', v_categorias;
  RAISE NOTICE 'Incidentes:  %', v_incidentes;
  RAISE NOTICE 'Chamados:    %', v_chamados;
  RAISE NOTICE '────────────────────────────────────────────';
  RAISE NOTICE 'Usuários de teste:';
  RAISE NOTICE '  alberto@dev.urbana.app  (cidadão — OBSERVADOR)';
  RAISE NOTICE '  ana@dev.urbana.app      (cidadão — FISCAL + admin GESTOR)';
  RAISE NOTICE '  roberto@dev.urbana.app  (cidadão — admin GESTOR)';
  RAISE NOTICE '  admin@santahelena.pr.gov.br  (admin OPERADOR)';
  RAISE NOTICE '  superadmin@dev.urbana.app    (admin SUPERADMIN)';
  RAISE NOTICE '────────────────────────────────────────────';
  RAISE NOTICE 'IMPORTANTE: Login do painel admin agora usa email + senha.';
  RAISE NOTICE 'A senha de desenvolvimento e gerada no final deste seed e exibida neste log.';
END $$;

-- ============================================================
-- 10. SENHA DE DESENVOLVIMENTO (admin de seed)
-- ============================================================

-- Senha de DESENVOLVIMENTO para os admins de seed (NAO usar em producao).
-- A senha NAO fica no repositorio: e gerada aleatoriamente a cada execucao do seed
-- e exibida uma unica vez no log (RAISE NOTICE). Para fixar uma senha propria,
-- redefina-a depois pelo Supabase Dashboard -> Authentication -> Users.
-- Requer extensao pgcrypto (disponivel no Supabase).
DO $$
DECLARE
  senha_dev text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 20);
BEGIN
  UPDATE auth.users
  SET encrypted_password = crypt(senha_dev, gen_salt('bf'))
  WHERE email IN ('admin@santahelena.pr.gov.br', 'superadmin@dev.urbana.app');

  RAISE NOTICE 'Senha de desenvolvimento gerada para os admins de seed: %', senha_dev;
END $$;
