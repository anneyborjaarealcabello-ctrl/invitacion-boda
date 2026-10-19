# DATABASE_SCHEMA.md — Esquema de datos propuesto

> Esquema **propuesto** para nuestra implementación (PostgreSQL + Prisma). No es el esquema del producto original (no verificable). El documento de invitación se guarda como `jsonb` validado con Zod (ver BUSINESS_LOGIC BL-1).

## 1. Diagrama entidad-relación (resumen)

```
Couple 1─N Invitation 1─N InvitationVersion
                │
                ├─1─N Rsvp 1─N RsvpCompanion
                │        └─N─1 GuestLink
                ├─1─N CustomQuestion
                ├─1─N GiftNotice
                ├─1─N PlaylistSuggestion
                ├─1─N MemoryUpload
                ├─1─N Asset
                ├─1─N Table 1─N TableSeat N─1 Rsvp/RsvpCompanion
                ├─1─N Order 1─N Payment
                ├─0..1 Domain
                └─1─N PageView (agregado diario)
Template 1─N Invitation           Partner 1─N Invitation (atribución)
PromoCode 1─N Order               PriceList (mercado × producto)
EmailLog, AuditLog, ConsentRecord
```

## 2. Prisma schema

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Market { EUROPE ARGENTINA BRAZIL LATAM }
enum Currency { EUR USD ARS BRL }
enum Lang { es it pt en }
enum InvitationStatus { LOCAL DRAFT PUBLISHED EXPIRED SUSPENDED DELETED }
enum RsvpChannel { EMAIL WHATSAPP BOTH }
enum RsvpOrigin { FORM WHATSAPP PANEL }
enum AssetKind { IMAGE AUDIO VIDEO LOGO QR }
enum ProductCode { INVITATION DOMAIN TABLES TABLES_XL TABLES_UPGRADE CUSTOM_DEPOSIT CUSTOM_BALANCE SECOND_EVENT }
enum OrderStatus { PENDING PAID FAILED REFUNDED CANCELED }
enum PaymentProvider { STRIPE PAYPAL MERCADOPAGO }
enum MemoryStatus { VISIBLE HIDDEN DELETED }

model Couple {
  id              String   @id @default(cuid())
  email           String   @unique            // normalizado lower-case
  whatsapp        String?                     // E.164
  lang            Lang     @default(es)
  marketingOptIn  Boolean  @default(false)
  passwordHash    String?                     // opcional; por defecto magic link
  createdAt       DateTime @default(now())
  invitations     Invitation[]
  consents        ConsentRecord[]
}

model Template {
  id          String   @id                    // "bordado", "amalfi", …
  name        String
  description String
  categories  String[]                        // ["romanticas","playa",…]
  colors      String[]                        // filtros de color
  sortOrder   Int
  hidden      Boolean  @default(false)
  isPrivate   Boolean  @default(false)        // diseños a medida
  ownerInvitationId String?                   // si es privada
  manifest    Json                            // tokens de color, fuentes, entrada por defecto, adornos
  defaults    Json                            // InvitationDoc por defecto por idioma: {es:{…}, it:{…}}
  createdAt   DateTime @default(now())
  invitations Invitation[]
}

model Invitation {
  id                 String   @id @default(cuid())
  slug               String   @unique         // "lucia-y-tomas"
  editKeyHash        String                   // SHA-256 del edit_key
  coupleId           String?
  couple             Couple?  @relation(fields: [coupleId], references: [id])
  templateId         String
  template           Template @relation(fields: [templateId], references: [id])
  lang               Lang     @default(es)
  market             Market
  status             InvitationStatus @default(DRAFT)
  doc                Json                     // InvitationDoc validado
  docVersion         Int      @default(1)
  eventDate          DateTime?                // derivado de doc.fecha_iso (índice para jobs)
  publishedAt        DateTime?
  expiresAt          DateTime?                // eventDate + 12 meses
  memoriesEnabled    Boolean  @default(false)
  memoriesPurgeAt    DateTime?                // eventDate + 30 días
  rsvpChannel        RsvpChannel @default(EMAIL)
  rsvpNotifyEmail    String?
  rsvpNotifyWhatsapp String?
  guestEmailText     String?
  unlimitedEdits     Boolean  @default(true)
  editsRemaining     Int?
  partnerId          String?
  partner            Partner? @relation(fields: [partnerId], references: [id])
  attribution        Json?                    // {gclid, fbclid, utm, ref, ts}
  lastActivityAt     DateTime @default(now())
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  versions      InvitationVersion[]
  rsvps         Rsvp[]
  questions     CustomQuestion[]
  guestLinks    GuestLink[]
  giftNotices   GiftNotice[]
  playlist      PlaylistSuggestion[]
  memories      MemoryUpload[]
  assets        Asset[]
  tables        Table[]
  orders        Order[]
  domain        Domain?
  pageViews     PageView[]

  @@index([status, eventDate])
  @@index([status, lastActivityAt])
}

