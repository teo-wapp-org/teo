# Guía de Constitución de la LLC en New Mexico y Consistencia Legal (`#2`, `#8`)

> Ruta exacta paso a paso para constituir la LLC en New Mexico (`D-30`), obtener el EIN sin SSN y mantener **identidad 100 % consistente** en documentos, `soyteo.app` y Meta Business Manager (requisito crítico para aprobar la verificación de Meta).

---

## 1. Regla de oro para Meta: consistencia exacta de datos

Meta rechaza verificaciones de negocio cuando el nombre, la dirección o el teléfono difieren aunque sea en una coma. **Define esta ficha maestra una sola vez y úsala idéntica en todas partes** (Articles of Organization, carta EIN, `soyteo.app` pie de página, `/terminos`, `/privacidad` y Meta Business Manager):

| Campo | Valor oficial (completar al constituir) | Dónde debe aparecer idéntico |
|---|---|---|
| **Nombre legal exacto** | Ej. `Teo App LLC` | Articles of Organization, EIN, Business Manager, `/terminos`, `/privacidad`, pie de `soyteo.app` |
| **Dirección legal (Registered Agent)** | `[Calle, Suite, Ciudad, NM, ZIP, USA]` | Articles, EIN, Business Manager, `/terminos`, `/privacidad` |
| **Teléfono empresarial** | `[+1 ... o número comercial dedicado]` | Business Manager, `/terminos`, `soyteo.app` |
| **Sitio web oficial** | `https://soyteo.app` | Business Manager, App de Meta |
| **Correo corporativo** | `legal@soyteo.app` / `hola@soyteo.app` | Business Manager, verificación de dominio |

---

## 2. Paso a paso: constituir la LLC en New Mexico y obtener el EIN (`#2`)

1. **Verificar disponibilidad del nombre (5 min · gratis):**
   - Entrar al portal oficial del *New Mexico Secretary of State* (`portal.sos.state.nm.us/BFS/online/corporationbusinesssearch`) y comprobar que el nombre elegido (ej. `Teo App LLC`) esté disponible.
2. **Contratar un Registered Agent en New Mexico (~\$50–\$125/año):**
   - Elegir un agente registrado reconocido (ej. Northwest Registered Agent, Registered Agents Inc., o similar) que provea dirección física en New Mexico y reenvío digital de correspondencia.
3. **Presentar *Articles of Organization* en línea (\$50 tasa estatal única):**
   - En el portal del *New Mexico Secretary of State* (`Business Filing System`) o a través del agente registrado.
   - New Mexico no exige publicar nombres de miembros en registro público ni cobra *Annual Report* estatal.
   - Guardar el PDF aprobado de **Articles of Organization** en `Carpeta_Legal_Teo/01_Constitucion/`.
4. **Firmar el *Operating Agreement* (Single-Member LLC):**
   - Usar el borrador de la Sección 3 abajo (o el provisto por tu agente/abogado), completarlo con el nombre legal, fecha y nombre del único miembro, firmarlo y archivarlo (no se presenta al estado, pero lo piden bancos y pasarelas).
5. **Solicitar el EIN ante el IRS sin SSN (Formulario SS-4 · gratis):**
   - Descargar **Form SS-4** en `irs.gov`.
   - Campos clave para dueño extranjero sin SSN:
     - Línea 7a: Nombre del *Responsible Party* (el dueño).
     - Línea 7b: escribir **`Foreign`** (o **`N/A`** si no tienes SSN/ITIN).
     - Línea 9a: marcar `Other` y escribir **`Foreign-owned U.S. Disregarded Entity`**.
     - Firmar a mano (firma húmeda o trazada, el IRS no acepta solo texto mecanografiado).
   - Enviar por **fax internacional** al IRS (número oficial para solicitantes internacionales en instrucciones vigentes del SS-4) adjuntando los *Articles of Organization*, o llamar a la línea internacional del IRS (`+1-267-941-1099`) para obtener el EIN en llamada y pedir la carta **CP 575 / 147C**.
   - Guardar la carta **CP 575** (o **147C**) en `Carpeta_Legal_Teo/01_Constitucion/`.
