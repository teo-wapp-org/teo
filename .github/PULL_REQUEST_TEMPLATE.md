## Resumen
<!-- Qué cambia este PR y por qué. -->

Closes #

## Tipo de cambio
- [ ] Nueva funcionalidad (`feat`)
- [ ] Corrección de bug (`fix`)
- [ ] Migración SQL / RLS
- [ ] Edge Function
- [ ] Documentación / proceso (`chore`)

## Checklist de calidad (DoD)
- [ ] `cd web && npm run lint && npm run typecheck && npm test && npm run build` en verde
- [ ] Si tocó BD: migración nueva, `./scripts/test-db` (RLS) en verde y `database.types.ts` actualizado
- [ ] Si tocó Edge Functions: `./scripts/test-functions` en verde
- [ ] Sin secretos ni políticas `USING (true)`; Server Actions validan sesión, membresía y `org_id`
- [ ] `FICHA_TECNICA.md` actualizado (§18 / §20) si corresponde

## Capturas o evidencia (si hay cambios de UI)
<!-- Pegar capturas en escritorio y móvil si aplica. -->