model InvitationVersion {            // historial para soporte/rollback (no es el undo del cliente)
  id           String   @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  version      Int
  templateId   String
  doc          Json
  createdAt    DateTime @default(now())
  @@unique([invitationId, version])
}

model CustomQuestion {
  id           String  @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  kind         String  // "question" | "notice"
  label        String
  sortOrder    Int
  // regla: máx. 6 con kind="question" por invitación (validación de aplicación)
}

model GuestLink {
  id           String  @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  token        String  @unique                // opaco, 10–16 chars
  label        String                         // "Marcelo y familia"
  seats        Int     @default(1)
  openedAt     DateTime?
  createdAt    DateTime @default(now())
  rsvps        Rsvp[]
}

model Rsvp {
  id            String   @id @default(cuid())
  invitationId  String
  invitation    Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  guestLinkId   String?
  guestLink     GuestLink? @relation(fields: [guestLinkId], references: [id])
  name          String
  nameNormalized String
  email         String?
  attending     Boolean
  dietary       String?                       // dato de salud → cifrado a nivel de columna
  song          String?
  answers       Json?                         // {questionId: value}
  origin        RsvpOrigin @default(FORM)
  ipHash        String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  companions    RsvpCompanion[]
  @@unique([invitationId, email])             // dedupe por email (si hay)
  @@index([invitationId, nameNormalized])     // dedupe por nombre cuando no hay email
}

model RsvpCompanion {
  id       String  @id @default(cuid())
  rsvpId   String
  rsvp     Rsvp    @relation(fields: [rsvpId], references: [id], onDelete: Cascade)
  name     String?
  isChild  Boolean @default(false)
  dietary  String?
}

model GiftNotice {
  id           String   @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  itemId       String                         // id del ítem en doc.regalo.mesa
  itemTitle    String                         // snapshot
  name         String
  message      String?
  createdAt    DateTime @default(now())
  @@index([invitationId, itemId])
}

model PlaylistSuggestion {
  id           String   @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  name         String
  song         String
  createdAt    DateTime @default(now())
}

model Asset {                         // archivos de la pareja
  id           String   @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  kind         AssetKind
  storageKey   String
  url          String
  mime         String
  bytes        Int
  width        Int?
  height       Int?
  durationSec  Float?
  createdAt    DateTime @default(now())
}

model MemoryUpload {                  // galería de invitados
  id           String   @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  uploaderName String?
  storageKey   String
  mime         String
  bytes        Int
  status       MemoryStatus @default(VISIBLE)
  createdAt    DateTime @default(now())
  @@index([invitationId, status])
}

model Table {
  id           String  @id @default(cuid())
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  name         String
  capacity     Int
  sortOrder    Int
  seats        TableSeat[]
}

model TableSeat {
  id          String  @id @default(cuid())
  tableId     String
  table       Table   @relation(fields: [tableId], references: [id], onDelete: Cascade)
  rsvpId      String?
  companionId String?
  displayName String
}

model PriceList {
  id         String      @id @default(cuid())
  market     Market
  product    ProductCode
  currency   Currency    // moneda mostrada
  chargeCurrency Currency // moneda cobrada
  amount     Decimal     @db.Decimal(12,2)
  strikeAmount Decimal?  @db.Decimal(12,2)
  validFrom  DateTime    @default(now())
  validTo    DateTime?
  @@index([market, product, validFrom])
}

model PromoCode {
  id          String   @id @default(cuid())
  code        String   @unique
  percentOff  Int?
  amountOff   Decimal? @db.Decimal(12,2)
  currency    Currency?
  validFrom   DateTime
  validTo     DateTime
  maxUses     Int?
  usedCount   Int      @default(0)
  orders      Order[]
}

model Order {
  id            String      @id @default(cuid())
  invitationId  String
  invitation    Invitation  @relation(fields: [invitationId], references: [id])
  product       ProductCode
  status        OrderStatus @default(PENDING)
  market        Market
  currency      Currency
  subtotal      Decimal     @db.Decimal(12,2)
  discount      Decimal     @db.Decimal(12,2) @default(0)
  tax           Decimal     @db.Decimal(12,2) @default(0)
  total         Decimal     @db.Decimal(12,2)
  promoCodeId   String?
  promoCode     PromoCode?  @relation(fields: [promoCodeId], references: [id])
  invoiceData   Json?       // {name, address, taxId, codiceFiscale, sdi}
  consentImmediateExecution Boolean
  partnerId     String?
  createdAt     DateTime    @default(now())
  paidAt        DateTime?
  payments      Payment[]
  @@index([invitationId, product, status])  // regla de app: como máx. 1 Order PAID por (invitación, producto) salvo upgrades
}

