# Activación de Google Places y medición de onboarding < 30 min (#41, #42)

---

## 1. Activar Google Places en producción (`#41`)
El importador de tiendas ya está implementado en `/app/[org]/tiendas/nueva` y la Edge Function `places` está desplegada. Solo falta cargar la API key corporativa:

1. En **Google Cloud Console** (cuenta de la empresa), crea el proyecto `teo-prod` y vincula facturación.
2. Habilita **Places API (New)**.
3. En **APIs & Services → Credentials**, crea una API key restringida:
   * **Restricción de API:** únicamente `Places API (New)`.
   * **Cuota diaria:** limitar a `500–1.000` solicitudes/día inicialmente para evitar sorpresas.
4. En **Billing → Budgets & alerts**, crea alertas al `50 %`, `80 %` y `100 %` de un presupuesto mensual inicial de **$20 USD**.
5. En `https://soyteo.app/admin/configuracion/google`, pega la API key (`AIza...`), guarda y haz clic en **Probar conexión** (debe salir en verde).
6. Prueba en `/app/<comercio>/tiendas/nueva` buscando un local real de Ecuador y verificando que prellena dirección y horario.

---

## 2. Medición de onboarding en < 30 minutos (`#42`)
La plantilla CSV descargable ya está integrada en `/app/[org]/catalogo/importar` (`plantilla-catalogo-teo.csv`). Para cerrar `#42`, registra los tiempos de **3 comercios piloto** completando el alta sin intervención manual:

| Paso | Meta | Comercio 1 | Comercio 2 | Comercio 3 | Fricción detectada |
|---|---:|---:|---:|---:|---|
| 1. Registro + crear comercio | ≤ 3 min | | | | |
| 2. Perfil, tienda y horarios (Places) | ≤ 6 min | | | | |
| 3. Catálogo (manual o CSV/Excel) | ≤ 10 min | | | | |
| 4. Formas de pago + tono de Teo | ≤ 5 min | | | | |
| 5. Prueba en Simulador | ≤ 5 min | | | | |
| **Total (meta < 30 min)** | **< 30 min** | | | | |
