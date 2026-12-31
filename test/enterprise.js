/* 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { parseEnv } from 'node:util'
const dir = 'review/enterprise'
mkdirSync(dir, { recursive: true })
if (!process.env.QUEUE_TEST_ENV) throw Error('请指定专用测试卷对应的 QUEUE_TEST_ENV')
const conf = parseEnv(readFileSync(process.env.QUEUE_TEST_ENV, 'utf8'))
const base = 'http://127.0.0.1:' + Number(conf.WEB_PORT)
const b = await chromium.launch({ channel: process.env.CHANNEL || 'msedge' })
const errors = []
let checks = 0
try {
  const page = async (hash, width = 1366) => {
    const p = await b.newPage({
      viewport: { width, height: 850 },
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
      reducedMotion: 'reduce',
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(8500)
    await p.goto(base + '/' + hash)
    return p
  }
  const shot = async (p, name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.mouse.move(1, 1)
    await p.screenshot({ path: dir + '/' + name + '.png', fullPage: true })
  }
  const api = async (p, path, data, status = 200) => {
    const r = data
      ? await p.request.post(base + '/api/' + path, { data, headers: { 'X-Queue': '1' } })
      : await p.request.get(base + '/api/' + path)
    assert.equal(r.status(), status, path + ' ' + (data?.op || '') + ' ' + r.status())
    checks++
    if (path.startsWith('export')) return r.text()
    return r.json()
  }
  const admin = await page('#desk'),
    guest = await page('#park', 390),
    other = await page('#park', 375),
    staff = await page('#desk', 1024)
  const state = (p) => api(p, 'state')
  const c = (p, op, extra = {}, status = 200) =>
    api(p, 'change', { op, epoch, desk: 'A', ...extra }, status)
  const btn = (p, name) => p.getByRole('button', { name, exact: true })
  const fit = async (p, name) => {
    for (const width of [320, 390, 768, 1366]) {
      await p.setViewportSize({ width, height: 850 })
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        name + ' ' + width,
      )
    }
  }
  await admin.waitForSelector('.sign')
  await shot(admin, 'login')
  await admin.getByLabel('账号').fill('admin')
  await admin.getByLabel('密码').fill(conf.ADMIN_PASSWORD)
  await btn(admin, '登录').click()
  await admin.waitForSelector('.calls')
  const start = await state(admin),
    { epoch, dates } = start
  assert(start.admin)
  assert.equal(start.tickets.length, 0, '请使用专用新库')
  assert.equal((await api(admin, 'health')).status, 'UP')
  await api(other, 'directory', null, 403)
  await api(other, 'audit', null, 403)
  await c(other, 'next', {}, 403)
  const bad = await other.request.post(base + '/api/change', { data: { op: 'take' } })
  assert.equal(bad.status(), 403)
  const id = randomBytes(3).toString('hex'),
    pwd = randomBytes(16).toString('hex'),
    user = 'entry' + id
  const edit = (data) => api(admin, 'directory', data)
  await edit({ kind: 'orgs', title: '厂区安保组' })
  await edit({ kind: 'roles', title: '现场门岗员', grants: ['desk'] })
  let dirData = await api(admin, 'directory')
  const role = dirData.roles.find((x) => x.title === '现场门岗员').id,
    org = dirData.orgs.find((x) => x.title === '厂区安保组').id
  const employee = {
    kind: 'accounts',
    key: user,
    title: '门岗员小林',
    enabled: true,
    desk: 'A',
    role,
    org,
  }
  await edit({ ...employee, password: pwd })
  await api(staff, 'login', { login: user, password: pwd })
  await api(staff, 'directory', null, 403)
  await c(staff, 'pause', {}, 403)
  await c(staff, 'maintenance', { station: 1 }, 403)
  await c(guest, 'finish', {}, 403)
  await c(guest, 'depart', {}, 403)
  await btn(admin, '设为检修').first().click()
  await btn(admin, '恢复使用').waitFor()
  assert.equal((await state(admin)).gates.A.stations[0].status, 'maintenance')
  await btn(admin, '恢复使用').click()
  await btn(admin, '恢复使用').waitFor({ state: 'detached' })
  await c(staff, 'access', { restricted: true }, 403)
  await c(guest, 'authorize', {}, 403)
  await btn(admin, '车牌准入').click()
  for (const plate of ['沪B57286', '苏E60913', '浙A81256']) {
    await admin.getByLabel('授权车牌', { exact: true }).fill(plate)
    await btn(admin, '添加车牌').click()
    await admin.locator('.permit b').getByText(plate).waitFor()
  }
  await btn(admin, '仅限指定车牌').click()
  await btn(admin, '取消限制').waitFor()
  assert.equal((await state(guest)).gates.A.permits, undefined)
  assert.equal((await state(staff)).gates.A.permits, undefined)
  await c(
    guest,
    'take',
    { plate: '沪D35016', waybill: 'DL-001', kg: 1100, agreed: true, siteVersion: 1, service: 'A' },
    409,
  )
  await fit(admin, 'permits')
  await shot(admin, 'permits')
  await btn(admin, '移除').last().click()
  await btn(admin, '确认移除').click()
  await btn(admin, '确认移除').waitFor({ state: 'detached' })
  assert.equal((await state(admin)).gates.A.permits.length, 2)
  await btn(admin, '取消限制').click()
  await btn(admin, '仅限指定车牌').waitFor()
  await btn(admin, '队列').click()
  await c(staff, 'assist', { desk: 'B', version: 0, siteVersion: 1 }, 403)
  await api(staff, 'site', start.site, 403)
  await api(admin, 'site', { ...start.site, parallel: { ...start.site.parallel, A: 0 } }, 409)
  for (const layout of [
    'direct',
    'status',
    'sections',
    'hub',
    'cover',
    'list',
    'fold',
    'home',
    'tabs',
    'plantHome',
    'plantList',
    'plantGroups',
    'plantTabs',
  ]) {
    const orig = (await state(admin)).site
    await api(admin, 'site', { ...orig, layout })
    await api(admin, 'site', orig, 409)
    await other.goto(base + '/')
    await other.reload()
    await other.waitForSelector(
      {
        direct: '.attraction',
        status: '.rdesc small',
        sections: '.section-title',
        hub: '.hub',
        cover: '.terms',
        list: '.attraction',
        tabs: '.types',
        plantHome: '.venue',
        plantList: '.running',
        plantTabs: '.types',
        plantGroups: '.section-title',
        fold: '.fold',
        home: '.home-art',
      }[layout],
    )
    if (layout.startsWith('plant')) {
      await fit(other, layout)
      await other.setViewportSize({ width: 375, height: 850 })
      if (layout === 'plantGroups') await shot(other, 'groups')
    }
    if (layout === 'fold') {
      await other.locator('.fold').first().click()
      assert.equal(await other.locator('.attraction').count(), 1)
    }
    if (layout === 'cover') {
      await fit(other, 'cover')
      await other.setViewportSize({ width: 375, height: 850 })
      await other.locator('.terms').press('End')
      await other.locator('.cover input').check()
      await shot(other, 'cover')
      await btn(other, '开始排队').click()
      await other.waitForSelector('.attraction')
    }
    if (layout === 'plantHome') {
      await shot(other, 'home')
      await fit(other, 'home')
      await other.setViewportSize({ width: 375, height: 850 })
    }
  }
  const vehicle = { plate: '沪A82736', waybill: 'YD-80519', kg: 12500 }
  const register = async (p, v) => {
    await p.getByLabel('车牌号码').fill(v.plate)
    await p.getByLabel('运单号', { exact: true }).fill(v.waybill)
    await p.getByLabel('登记重量（kg）').fill(String(v.kg))
  }
  const beforeGeo = (await state(admin)).site
  const fence = { lat: 30, lng: 120, radius: 300 }
  await api(admin, 'site', { ...beforeGeo, fence })
  const geo = (await state(admin)).site
  for (const point of [null, { lat: 31, lng: 120, accuracy: 12 }])
    await c(
      other,
      'take',
      { ...vehicle, service: 'A', siteVersion: geo.version, agreed: true, point },
      409,
    )
  await other.context().grantPermissions(['geolocation'], { origin: base })
  await other.context().setGeolocation({ latitude: 30.00013, longitude: 120, accuracy: 10 })
  await other.goto(base + '/#park')
  await other.reload()
  await other.locator('.attraction button.primary').first().click()
  await register(other, vehicle)
  await other.locator('dialog input[type=checkbox]').check()
  await btn(other, '确认取号').click()
  await other.waitForSelector('.stub')
  assert(!JSON.stringify(await state(admin)).includes('30.00013'))
  await btn(other, '改签').click()
  await other.getByLabel('改签日期').selectOption(dates[1])
  await other.getByLabel('改签业务').selectOption('B')
  await other.locator('dialog input[type=checkbox]').check()
  await shot(other, 'move')
  await btn(other, '确认改签').click()
  await other.locator('.stub').getByText(dates[1], { exact: false }).first().waitFor()
  const moved = (await state(other)).tickets.at(-1)
  assert.equal(moved.service, 'B')
  await c(other, 'cancel', { id: moved.id })
  await api(admin, 'site', { ...geo, fence: beforeGeo.fence })
  await other.goto(base + '/#park')
  const cfg = (await state(admin)).site,
    siteVersion = cfg.version
  const take = { ...vehicle, agreed: true, service: 'A', siteVersion }
  await c(other, 'take', { ...take, agreed: false }, 409)
  await c(other, 'take', { ...take, day: dates[1] })
  const booked = (await state(other)).tickets.find((t) => t.status === 'waiting')
  await c(guest, 'cancel', { id: booked.id }, 409)
  await c(other, 'cancel', { id: booked.id })
  await guest.goto(base + '/#vehicle')
  await guest.getByLabel('常用车牌').fill('沪b·57286')
  await btn(guest, '绑定车牌').click()
  await btn(guest, '解除绑定').waitFor()
  await guest.reload()
  await guest.getByText('用 沪B57286 排队', { exact: false }).waitFor()
  await shot(guest, 'binding')
  await fit(guest, 'binding')
  await guest.setViewportSize({ width: 390, height: 850 })
  await guest.goto(base + '/#park')
  await guest.waitForSelector('.attraction')
  await guest.locator('.attraction button.primary').first().click()
  assert.equal(await guest.getByLabel('车牌号码').inputValue(), '沪B57286')
  await guest.getByLabel('运单号', { exact: true }).fill('RK-30852')
  await guest.getByLabel('登记重量（kg）').fill('18600')
  await guest.locator('dialog input[type=checkbox]').check()
  await shot(guest, 'pick')
  await btn(guest, '确认取号').click()
  await guest.waitForSelector('.stub')
  const first = (await state(guest)).tickets[0]
  assert.equal(first.kg, 18600)
  await c(other, 'take', { ...take, plate: '沪b57286' }, 409)
  await c(other, 'take', { ...take, waybill: 'RK-30852' }, 409)
  await c(other, 'take', { ...take, plate: 'AAA' }, 409)
  await c(other, 'take', { ...take, kg: -1 }, 409)
  assert(!JSON.stringify(await state(other)).includes('沪B57286'))
  await c(guest, 'take', take, 409)
  assert(!JSON.stringify(await state(other)).includes(first.id))
  let ix = 0
  for (const [desk, tons] of [
    ['A', 4],
    ['A', 3],
    ['A', 5],
    ['A', 3],
    ['B', 3],
    ['B', 5],
    ['B', 2],
    ['C', 2],
    ['C', 1],
    ['D', 5],
  ]) {
    const version = (await state(admin)).gates[desk].version
    const plate = [
      '苏E61572',
      '浙B98135',
      '沪D73622',
      '皖K53917',
      '苏A75269',
      '沪AD52631',
      '苏H41236',
      '浙A30865',
      '沪A78331',
      '浙E53897',
    ][ix++]
    await c(admin, 'assist', {
      desk,
      version,
      kg: tons * 1000,
      plate,
      waybill: 'YS-' + (82040 + ix),
      siteVersion,
    })
  }
  await api(admin, 'site', { ...cfg, parallel: { ...cfg.parallel, A: 7 } }, 409)
  const a = (await state(admin)).gates.A
  assert.equal(a.next.length, 1)
  const race = await Promise.all(
    [admin, staff, admin].map((p) =>
      p.request.post(base + '/api/change', {
        headers: { 'X-Queue': '1' },
        data: { op: 'next', desk: 'A', id: a.next[0], epoch, siteVersion, version: a.version },
      }),
    ),
  )
  assert.deepEqual(race.map((r) => r.status()).sort(), [200, 409, 409])
  assert((await state(staff)).tickets.every((t) => t.service === 'A'))
  await guest.getByText('请到门岗', { exact: true }).waitFor()
  await shot(guest, 'ticket')
  await fit(guest, 'ticket')
  await guest.setViewportSize({ width: 390, height: 850 })
  await admin.waitForSelector('.group')
  await btn(admin, '重呼').first().click()
  await admin.getByText('已呼叫 2 次', { exact: true }).waitFor()
  await c(admin, 'missed', { id: first.id, version: a.version + 1 }, 409)
  await c(guest, 'move', { ...take, id: first.id, service: 'B' }, 409)
  await admin.getByLabel('分配作业位').selectOption({ label: 'A3 作业位' })
  await btn(admin, '叫下一辆').click()
  await admin.locator('.group').nth(1).waitFor()
  await api(admin, 'site', { ...cfg, parallel: { ...cfg.parallel, A: 1 } }, 409)
  await admin.locator('td').getByText('下一辆', { exact: true }).first().waitFor()
  assert.equal((await state(admin)).gates.A.stations[2].status, 'calling')
  await admin.getByLabel('号码、车牌或运单').fill('YS-82042')
  assert.equal(await admin.locator('tbody tr').count(), 1)
  await admin.getByLabel('号码、车牌或运单').fill('')
  await shot(admin, 'desk')
  const screen = await page('#screen')
  await screen.waitForSelector('.board')
  assert(!JSON.stringify(await state(screen)).includes(first.waybill))
  assert(!JSON.stringify(await state(screen)).includes(first.plate))
  await shot(screen, 'screen')
  await other.reload()
  await other.waitForSelector('.attraction')
  await other.setViewportSize({ width: 390, height: 920 })
  await shot(other, 'park')
  await other.setViewportSize({ width: 375, height: 850 })
  await other.goto(base + '/#progress')
  await other.waitForSelector('.progress-line')
  await shot(other, 'progress')
  await fit(other, 'progress')
  await other.goto(base + '/#park')
  await btn(admin, '登记进厂').first().click()
  await guest.waitForSelector('.countdown')
  const until = (await state(guest)).tickets[0].until
  await guest.reload()
  await guest.waitForSelector('.countdown')
  assert.equal((await state(guest)).tickets[0].until, until)
  await shot(guest, 'timer')
  await fit(guest, 'timer')
  await guest.setViewportSize({ width: 390, height: 850 })
  await shot(admin, 'working')
  await admin.locator('.group').nth(1).waitFor({ state: 'detached' })
  await btn(admin, '叫下一辆').click()
  await admin.locator('.group').nth(1).waitFor()
  await btn(admin, '过号').first().click()
  await btn(admin, '确认过号').click()
  await admin.locator('.group').nth(1).waitFor({ state: 'detached' })
  await btn(admin, '登记进厂').click()
  await admin.waitForSelector('.inqueue')
  await btn(admin, '转待出厂').nth(1).waitFor()
  await btn(admin, '转待出厂').first().click()
  await btn(admin, '登记出厂').waitFor()
  assert.equal((await state(admin)).gates.A.stations[0].status, 'turnaround')
  assert.equal((await state(guest)).tickets[0].status, 'turnaround')
  await c(guest, 'rate', { id: first.id, rating: 5 }, 409)
  await shot(admin, 'turnaround')
  await btn(admin, '出入登记簿').click()
  await admin.getByLabel('仅看在厂').check()
  assert.equal(await admin.locator('.ledger-line').count(), 2)
  await btn(admin, '队列').click()
  await btn(admin, '登记出厂').click()
  await btn(admin, '登记出厂').waitFor({ state: 'detached' })
  await btn(admin, '转待出厂').click()
  await btn(admin, '登记出厂').click()
  await btn(admin, '登记出厂').waitFor({ state: 'detached' })
  await btn(admin, '出入登记簿').click()
  await admin.getByLabel('搜索车牌').fill('沪B57286')
  assert.equal(await admin.locator('.ledger-line').count(), 1)
  await admin.getByLabel('搜索车牌').fill('')
  await fit(admin, 'register')
  assert.equal(await admin.getByLabel('仅看在厂').evaluate((e) => e.offsetWidth), 16)
  await admin.getByLabel('搜索车牌').blur()
  await shot(admin, 'register')
  await admin.getByLabel('仅看在厂').check()
  assert.equal(await admin.locator('.ledger-line').count(), 0)
  assert.equal((await state(guest)).tickets[0].entryBy, undefined)
  assert.equal((await state(admin)).tickets.find((t) => t.id === first.id).exitBy, 'admin')
  await btn(admin, '队列').click()
  await guest.goto(base + '/#history')
  await btn(guest, '5分').click()
  await guest.getByText('我的评分').waitFor()
  await shot(guest, 'history')
  await c(guest, 'rate', { id: first.id, rating: 4 }, 409)
  await btn(admin, '暂停业务').click()
  await btn(admin, '恢复业务').waitFor()
  await c(guest, 'take', take, 409)
  await btn(admin, '恢复业务').click()
  await btn(admin, '暂停业务').waitFor()
  const range = '?from=' + dates[0] + '&to=' + dates[0]
  const stats = await api(admin, 'stats' + range)
  assert(
    stats.some(
      (x) =>
        x.phase === 'done' &&
        Number(x.qty) === 2 &&
        Number(x.kg) === 21600 &&
        Number(x.score) === 5 &&
        Number(x.work_minutes) > 0,
    ),
  )
  const csv = await api(admin, 'export' + range)
  assert(
    csv.includes('登记重量') &&
      csv.includes('21600') &&
      !csv.includes(first.plate) &&
      !csv.includes(first.waybill),
  )
  await guest.goto(base + '/#vehicle')
  await btn(guest, '解除绑定').click()
  await btn(guest, '绑定车牌').waitFor()
  await guest.goto(base + '/#history')
  await guest.waitForSelector('.history')
  await api(staff, 'export' + range, null, 403)
  assert((await api(admin, 'audit')).some((x) => x.action_name === 'recall'))
  await edit({ ...employee, enabled: false, existing: true })
  assert.equal((await state(staff)).role, 'guest')
  await btn(admin, '叫下一辆').click()
  await admin.waitForSelector('.group')
  await admin.setViewportSize({ width: 390, height: 850 })
  assert.equal(
    await admin.locator('.filters input[type=checkbox]').evaluate((e) => e.offsetWidth),
    16,
  )
  assert(await admin.locator('.scroll').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await shot(admin, 'compact')
  await fit(admin, 'desk')
  await fit(screen, 'screen')
  await fit(other, 'park')
  await fit(guest, 'history')
  await guest.goto(base + '/#info')
  await guest.waitForSelector('.about')
  await fit(guest, 'info')
  await admin.goto(base + '/admin.html')
  await admin.waitForSelector('.metrics')
  for (const code of ['stats', 'accounts', 'roles', 'orgs', 'menus', 'site', 'audit']) {
    await admin.locator('[data-menu=' + code + ']').click()
    await admin.waitForSelector(
      code === 'site' ? '.gate-config' : code === 'stats' ? '.metrics' : 'table',
    )
    await admin.waitForSelector('[data-menu=' + code + '].active')
    if (['stats', 'roles', 'site', 'accounts'].includes(code)) await shot(admin, code)
    if (code === 'roles') {
      await btn(admin, '新增角色').click()
      await admin.waitForSelector('dialog[open]')
      await shot(admin, 'permission')
      await admin.keyboard.press('Escape')
    }
    await fit(admin, code)
  }
  // 核验同时提交的改签和叫号只能成功一个，防止丢号或重复作业。
  const g = await state(admin)
  const newTicket = await c(other, 'take', { ...take, service: 'D', day: dates[0] })
  const tid = newTicket.tickets.at(-1).id
  // 在当天尚未处理的 D 业务先作业现场号，再让新号到达队首。
  let gd = (await state(admin)).gates.D
  if (gd.next[0] !== tid) {
    const id = gd.next[0]
    await c(admin, 'next', { id, desk: 'D', version: gd.version, siteVersion })
    await c(admin, 'serve', { id, desk: 'D', siteVersion, version: gd.version + 1 })
    gd = (await state(admin)).gates.D
  }
  assert.equal(gd.next[0], tid)
  const requestChange = (p, data) =>
    p.request.post(base + '/api/change', {
      headers: { 'X-Queue': '1' },
      data: { id: tid, siteVersion, epoch: g.epoch, ...data },
    })
  const results = await Promise.all([
    requestChange(admin, { op: 'next', desk: 'D', version: gd.version }),
    requestChange(other, { op: 'move', day: dates[1], service: 'B', agreed: true }),
  ])
  assert.deepEqual(results.map((r) => r.status()).sort(), [200, 409])
  assert.equal(
    (await state(other)).tickets.filter((t) => ['calling', 'waiting'].includes(t.status)).length,
    1,
  )
  await api(admin, 'logout', {})
  await api(admin, 'directory', null, 403)
  assert.deepEqual(errors, [])
  console.log(
    '通过',
    checks,
    '次接口状态核验、准入和出入登记、十三种司机入口、距离限制、改签、多页面 × 4 宽度、车牌绑定、车牌及运单去重、指定作业位、检修、计时与出厂、改签与叫号互斥、三请求并发叫号、过号冲突、作业评价与审计',
  )
} finally {
  await b.close()
}
