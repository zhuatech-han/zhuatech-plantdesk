[中文](README.md) | [English](README.en.md)

# PlantDesk · Factory gate queues and vehicle access

[ZhiHua Technology (Shanghai Rujing Zhihua Information Technology Co., Ltd.)](https://www.zhuatech.cn/) · v1.1.0 · Spring Boot, Vue 3 and MySQL 8.4

PlantDesk lets drivers queue for a factory gate with a license plate, waybill and declared cargo weight. Gate staff verify permissions, call vehicles in order and record arrivals and departures. The entry and exit log shows which trucks remain on site.

For licensing and customization contact [han@zhuatech.cn](mailto:han@zhuatech.cn) or [jack@zhuatech.cn](mailto:jack@zhuatech.cn). WhatsApp [+86 17521234993](https://wa.me/8617521234993).

[Screenshots](#screenshots) · [Installation](#installation) · [Operator guide in Chinese](docs/operations.md) · [Non-commercial license](LICENSE)

![Dispatch desk showing a truck in service, a called truck and a free bay](docs/images/working.png)

## Screenshots

### Driver registration

Choose one of four queues for today or the following six days. Drivers may [save a plate on this browser](docs/images/binding.png) for reuse. Only one active ticket is allowed per plate, waybill and driver browser. Change dates, switch queues or cancel before the call. A failed change preserves the original ticket.

<img src="docs/images/park.png" width="240" alt="Queue lengths and wait estimates"> <img src="docs/images/pick.png" width="240" alt="Truck and waybill details"> <img src="docs/images/ticket.png" width="240" alt="Assigned loading bay">

<img src="docs/images/move.png" width="240" alt="Rescheduling"> <img src="docs/images/progress.png" width="240" alt="Live queue status"> <img src="docs/images/timer.png" width="240" alt="Estimated loading time remaining">

### Plate permissions and gate log

Administrators can restrict a queue to approved plates with inclusive validity dates. Online bookings, transfers and assisted registrations check the planned date. The gate checks permission again at entry. Revoking a permit never prevents an on-site truck from leaving.

![Per-queue plate list and validity dates](docs/images/permits.png)

Staff can search by plate or filter for vehicles still inside. Each entry and exit captures the assigned gate, server time and operator account. Screenshots use simulated data.

![Entry and exit log](docs/images/register.png)

### Calls and departure

Each queue has one to six bays. A dispatcher can select an idle bay or let the system assign one. Once loading finishes, the bay stays occupied until departure is confirmed. A timer never releases a bay. Drivers can rate a completed visit.

![Truck awaiting departure confirmation](docs/images/turnaround.png)

[Calls](docs/images/desk.png) · [Grouped services](docs/images/groups.png) · [Driver notice](docs/images/cover.png)

![Individual dispatch sign-in](docs/images/login.png)

![Public board showing ticket and bay numbers without plates or waybills](docs/images/screen.png)

### Operations

Reports include vehicle counts, declared weight for departed trucks, time from gate entry to work completion and average wait. CSV exports contain aggregate data.

![Operations and CSV export](docs/images/stats.png)

![Operators assigned to a queue and role](docs/images/accounts.png)

Search by name or account and filter by status. View or edit an employee without losing your place in the list.

![Employee details](docs/images/staff-detail.png)

![Edit employee](docs/images/staff-edit.png)

<img src="docs/images/staff-phone.png" width="224" alt="Staff list"> <img src="docs/images/staff-view.png" width="224" alt="Details"> <img src="docs/images/staff-form.png" width="224" alt="Edit">

![Access to calls, maintenance, reports and audits](docs/images/permission.png)

![Configure bays, estimated service time, daily vehicle limits and directions](docs/images/site.png)

[Yard home](docs/images/home.png) · [Mobile dispatch](docs/images/compact.png) · [Visit history](docs/images/history.png) · [Roles](docs/images/roles.png)

## Installation

Use Node.js 24.19, Docker with BuildKit and Compose v2 supporting `--wait`. The first build needs access to container registries, Maven Central and npm. Run from the repository root.

```sh
node scripts/init-env.js
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
curl -fsS http://127.0.0.1:4336/api/health
```

When health reports UP, sign in at the [dispatch desk](http://127.0.0.1:4336/#desk) as `admin`. Read the generated `ADMIN_PASSWORD` privately from `.env`. Change it under staff accounts in the [console](http://127.0.0.1:4336/admin.html). Open the [driver page](http://127.0.0.1:4336/#park) and [display](http://127.0.0.1:4336/#screen) in separate browser contexts. Take a ticket, call the next truck, start loading, finish loading and confirm departure.

The server binds to loopback by default. Change WEB_PORT before startup if needed. DATABASE_PASSWORD and MYSQL_ROOT_PASSWORD are separate MySQL credentials. ENGINE_SECRET authenticates the rule service. For multiple devices, configure a same-origin HTTPS reverse proxy and set COOKIE_SECURE=true. See the [configuration example](.env.example).


## Architecture and storage

| Module | Implementation |
| --- | --- |
| [Driver, dispatcher and display](frontend/src/Park.vue) | Vue 3, Vite and Wind. Four industrial layouts, nine general layouts, on-site registration, recalls, no-shows and bay maintenance |
| [Console](frontend/src/Console.vue) | Dashboard, departments, roles, staff, menus, queue settings and audit history. Report and export permissions are separate |
| [API](backend) | Java 21, Spring Boot, Spring Security, BCrypt, JPA and JDBC. Queue writes, reporting data and audit records share a transaction |
| [Rules](queue.js) | An internal [Node.js 24 service](engine.js) checks dates, vehicle quotas, duplicates, optional distance limits and queue order. Clients poll every 2.5 seconds |
| [MySQL 8.4](backend/src/main/resources/db/migration) | Flyway initializes zhuatech_plantdesk in four migrations covering the directory, tickets, audits, declared weight and bay timestamps |
| [Deployment](compose.yaml) | Nginx proxies the API. A new database starts with one yard, three roles, seven menus, an administrator, four queues and no tickets |
| [Maintenance](scripts) | Before an upgrade run `npm run backup`. In a fresh project start MySQL alone, run `node scripts/database.js restore-new FILE.sql` with the adjacent checksum, then start and verify the stack |

## Verification and limitations

Use a POSIX shell and a new, isolated test database. Browser tests create staff, change settings and issue sample tickets. Docker builds run Spring tests, formatting checks, ESLint and a frontend production build.

```sh
npm ci --ignore-scripts
npm run verify
npx playwright install chromium
WEB_PORT=15032 node scripts/init-env.js .env.qa
docker compose -p plantdeskqa --env-file .env.qa up -d --build --wait --wait-timeout 180
CHANNEL=chromium QUEUE_TEST_ENV=.env.qa npm run test:enterprise
CHANNEL=chromium QUEUE_TEST_ENV=.env.qa node test/console.js
docker compose -p plantdeskqa --env-file .env.qa stop
```

- Check `docker compose ps` and `docker compose logs --tail=80 backend` for startup issues. The initial password variable does not reset an existing administrator. Driver tickets depend on browser cookies and hostname.
- The optional location check uses browser coordinates only during online registration and transfers. It requires a secure context and permission. Coordinates are not retained and cannot prove attendance.
- Plate validation covers standard mainland Chinese plates and new energy vehicles. Plate binding only prefills a form. Hours are informational. Voice calls require a Chinese voice and manual activation. Plate recognition, weighbridges, barrier controls, warehouse integrations, push notifications and multi-yard scheduling are outside this edition.
- At midnight in Shanghai, waiting and called trucks from previous days become no-shows. Trucks already at a bay keep it. The single-yard snapshot contains access lists, staff identifiers, plates, waybills and declared weights and grows with history. Protect backups, set retention policies and assess capacity before deployment.

## Support and terms

Include versions, steps and sanitized screenshots in [issues](https://github.com/zhuatech-han/zhuatech-plantdesk/issues). Include regression tests with contributions. Report security concerns privately to [han@zhuatech.cn](mailto:han@zhuatech.cn).

The source is available for personal study, technical research and non-commercial exchange. Commercial use, enterprise deployment and custom development require prior written authorization. Provided as is without warranty under the [ZhuaTech Non-Commercial Source License](LICENSE). [Third-party terms](vendor/README.md) remain in effect. Design process adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