6. **Agendar obligaciones anuales inmediatas (`#88`):**
   - **Form 5472 + Pro Forma Form 1120:** vence el **15 de abril** de cada año (multa de \$25.000 si se omite; ver `docs/finanzas/contabilidad-llc-impuestos.md`).
   - **Renovación del Registered Agent:** en el aniversario de constitución.

---

## 3. Borrador de Operating Agreement (New Mexico Single-Member LLC)

> *Borrador base de referencia en inglés (idioma requerido por bancos y contrapartes en EE. UU.). Validar con abogado antes de uso definitivo.*

```text
OPERATING AGREEMENT OF [TEO APP LLC]
A New Mexico Limited Liability Company

This Operating Agreement (this "Agreement") of [TEO APP LLC], a New Mexico single-member
limited liability company (the "Company"), is entered into as of [DATE], by [FULL LEGAL
NAME OF SOLE MEMBER] (the "Member"), as the sole member of the Company.

1. FORMATION AND NAME
The Company was formed as a Limited Liability Company under the New Mexico Limited
Liability Company Act by filing Articles of Organization with the New Mexico Secretary
of State on [FILING DATE]. The name of the Company is [TEO APP LLC].

2. PRINCIPAL OFFICE AND REGISTERED AGENT
The registered office and registered agent of the Company in New Mexico shall be as
stated in the Articles of Organization, or as changed from time to time by the Member.

3. PURPOSE
The purpose of the Company is to develop, operate, and commercialize software-as-a-service
(SaaS) platforms, artificial intelligence tools, and any other lawful business activity.

4. SOLE MEMBER AND OWNERSHIP
Name of Sole Member: [FULL LEGAL NAME]
Membership Interest: 100%
Initial Capital Contribution: $[AMOUNT] USD

5. MANAGEMENT
The Company shall be Member-Managed. The Member has full and exclusive authority to
manage and control the business, open bank and payment accounts, sign contracts, hire
contractors, and execute documents on behalf of the Company.

6. TAX CLASSIFICATION
For U.S. federal income tax purposes, the Company shall be classified as a disregarded
entity (foreign-owned single-member LLC) unless the Member elects otherwise. The Company
shall maintain separate books and records and timely file all required IRS returns,
including Form 5472 and Pro Forma Form 1120.

7. LIMITED LIABILITY
The Member shall not be personally liable for the debts, obligations, or liabilities of
the Company solely by reason of being a member or manager.

8. DISTRIBUTIONS
Distributions (Owner's Draws) shall be made at such times and in such amounts as
determined by the Member, properly recorded in the Company's accounting records.

IN WITNESS WHEREOF, the sole Member has executed this Operating Agreement as of the date
written above.

Signature: _______________________________
Name: [FULL LEGAL NAME]
Title: Sole Member & Manager
Date: [DATE]
```

---

## 4. Checklist: pasar todas las cuentas a nombre de la LLC (`#8`)

Al tener la LLC y correos `@soyteo.app`, migrar titularidad y activar **al menos 2 administradores con 2FA** (sin contraseñas en este archivo):

| Proveedor | Titularidad = LLC | Correo corporativo | 2 admins + 2FA | Estado |
|---|---|---|---|---|
| **GitHub** (`teo-wapp-org`) | Billing / Organization owner | `admin@soyteo.app` | ☐ | ☐ |
| **Vercel** (`teo` + dominio `soyteo.app`) | Team Pro facturado a la LLC | `admin@soyteo.app` | ☐ | ☐ |
| **Supabase** (`teo-dev` / `teo-prod`) | Org Pro facturada a la LLC | `admin@soyteo.app` | ☐ | ☐ |
| **Meta Business Manager** | Verificado con Articles + EIN | `admin@soyteo.app` | ☐ | ☐ |
| **OpenAI / Google AI Studio (Gemini) / Anthropic** | Org facturada a la LLC | `admin@soyteo.app` | ☐ | ☐ |
| **Google Cloud** (Places API) | Billing account de la LLC | `admin@soyteo.app` | ☐ | ☐ |
| **Resend** | Cuenta del dominio `soyteo.app` | `admin@soyteo.app` | ☐ | ☐ |
| **Sentry** | Organización Teo | `admin@soyteo.app` | ☐ | ☐ |
| **Banco / Binance Business / Pasarela** | Cuenta a nombre de la LLC | `finanzas@soyteo.app` | ☐ | ☐ |
