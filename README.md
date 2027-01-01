[中文](README.md) | [English](README.en.md)

# PlantDesk · 知华厂区排队系统

[知华科技（上海如静知华信息科技有限公司）](https://www.zhuatech.cn/) · v1.1.0 · Spring Boot、Vue 3、MySQL 8.4

司机按厂门、业务和日期排队，门岗核对车牌和运单后放行。厂区可按业务限定车牌和有效期，查在厂车辆、进出时间及经办人。适用于原料卸货、成品提货、辅料配送和周转箱回收。

**商业授权或深度定制开发请联系知华科技**　微信 `zhuatech`、`zhuatech2` · [微信二维码](#授权与联系) · [han@zhuatech.cn](mailto:han@zhuatech.cn)

[从取号到作业](#从取号到作业) · [安装启动](#安装启动) · [操作手册](docs/operations.md) · [非商业许可](LICENSE)

![门岗工作台同时展示作业倒计时、待进厂号码和空闲作业位](docs/images/working.png)

## 从取号到作业

### 司机选业务、查进度

司机可选择东门、西门或北门的业务，预约今天至未来六天的日期。叫号前可取消或改签。改签失败保留原号。登记出厂后可评分。常用车牌可在[本机绑定](docs/images/binding.png)，也可手动填写。

<img src="docs/images/park.png" width="240" alt="司机按日期查看各业务的等候车辆和预计时间。"> <img src="docs/images/pick.png" width="240" alt="登记车牌、运单及重量并确认须知。"> <img src="docs/images/ticket.png" width="240" alt="到号后查看号码、作业位与日期。">

<img src="docs/images/move.png" width="240" alt="更换业务和日期"> <img src="docs/images/progress.png" width="240" alt="四个业务的当前叫号"> <img src="docs/images/timer.png" width="240" alt="作业位和作业剩余时间">

### 车牌准入和出入登记

管理员在对应业务添加车牌，设置起止日期，开启「仅限指定车牌」。取号、改签和现场代取按预约日校验。登记进厂前再次核对，授权撤销后仍可办理已进厂车辆的出厂手续。

![按业务维护准入车牌和有效期](docs/images/permits.png)

门岗可按车牌查询，勾选「仅看在厂」核对未出厂车辆。每次进出记录当时的厂门、服务器时间和经办账号。示例车牌和运单均为模拟数据。

![出入登记簿显示进出厂时间和经办账号](docs/images/register.png)

### 门岗叫号和作业位管理

每项业务有 1–6 个作业位。门岗人员可以指定空闲作业位或自动分配，按号码、车牌或运单查询。叫号和重呼只在大屏展示排队号及作业位。车牌、运单和重量只对本人和有权限的员工可见。

![作业结束后车辆等待出厂登记，其他作业位照常使用。](docs/images/turnaround.png)

[叫号与重呼](docs/images/desk.png) · [分组展示](docs/images/groups.png) · [须知封面](docs/images/cover.png)

![员工使用独立账号登录门岗工作台。](docs/images/login.png)

[叫号大屏](http://127.0.0.1:4336/#screen)与[手机进度页](http://127.0.0.1:4336/#progress)按业务显示叫号。

![大屏按业务显示待作业号码。](docs/images/screen.png)

### 运营人员核对车次和重量

按日期核对登记车次、出厂重量、作业分钟数和等待时间，导出 CSV。已出厂车辆按登记重量汇总，作业时长从登记进厂算至转待出厂。

![按日期核对登记车次、出厂重量、作业分钟数和等待时间，导出 CSV。](docs/images/stats.png)

按岗位和作业区分配员工。

![按岗位和作业区分配员工。](docs/images/accounts.png)

按姓名、账号或状态查找员工。查看详情、修改资料后，列表保留原筛选和页码。

![员工详情](docs/images/staff-detail.png)

![编辑员工](docs/images/staff-edit.png)

<img src="docs/images/staff-phone.png" width="224" alt="手机员工列表"> <img src="docs/images/staff-view.png" width="224" alt="手机详情"> <img src="docs/images/staff-form.png" width="224" alt="手机编辑">

管理员可单独授权叫号、启停、导出和审计。

![管理员可单独授权叫号、启停、导出和审计。](docs/images/permission.png)

配置四个业务的作业位数、预计作业时长、每日车次上限及业务介绍。

![配置四个业务的作业位数、预计作业时长、每日车次上限及业务介绍。](docs/images/site.png)

[厂区主页](docs/images/home.png) · [手机门岗工作台](docs/images/compact.png) · [作业记录](docs/images/history.png) · [角色列表](docs/images/roles.png)

## 安装启动

准备 Node.js 24.19、带 BuildKit 的 Docker 和支持 `--wait` 的 Compose v2。首次构建需要访问镜像仓库、Maven Central 与 npm。在解压后的源码根目录运行以下命令。

```sh
node scripts/init-env.js
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
curl -fsS http://127.0.0.1:4336/api/health
```

返回 UP 后，从 [门岗工作台](http://127.0.0.1:4336/#desk) 登录 `admin`。初始密码由脚本随机生成，仅在本机私下查看 `.env` 中的 `ADMIN_PASSWORD`。在[运营管理](http://127.0.0.1:4336/admin.html)更换密码，配置员工和业务。另用独立浏览器打开 [司机端](http://127.0.0.1:4336/#park) 与 [叫号大屏](http://127.0.0.1:4336/#screen)。先取号，再在门岗工作台点击「叫下一辆 → 登记进厂 → 转待出厂 → 登记出厂」。

默认仅本机可访问。端口冲突时在 .env 中修改 WEB_PORT。DATABASE_PASSWORD 和 MYSQL_ROOT_PASSWORD 分别用于业务库和维护账号，ENGINE_SECRET 用于内部通信。跨设备使用前配置同源 HTTPS 代理并设置 COOKIE_SECURE=true。见[环境变量](.env.example)与[部署、恢复和排障步骤](docs/operations.md)。

## 业务规则与工程目录

一车一号，一个运单同一时间只能有一笔未结束的登记。叫号时占用作业位，作业超时只提醒。上海时间跨日后，昨天仍在等候或待进厂的号码转为过号，已进厂车辆继续占位。

| 模块 | 功能和实现 |
| --- | --- |
| [司机端、门岗工作台、大屏](frontend/src/Park.vue) | Vue 3、Vite、Wind 主题。厂区分类、列表、分组、厂区主页及九种通用入口，支持换色。门岗工作台支持现场取号、逐车叫号、重呼、过号、启停业务与作业位检修 |
| [运营管理](frontend/src/Console.vue) | 运营概览、部门、角色、账号、菜单、业务与参数、审计日志。分角色查看和导出统计 |
| [后端](backend) | Java 21、Spring Boot、Spring Security、BCrypt、JPA 与 JDBC。按作业区限制员工读写，作业、统计和审计在同一事务提交 |
| [分流规则](queue.js) | 内部 Node.js 24 [规则服务](engine.js)校验车牌授权、日期、业务余量、厂区总限额及可选定位范围。页面约每 2.5 秒刷新 |
| [数据库](backend/src/main/resources/db/migration) | MySQL 8.4。Flyway 在 zhuatech_plantdesk 依次执行 V1 目录与厂区、V2 号票和审计、V3 登记重量和等待起点、V4 作业位及作业时间 |
| [部署](compose.yaml) | Nginx 代理同源 API。新库创建 1 个厂区、3 个预设角色、7 项菜单和管理员，默认 4 个业务，号票为空 |
| [维护](scripts) | 升级前运行 `npm run backup`，在全新副本用 `node scripts/database.js restore-new 文件.sql` 恢复并验证。后续版本随启动执行增量迁移 |

## 验证与边界

下列命令在 POSIX 终端执行。浏览器测试会新增模拟账号、修改厂区参数并生成号票，请使用独立空库。镜像构建执行 Spring 测试、格式检查、ESLint 与前端生产构建。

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

- 登录异常先核对是否使用了已有数据卷，修改初始化变量不会重置密码。启动失败检查 `docker compose ps` 和 `docker compose logs --tail=80 backend`。找不到本人号码时核对浏览器 Cookie、设备和域名。
- 适用中国大陆普通和新能源车牌格式。司机身份依赖浏览器，车牌绑定仅用于自动填写。登记数据需现场核对。示例使用模拟车牌和运单，不含真实客户资料。
- 未接入车牌识别、地磅、道闸、仓储系统、短信或多厂区联动。大屏语音需要终端中文语音和手动开启。营业时间仅展示。
- 距离限制默认关闭。可在「业务与参数」设置厂区中心和半径。浏览器在取号或改签时请求定位，服务端计算距离，不写入号票或日志。位置由客户端提供，不能用于证明到场。
- 按单厂区快照保存队列，含准入名单、经办账号、车牌、运单号和重量，历史增长会影响读写。部署前请评估容量、备份恢复和网络隔离。禁止提交私有配置、日志、备份和真实司机资料。

## 授权与联系

[问题反馈](https://github.com/zhuatech-han/zhuatech-plantdesk/issues)请附版本、复现步骤和脱敏截图。贡献代码请附回归测试。安全问题请私下联系 [han@zhuatech.cn](mailto:han@zhuatech.cn)。

源码公开、非商业使用。软件按现状提供，使用条件及免责声明见 [LICENSE](LICENSE)，第三方版权与许可见 [Wind 资源说明](vendor/README.md)。界面设计流程参考 [unslop](https://github.com/heydamir/unslop)，Damir Sokolovsky（@heydamir），[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

本业务由知华科技（上海如静知华信息科技有限公司）提供公开源码学习版本，主要用于个人学习、技术研究与非商业交流。未经书面授权不得商用。企业信息化建设、中小企业数字化转型、中小企业 AI 转型、私有化部署、软件外包、软件业务外包、软件实施、FDE 外包、OPC 技术支持及深度定制开发，请访问知华科技官网 <https://www.zhuatech.cn/>，或添加微信 zhuatech、zhuatech2 咨询。

**商业授权或深度定制开发请联系知华科技**

| 微信 zhuatech | 微信 zhuatech2 |
| --- | --- |
| <img src="public/brand/wechat-zhuatech.png" width="180" alt="微信 zhuatech"> | <img src="public/brand/wechat-zhuatech2.png" width="180" alt="微信 zhuatech2"> |