model Payment {
  id            String          @id @default(cuid())
  orderId       String
  order         Order           @relation(fields: [orderId], references: [id])
  provider      PaymentProvider
  providerRef   String          @unique       // session/order id
  amount        Decimal         @db.Decimal(12,2)
  currency      Currency
  status        String
  rawEvent      Json?
  createdAt     DateTime        @default(now())
}

model ProcessedWebhook {
  id         String   @id                     // event id del proveedor
  provider   PaymentProvider
  receivedAt DateTime @default(now())
}

model Domain {
  id           String   @id @default(cuid())
  invitationId String   @unique
  invitation   Invitation @relation(fields: [invitationId], references: [id])
  name         String   @unique
  status       String   // requested | active | expired
  registeredAt DateTime?
  expiresAt    DateTime?
}

model Partner {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  whatsapp    String?
  refCode     String   @unique                // [a-z0-9-]{3,40}
  payoutMethod String?                         // bank | paypal | mercadopago
  payoutData  Json?
  commissionAmount Decimal @db.Decimal(10,2) @default(12)
  createdAt   DateTime @default(now())
  invitations Invitation[]
}

model PageView {
  invitationId String
  invitation   Invitation @relation(fields: [invitationId], references: [id], onDelete: Cascade)
  day          DateTime   @db.Date
  views        Int        @default(0)
  uniques      Int        @default(0)
  @@id([invitationId, day])
}

model ConsentRecord {
  id        String   @id @default(cuid())
  coupleId  String
  couple    Couple   @relation(fields: [coupleId], references: [id])
  kind      String   // privacy | immediate_execution | marketing | cookies
  granted   Boolean
  textVersion String
  ipHash    String?
  createdAt DateTime @default(now())
}

model EmailLog {
  id        String   @id @default(cuid())
  to        String
  template  String
  invitationId String?
  status    String
  createdAt DateTime @default(now())
}

model AuditLog {
  id        String   @id @default(cuid())
  actor     String   // couple:<id> | admin:<id> | system
  action    String
  target    String
  meta      Json?
  createdAt DateTime @default(now())
}

model SupportLead {                     // diseño a medida
  id        String   @id @default(cuid())
  styles    String[]
  email     String?
  whatsapp  String?
  notes     String?
  status    String   @default("new")
  createdAt DateTime @default(now())
}
```

## 3. Datos semilla (seed)

- `Template`: ≥ 12 plantillas propias para MVP (categorías: romanticas, elegantes, playa, boho-campo, clasicas-florales, de-noche, divertidas, originales).
- `PriceList` (valores observados en el original, ajustables):

| market | product | currency/charge | amount | strike |
|---|---|---|---|---|
| EUROPE | INVITATION | EUR/EUR | 76 | 89 |
| LATAM | INVITATION | USD/USD | 67 | 89 |
| ARGENTINA | INVITATION | USD/ARS | 67 (ARS 102.000) | 89 |
| BRAZIL | INVITATION | BRL/BRL | 259 | 469 |
| * | DOMAIN | — | 25 € / US$ 25 / AR$ 38.000 / R$ 129 | — |
| * | TABLES / TABLES_XL / TABLES_UPGRADE | — | 14,99 / 24,99 / 10 (EUR/USD) | — |
| * | CUSTOM_DEPOSIT / CUSTOM_BALANCE | — | 57 / 133 | — |

## 4. Jobs que dependen del esquema

| Job | Consulta | Acción |
|---|---|---|
| Purga de borradores | `status=DRAFT AND lastActivityAt < now()-30d` | Email aviso a −7 d; luego `DELETED` + borrar assets |
| Aviso galería | `memoriesPurgeAt - 7d = today` | Email "descarguen sus fotos" |
| Purga galería | `memoriesPurgeAt < now()` | Borrar `MemoryUpload` + objetos |
| Expiración | `status=PUBLISHED AND expiresAt < now()` | `EXPIRED` |
| Liquidación partners | Pedidos `PAID` del mes con `partnerId` | Resumen + pago |
| Recordatorio dominio | `Domain.expiresAt - 30d` | Email |
