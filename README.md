# Yağmur Teknik — WhatsApp Görev Takip Sistemi

Çalışanlara **WhatsApp** ve **e-mail** üzerinden görev gönderen, görevlerin tamamlanıp tamamlanmadığını takip eden ve yöneticiyi bilgilendiren, kendi sunucunuzda çalışan (self-hosted) bir görev yönetim paneli.

Çalışan görevi bitirdiğinde WhatsApp'tan `G-142 tamam` yazması ya da e-maildeki **"Görevi Tamamladım"** butonuna tıklaması yeterlidir; sistem görevi kapatır, yöneticiye bildirim gönderir.

---

## Özellikler

- **Görev yönetimi** — Manuel veya zamanlanmış (günlük / haftalık / aylık / cron) görevler, varsayılan alıcı listeleri, tek seferlik "hızlı gönder".
- **Çok kanallı bildirim** — Her görev için çalışan kanalları (WhatsApp, e-mail) ve yönetici kanalları (e-mail, panel) ayrı ayrı seçilebilir.
- **WhatsApp ile tamamlama** — Her gönderime benzersiz bir kod (`G-{n}`) atanır. Çalışan kodla ya da yalnızca "tamam" yazarak görevi kapatabilir; numara sahipliği doğrulanır.
- **E-mail ile tek tıkla onay** — Görev e-mailindeki buton, giriş gerektirmeden görevi tamamlar (256-bit tek kullanımlık token).
- **Zamanlayıcı** — Veritabanı tabanlı dakikalık yoklama; sunucu kapalı kalsa bile kaçırılan görev açılışta **bir kez** tetiklenir. Saat dilimi desteği (varsayılan `Europe/Istanbul`).
- **Dayanıklı WhatsApp bağlantısı** — Periyodik sağlık kontrolü, üstel geri çekilmeli otomatik yeniden bağlanma, bağlantı gelince bekleyen gönderimleri yeniden deneme, ban riskine karşı mesaj aralığı (throttle).
- **Alarmlar** — WhatsApp bağlantısı belirli süre koparsa veya bir gönderim kalıcı olarak başarısız olursa yöneticiye e-mail + panel bildirimi.
- **Panel** — Gösterge paneli, görevler, gönderimler, çalışanlar, bildirimler, WhatsApp bağlantısı (QR), sistem logları ve ayarlar.
- **Güvenlik** — JWT + HttpOnly cookie oturumu, başarısız girişte hesap kilitleme, rate limiting, Helmet, webhook token doğrulaması.

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Backend | NestJS 10 · Fastify · TypeORM (migration tabanlı) · Jest |
| Frontend | React 18 · Vite · TanStack Query · Tailwind CSS 4 |
| Veritabanı | PostgreSQL 16 |
| Önbellek | Redis 7 |
| WhatsApp | [Evolution API](https://github.com/EvolutionAPI/evolution-api) v2.3.7 |
| Altyapı | Docker Compose (amd64 + arm64) |

## Mimari

```
┌──────────┐      ┌──────────────┐      ┌────────────────┐      ┌──────────┐
│ Frontend │ ───▶ │   Backend    │ ───▶ │ Evolution API  │ ───▶ │ WhatsApp │
│  (React) │      │ (NestJS API) │ ◀─── │   (webhook)    │ ◀─── │          │
└──────────┘      └──────┬───────┘      └───────┬────────┘      └──────────┘
                         │                      │
                  ┌──────┴──────┐        ┌──────┴──────┐
                  │ PostgreSQL  │        │    Redis    │
                  └─────────────┘        └─────────────┘
                         │
                     SMTP (e-mail)
```

## Kurulum

**Gereksinim:** Docker ve Docker Compose.

```bash
git clone https://github.com/YagizTurasan/yagmur-teknik.git
cd yagmur-teknik

cp .env.example .env      # değerleri düzenleyin (aşağıya bakın)
docker compose up -d --build
```

Servisler ayağa kalktığında:

| Servis | Adres |
|---|---|
| Panel | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| Sağlık kontrolü | http://localhost:3000/health |
| Evolution API | http://localhost:8081 |

İlk açılışta veritabanı şeması migration'larla otomatik kurulur ve `.env` içindeki `ADMIN_USERNAME` / `ADMIN_PASSWORD` ile bir admin kullanıcısı oluşturulur.

### WhatsApp'ı bağlama

1. Panelde **WhatsApp** sayfasına gidin ve **Bağlan**'a tıklayın.
2. Ekrana gelen QR kodu telefondaki WhatsApp → *Bağlı cihazlar* menüsünden okutun.
3. Durum **Bağlı** olduğunda görevler WhatsApp üzerinden gönderilmeye başlar.

> Evolution API, resmi WhatsApp Business API değil, WhatsApp Web protokolünü kullanır. Yüksek hacimli ani gönderimler numaranın engellenmesine yol açabilir; `WHATSAPP_MESSAGE_THROTTLE_MS` değerini düşürmeyin.

## Ortam Değişkenleri

Tüm ayarlar `.env` dosyasından okunur; açıklamalı tam liste `.env.example` içindedir. En önemlileri:

| Değişken | Açıklama |
|---|---|
| `POSTGRES_PASSWORD` | Veritabanı şifresi |
| `JWT_SECRET` | Oturum imzalama anahtarı (`openssl rand -hex 32`) |
| `EVOLUTION_API_KEY` | Evolution API erişim anahtarı |
| `EVOLUTION_WEBHOOK_TOKEN` | Webhook isteklerini doğrulayan paylaşılan anahtar |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | İlk admin kullanıcısı (yalnızca kullanıcı tablosu boşken kullanılır) |
| `SMTP_*` | E-mail gönderimi; boş bırakılırsa e-mail kanalı devre dışı kalır |
| `PUBLIC_BASE_URL` | E-maillerdeki onay linklerinin taban adresi |
| `COOKIE_SECURE` | HTTPS arkasında `true` yapın |
| `WHATSAPP_MESSAGE_THROTTLE_MS` | WhatsApp mesajları arası minimum bekleme (ms) |

> ⚠️ **Sunucuya kurmadan önce** `JWT_SECRET`, `POSTGRES_PASSWORD`, `EVOLUTION_API_KEY`, `EVOLUTION_WEBHOOK_TOKEN` ve `ADMIN_PASSWORD` değerlerini mutlaka rastgele, güçlü değerlerle değiştirin. Örnek dosyadaki değerler herkese açıktır.

## Nasıl Çalışır

1. Bir görev manuel olarak ya da zamanlayıcı tarafından tetiklenir.
2. Her alıcı için benzersiz kodlu bir gönderim (`G-42`) oluşturulur ve seçili kanallardan iletilir.
3. Çalışan görevi tamamlar:
   - WhatsApp'tan `G-42 tamam` yazar, **veya**
   - Açık tek görevi varsa yalnızca `tamam` / `bitti` / `yapıldı` yazar, **veya**
   - E-maildeki **Görevi Tamamladım** butonuna tıklar.
4. Gönderim `completed` olur; çalışana teyit mesajı, yöneticiye bildirim gider.

Kodsuz tamamlama istenmiyorsa **Ayarlar** sayfasından "tamamlama için kod zorunlu" seçeneği açılabilir.

**Gönderim durumları:** `pending` → `sent` → `delivered` → `completed` (veya `failed` / `cancelled`)

## API

Tüm uçlar (`/health`, `/auth/login`, `/confirm/:token` ve webhook hariç) oturum gerektirir.

| Grup | Uçlar |
|---|---|
| Kimlik | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` · `POST /auth/change-password` |
| Görevler | `GET/POST /tasks` · `GET/PATCH/DELETE /tasks/:id` · `POST /tasks/:id/trigger` · `GET /tasks/:id/runs` · `POST /tasks/quick-send` |
| Gönderimler | `GET /assignments` · `GET /assignments/:shortCode` · `POST /assignments/:shortCode/complete` |
| Çalışanlar | `GET/POST /employees` · `GET/PATCH/DELETE /employees/:id` |
| WhatsApp | `POST /whatsapp/connect` · `GET /whatsapp/qr` · `GET /whatsapp/status` · `POST /whatsapp/reconnect` · `POST /whatsapp/disconnect` |
| Bildirimler | `GET /notifications` · `GET /notifications/unread-count` · `PATCH /notifications/:id/read` · `PATCH /notifications/read-all` |
| Ayarlar | `GET /settings` · `PUT /settings/:key` · `POST /email/test-smtp` |
| Diğer | `GET /dashboard/summary` · `GET /system-logs` · `GET /system-logs/contexts` · `GET /confirm/:token` · `POST /webhooks/evolution` |

## Geliştirme

Backend ve frontend kaynak kodu container'lara bağlanır (bind mount); dosya değişikliklerinde otomatik yeniden yüklenir.

```bash
# Logları izle
docker compose logs -f backend

# Testleri çalıştır
docker compose exec backend npm test

# Entity değişikliğinden sonra migration üret
docker compose exec backend npm run migration:generate -- src/migrations/YeniDegisiklik

# Migration'ları elle çalıştır / son migration'ı geri al
docker compose exec backend npm run migration:run
docker compose exec backend npm run migration:revert

# Durdur
docker compose down
```

Backend her açılışta bekleyen migration'ları otomatik çalıştırır (`synchronize: false`, `migrationsRun: true`).

### Proje yapısı

```
├── backend/                NestJS API
│   └── src/
│       ├── auth/           giriş, JWT, hesap kilitleme
│       ├── tasks/          görev CRUD
│       ├── task-engine/    tetikleme ve gönderim oluşturma
│       ├── scheduler/      dakikalık zamanlayıcı
│       ├── notifications/  çok kanallı gönderim
│       ├── whatsapp*/      Evolution API, bağlantı, yeniden deneme, alarmlar
│       ├── webhooks/       gelen mesaj eşleştirme
│       ├── email*/         SMTP, şablonlar, tek tıkla onay
│       └── migrations/     veritabanı şeması
├── frontend/               React panel
│   └── src/pages/          Dashboard, Görevler, Gönderimler, Çalışanlar, WhatsApp, Loglar, Ayarlar
├── docker-compose.yml
└── .env.example
```

## Notlar

- Telefon numaraları Türkiye formatına göre normalize edilir (`0532…` / `532…` → `90532…`).
- Evolution API, aynı PostgreSQL veritabanında ayrı bir şema (`evolution_api`) kullanır.
- Aylık zamanlamada gün en fazla 28 olabilir.
