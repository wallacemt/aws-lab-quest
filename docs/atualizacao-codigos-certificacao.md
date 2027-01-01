# Atualização dos códigos de certificação em produção

A AWS trocou a versão de quatro provas. Os códigos vigentes foram conferidos no [índice oficial de guias](https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html) em 26/12/2026.

| Antigo  | Vigente | Nome oficial                                     |
| ------- | ------- | ------------------------------------------------ |
| SAP-C02 | SAP-C03 | AWS Certified Solutions Architect - Professional |
| DVA-C02 | DVA-C03 | AWS Certified Developer - Associate              |
| SOA-C02 | SOA-C03 | AWS Certified CloudOps Engineer - Associate      |
| SCS-C02 | SCS-C03 | AWS Certified Security - Specialty               |

O código do app já usa os novos. O banco de produção precisa dos passos abaixo, feitos à mão. O SQL ainda não foi executado em nenhum banco.

## Ordem

1. **Publique o app antes de mexer no banco.** A versão anterior recria as linhas que faltam: se `SAP-C02` for renomeada antes do deploy, ela volta vazia e ativa.
2. Faça um backup do banco.
3. Rode o diagnóstico e confira o resultado.
4. Rode a transação, primeiro em uma cópia do banco.
5. Limpe o cache e revise os guias.

Enquanto a transação não roda, o app publicado continua oferecendo SAP-C02 e não oferece DVA. Ele não cria uma segunda linha ao lado da antiga.

## Diagnóstico (somente leitura)

```sql
SELECT cp.code, cp.name, cp.active, cp."displayOrder",
  (SELECT count(*) FROM "UserProfile" x WHERE x."certificationPresetId" = cp.id) AS perfis,
  (SELECT count(*) FROM "CertificationJourney" x WHERE x."certificationPresetId" = cp.id) AS jornadas,
  (SELECT count(*) FROM "StudyQuestion" x WHERE x."certificationPresetId" = cp.id) AS questoes,
  (SELECT count(*) FROM "SimuladoPack" x WHERE x."certificationPresetId" = cp.id) AS simulados,
  (SELECT count(*) FROM "ExamBlueprintDomain" x WHERE x."certificationPresetId" = cp.id) AS dominios
FROM "CertificationPreset" cp
WHERE cp.code ~ '^(SAP|DVA|SOA|SCS)-'
ORDER BY cp.code;
```

O esperado, pela API pública, é:

- SAP e DVA só com a linha `C02` (DVA inativa).
- SOA e SCS com a linha `C03` ativa e, provavelmente, a `C02` inativa.

Se SAP-C03 ou DVA-C03 já existirem, pare: o caso delas passa a ser o de SOA e SCS.

## Mudanças

- **SAP e DVA:** renomear a linha existente. O `id` não muda, então perfis, jornadas, questões e simulados continuam ligados.
- **SOA e SCS:** passar perfis e jornadas da linha `C02` para a `C03`. Quem tiver uma jornada em cada versão fica com uma só, com todo o histórico. A linha `C02` fica inativa.

O XP e o `certificationCode` gravado em cada sessão não mudam: registram a prova estudada na época.

```sql
BEGIN;

-- 1. SAP e DVA: renomeia no lugar.
UPDATE "CertificationPreset" SET code = 'SAP-C03',
  name = 'AWS Certified Solutions Architect - Professional (SAP-C03)', "updatedAt" = now()
WHERE code = 'SAP-C02';

-- A DVA está inativa hoje e volta a aparecer com o código novo (decidido em 26/12/2026).
UPDATE "CertificationPreset" SET code = 'DVA-C03',
  name = 'AWS Certified Developer - Associate (DVA-C03)', active = true, "updatedAt" = now()
WHERE code = 'DVA-C02';

-- 2. SOA e SCS: liga cada linha antiga à nova.
CREATE TEMP TABLE preset_map ON COMMIT DROP AS
SELECT o.id AS old_id, n.id AS new_id
FROM "CertificationPreset" o
JOIN "CertificationPreset" n
  ON (o.code, n.code) IN (('SOA-C02', 'SOA-C03'), ('SCS-C02', 'SCS-C03'));

-- Uma jornada por usuário e certificação: fica a ativa ou, sem ativa, a mais recente.
CREATE TEMP TABLE journey_map ON COMMIT DROP AS
SELECT j.id, m.new_id,
  first_value(j.id) OVER (
    PARTITION BY j."userId", m.new_id
    ORDER BY (j.status = 'ACTIVE') DESC, j."startedAt" DESC, j.id
  ) AS keep_id
FROM "CertificationJourney" j
JOIN preset_map m ON j."certificationPresetId" IN (m.old_id, m.new_id);

UPDATE "StudySessionHistory" h SET "journeyId" = jm.keep_id
FROM journey_map jm WHERE h."journeyId" = jm.id AND jm.id <> jm.keep_id;

UPDATE "QuestHistory" h SET "journeyId" = jm.keep_id
FROM journey_map jm WHERE h."journeyId" = jm.id AND jm.id <> jm.keep_id;

-- Só apaga jornadas que já ficaram sem histórico.
DELETE FROM "CertificationJourney" j USING journey_map jm
WHERE j.id = jm.id AND jm.id <> jm.keep_id
  AND NOT EXISTS (SELECT 1 FROM "StudySessionHistory" h WHERE h."journeyId" = j.id)
  AND NOT EXISTS (SELECT 1 FROM "QuestHistory" h WHERE h."journeyId" = j.id);

UPDATE "CertificationJourney" j SET "certificationPresetId" = jm.new_id, "updatedAt" = now()
FROM journey_map jm WHERE j.id = jm.id;

UPDATE "UserProfile" p SET "certificationPresetId" = m.new_id
FROM preset_map m WHERE p."certificationPresetId" = m.old_id;

UPDATE "CertificationPreset" SET active = false, "updatedAt" = now()
WHERE id IN (SELECT old_id FROM preset_map);

-- 3. Textos copiados do nome da certificação.
UPDATE "UserProfile" p SET certification = cp.name
FROM "CertificationPreset" cp
WHERE p."certificationPresetId" = cp.id
  AND cp.code IN ('SAP-C03', 'DVA-C03', 'SOA-C03', 'SCS-C03');

UPDATE "CertificationJourney" j SET "certificationLabel" = cp.name, "updatedAt" = now()
FROM "CertificationPreset" cp
WHERE j."certificationPresetId" = cp.id
  AND cp.code IN ('SAP-C03', 'DVA-C03', 'SOA-C03', 'SCS-C03');

-- 4. Conferência: as duas consultas devem voltar vazias.
SELECT cp.code, count(*) FROM "UserProfile" p
JOIN "CertificationPreset" cp ON cp.id = p."certificationPresetId"
WHERE cp.code IN ('SAP-C02', 'DVA-C02', 'SOA-C02', 'SCS-C02') GROUP BY cp.code;

SELECT j."userId", cp.code, count(*) FROM "CertificationJourney" j
JOIN "CertificationPreset" cp ON cp.id = j."certificationPresetId"
WHERE cp.code IN ('SOA-C03', 'SCS-C03')
GROUP BY j."userId", cp.code HAVING count(*) > 1;

-- Troque por COMMIT depois de conferir.
ROLLBACK;
```

## Depois da transação

- Limpe do Redis `global:certifications` e as chaves de perfil dos usuários, ou espere o cache expirar. Salvar qualquer certificação em `/admin/certificacoes` limpa a lista, mas não os perfis.
- Envie os guias novos de SAP-C03 e DVA-C03 em `/admin/certificacoes` e atualize os domínios e pesos. Confira também os de SOA-C03 e SCS-C03. Até lá, a geração de questões usa o conteúdo da prova antiga.
- Confira se `/api/certifications` lista SAP-C03, DVA-C03, SOA-C03 e SCS-C03, sem nenhum `C02` dessas quatro.

## Decisões em aberto

- **Questões e simulados de SOA-C02 e SCS-C02:** a transação os deixa na linha antiga, fora do estudo de quem passar para a `C03`. Se o diagnóstico mostrar poucas questões na `C03`, revise e mova as que ainda valem.
- **Questões de SAP e DVA:** seguem com a linha renomeada e precisam de revisão contra o guia novo.
- **Badges conquistados:** os de SAP-C02 e DVA-C02 passam a mostrar o código novo, porque o nome vem da certificação. Os de SOA-C02 e SCS-C02 não mudam.
