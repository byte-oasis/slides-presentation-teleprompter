/* The slides. Each one is drawn on a 1920 x 1080 canvas as SVG.
   Steps match the paragraphs of the script: step 0 is the first paragraph.
     on(n, ...)        appears at step n
     only(a, b, ...)   visible from step a to step b
     dim(n, ...)       disappears at step n;  fade(n, ...) turns pale at step n
     move(n, dx, dy, ...)  starts at an offset, and moves into place at step n
   Colours: green = Spring, purple = Vault, blue = pool and settings, orange = our starter. */
(function (root) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const j = (a) => a.flat(9).join('');
  const on = (n, ...a) => `<g class="s" data-from="${n}">${j(a)}</g>`;
  const only = (a, b, ...x) => `<g class="s" data-from="${a}" data-to="${b}">${j(x)}</g>`;
  const move = (n, dx, dy, ...a) => `<g class="m" data-from="${n}" style="--dx:${dx}px;--dy:${dy}px">${j(a)}</g>`;
  const dim = (n, ...a) => `<g class="d" data-from="${n}">${j(a)}</g>`;
  const fade = (n, ...a) => `<g class="fd" data-from="${n}">${j(a)}</g>`;
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.z || 32}" class="${o.c || 'ink'}${o.b ? ' b' : ''}${o.m ? ' mono' : ''}" text-anchor="${o.a || 'start'}">${esc(s)}</text>`;
  const C = (x, y, s, o = {}) => T(x, y, s, { a: 'middle', ...o });
  const R = (x, y, w, h, c, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 14}" class="${c}"/>`;
  const L = (x1, y1, x2, y2, c = 'line', w = 8) => `<path d="M${x1} ${y1}L${x2} ${y2}" class="st-${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const arr = (x1, y1, x2, y2, c = 'ink') => {
    const a = Math.atan2(y2 - y1, x2 - x1), p = (d, r) => `${(x2 + r * Math.cos(a + d)).toFixed(1)} ${(y2 + r * Math.sin(a + d)).toFixed(1)}`;
    return `<g class="arrow"><path pathLength="1" d="M${x1} ${y1}L${p(Math.PI, 14)}" class="shaft st-${c}" stroke-width="5" fill="none"/><path d="M${x2} ${y2}L${p(2.6, 22)}L${p(-2.6, 22)}Z" class="tip f-${c}"/></g>`;
  };
  const label = (x, y, w, h, s, c, o, sub) => C(x + w / 2, y + h / 2 + (sub ? 0 : (o.z || 32) * .35), s, { z: o.z || 32, c, m: o.m, b: o.b }) + (sub ? C(x + w / 2, y + h / 2 + 36, sub, { z: 26, c: c === 'white' ? 'white' : 'mut' }) : '');
  const bean = (x, y, w, h, s, c = 'grn', o = {}) => R(x, y, w, h, `f-${c}`) + label(x, y, w, h, s, 'white', o, o.sub);
  const rec = (x, y, w, h, s, c = 'grn', o = {}) => R(x, y, w, h, `recipe st-${c}`, { r: 12 }) + label(x, y, w, h, s, c, o, o.sub);
  const box = (x, y, w, h, s, c = 'grn', o = {}) => R(x, y, w, h, `${o.fill || 'f-paper'} st-${c} sw4${o.dash ? ' dash' : ''}`, { r: 20 }) + T(x + 28, y + 50, s, { z: 30, c, b: 1 });
  const file = (x, y, w, name, lines, o = {}) => {
    const lh = o.lh || 56, h = 80 + lh * lines.length + 14;
    return R(x, y, w, h, 'f-paper st-line sw2') + `<path d="M${x} ${y + 62}V${y + 14}a14 14 0 0 1 14 -14H${x + w - 14}a14 14 0 0 1 14 14V${y + 62}Z" class="f-${o.c || 'mut'}-t"/>` + T(x + 24, y + 42, name, { z: 28, c: o.c || 'ink', b: 1 }) +
      lines.map((l, i) => (o.hi === i ? R(x + 10, y + 76 + i * lh, w - 20, lh - 4, 'f-org-t', { r: 8 }) : '') + T(x + 26, y + 80 + i * lh + lh * .62, l, { z: o.z || 29, m: 1 })).join('');
  };
  const gate = (x, y, h, t, sub, c = 'grn') => R(x - 48, y, 13, h, `f-${c}`, { r: 5 }) + R(x + 35, y, 13, h, `f-${c}`, { r: 5 }) + R(x - 60, y - 18, 120, 22, `f-${c}`, { r: 6 }) + C(x, y - 72, t, { z: 30, c, b: 1 }) + C(x, y - 36, sub, { z: 26, c: 'mut' });
  const tick = (x, y, r = 26) => `<circle cx="${x}" cy="${y}" r="${r}" class="f-grn"/><path d="M${x - r * .42} ${y + r * .05}L${x - r * .1} ${y + r * .36}L${x + r * .45} ${y - r * .34}" class="mark" stroke-width="${r * .24}"/>`;
  const cross = (x, y, r = 26) => `<circle cx="${x}" cy="${y}" r="${r}" class="f-red"/><path d="M${x - r * .36} ${y - r * .36}L${x + r * .36} ${y + r * .36}M${x - r * .36} ${y + r * .36}L${x + r * .36} ${y - r * .36}" class="mark" stroke-width="${r * .24}"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" class="f-${c}"/>`;
  const entry = (y, s, built) => dim(built, rec(150, y, 760, 84, '', 'vlt')) + dim(built, T(180, y + 54, s, { z: 29, m: 1, c: 'vlt' }), T(890, y + 53, 'function', { z: 26, a: 'end', c: 'vlt' })) + on(built, R(150, y, 760, 84, 'f-vlt'), T(180, y + 54, s, { z: 29, m: 1, c: 'white' }), T(890, y + 53, 'built', { z: 26, a: 'end', c: 'white' }));
  const STAGES = ['Environment', 'Hand-over', 'Recipes', 'Post-processors', 'Beans', 'Ready'];
  const road = (y, c2 = 'grn') => L(110, y, 1810, y, 'line', 10) + [[230, 'Constructor'], [560, 'Properties'], [1180, 'Own setup', 'afterPropertiesSet'], [1750, 'In use']].map(([x, s, m]) => dot(x, y, 14, 'ink') + C(x, y - (m ? 104 : 72), s, { b: 1 }) + (m ? C(x, y - 66, m, { z: 26, c: 'mut', m: 1 }) : '')).join('') + gate(860, y - 80, 160, 'Gate 1', 'before init') + gate(1480, y - 80, 160, 'Gate 2', 'after init', c2);
  const ball = (x, y, s, c) => dot(x, y, 42, c) + C(x, y + 10, s, { z: 26, c: 'white', b: 1 });
  // A ball that stops at a different place in each step: stops = x positions for step 1, 2, ...
  const traveller = (stops, y, s, c) => stops.map((x, i) => `<g class="t" data-from="${i + 1}"${i < stops.length - 1 ? ` data-to="${i + 1}"` : ''} style="--dx:${(i ? stops[i - 1] : 60) - x}px">${ball(x, y, s, c)}</g>`).join('');
  const pool = (x, y, w, retryAt) => {
    const plain = R(x + 30, y + 124, w - 60, 170, 'f-paper st-blu sw3') + C(x + w / 2, y + 219, 'DriverDataSource', { z: 30, c: 'blu', m: 1 });
    const retry = R(x + 30, y + 124, w - 60, 170, 'f-org') + C(x + w / 2, y + 170, 'RetryOnAuthFailureDataSource', { z: 28, c: 'white', m: 1 }) + R(x + 80, y + 194, w - 160, 78, 'f-paper') + C(x + w / 2, y + 243, 'DriverDataSource', { z: 28, c: 'blu', m: 1 });
    return R(x, y, w, 324, 'f-blu-t st-blu sw4', { r: 20 }) + T(x + 30, y + 52, 'HikariDataSource', { z: 31, c: 'blu', m: 1, b: 1 }) + T(x + 30, y + 102, 'login step', { z: 27, c: 'mut' }) + plain + (retryAt === 0 ? retry : on(retryAt, retry));
  };
  const badge = (x, y, w, s) => R(x, y, w, 76, 'f-org') + C(x + w / 2, y + 50, s, { c: 'white', b: 1 });

  root.SLIDES = [
    { cover: true, body: [
      T(150, 400, 'How Spring Boot starts', { z: 118, b: 1 }), T(154, 490, 'and where common-vault-starter steps in', { z: 56, c: 'org', b: 1 }),
      R(150, 590, 1130, 110, 'f-paper st-line sw2'), T(190, 659, 'SpringApplication.run(App.class, args);', { z: 42, m: 1 }),
      on(1, L(240, 850, 1690, 850, 'line', 6), STAGES.map((s, i) => dot(240 + i * 290, 850, 18, 'grn') + C(240 + i * 290, 915, s, { z: 30 }))) ] },

    { body: [ L(200, 560, 1720, 560, 'line', 10), dot(640, 560, 28, 'org'), C(640, 480, 'Database password is known', { z: 46, c: 'org', b: 1 }), C(640, 650, 'read from Vault', { z: 34, c: 'mut' }),
      dot(1340, 560, 28, 'grn'), C(1340, 480, 'Application context exists', { z: 46, c: 'grn', b: 1 }), C(1340, 650, 'beans can be built', { z: 34, c: 'mut' }), T(1720, 620, 'time', { z: 28, c: 'mut', a: 'end' }),
      on(1, C(960, 840, 'No context, no beans. So who asked Vault?', { z: 52, b: 1 })) ] },

    { body: [ on(2, box(130, 370, 1660, 470, 'ApplicationContext', 'grn')),
      R(230, 470, 600, 310, 'recipe st-grn', { r: 16 }), T(262, 526, 'Bean definition: a recipe', { z: 34, c: 'grn', b: 1 }), T(262, 600, 'class   HikariDataSource', { z: 29, m: 1 }), T(262, 660, 'needs   settings', { z: 29, m: 1 }), dim(3, T(262, 720, 'url     ${db.url}', { z: 29, m: 1 })), on(3, R(246, 680, 568, 58, 'f-org-t', { r: 8 }), T(262, 720, 'url     jdbc:postgresql', { z: 29, m: 1 })),
      on(1, arr(850, 625, 1070, 625, 'grn'), C(955, 595, 'build', { z: 30, c: 'mut' }), bean(1100, 510, 540, 230, 'Bean: the object', 'grn', { z: 40, b: 1, sub: 'a real pool, ready to use' })),
      on(3, bean(230, 235, 600, 84, 'Bean factory post-processor', 'ink', { z: 34, b: 1 }), arr(530, 324, 530, 460), C(530, 910, 'changes the recipe', { z: 40, b: 1 })),
      on(4, bean(1100, 235, 540, 84, 'Bean post-processor', 'ink', { z: 34, b: 1 }), arr(1370, 324, 1370, 494), R(1084, 494, 572, 262, 'none st-ink sw8', { r: 24 }), C(1370, 910, 'changes the object', { z: 40, b: 1 })) ] },

    { body: [ STAGES.map((s, i) => { const x = 110 + i * 288, d = [['All settings', 'are read'], ['An empty context', 'receives objects', 'built early'], ['Conditions choose', 'bean definitions'], ['The helpers that', 'work on beans', 'line up'], ['Objects are built', 'and connected'], ['Traffic can', 'start']][i];
      return R(x, 330, 262, 400, 'f-paper st-grn sw3', { r: 18 }) + dot(x + 50, 388, 30, 'grn') + C(x + 50, 399, i + 1, { c: 'white', b: 1 }) + T(x + 20, 476, s, { z: 27, b: 1 }) + on(1 + (i >> 1), d.map((l, k) => T(x + 22, 532 + k * 40, l, { z: 26, c: 'mut' }))); }),
      on(4, [0, 2, 3, 4].map((i) => R(124 + i * 288, 650, 234, 58, 'f-org', { r: 10 }) + C(241 + i * 288, 689, 'starter acts', { z: 28, c: 'white', b: 1 })), C(960, 860, 'Our starter steps in at four of the six', { z: 44, c: 'org', b: 1 })) ] },

    { stage: 1, body: [ file(110, 260, 640, 'application.yml', ['spring:', '  config:', '    import: vault://'], { z: 34, lh: 64, hi: 2 }),
      on(1, [['client', 870], ['login', 1190], ['token', 1510]].map(([s, x], i) => rec(x, 270, 270, 110, s, 'vlt', { z: 38 }) + (i < 2 ? arr(x + 276, 325, x + 314, 325, 'vlt') : '')), C(1325, 460, 'Normally, these would be beans', { z: 38 })),
      on(2, R(870, 560, 910, 300, 'none st-mut sw4 dash', { r: 20 }), C(1325, 700, 'ApplicationContext', { z: 46, c: 'mut', b: 1 }), C(1325, 765, 'doesn’t exist yet', { z: 38, c: 'red', b: 1 })) ] },

    { stage: 1, body: [ box(110, 250, 1700, 330, 'Bootstrap registry', 'vlt', { fill: 'f-vlt-t' }), T(420, 300, 'small, temporary, there from the start of run()', { z: 30, c: 'mut' }),
      on(1, dim(2, rec(170, 360, 1580, 110, '', 'vlt')), dim(2, T(210, 427, 'SessionManager', { z: 36, m: 1, c: 'vlt' }), T(1710, 427, 'not built yet', { z: 32, a: 'end', c: 'vlt' })), T(210, 530, 'a type', { z: 30, c: 'mut' }), T(480, 530, '+  a function that can build it', { z: 30, c: 'mut' })),
      on(2, R(170, 360, 1580, 110, 'f-vlt'), T(210, 427, 'SessionManager', { z: 36, m: 1, c: 'white' }), T(1710, 427, 'built once', { z: 32, a: 'end', c: 'white', b: 1 }),
        [[440, 'first asker'], [1120, 'second asker']].map(([x, s]) => bean(x, 740, 360, 100, s, 'ink', { z: 34, b: 1 }) + arr(x + 130, 734, x + 130, 592) + arr(x + 230, 592, x + 230, 734, 'vlt')), C(960, 930, 'both get the same instance', { z: 44, c: 'vlt', b: 1 })) ] },

    { stage: 1, body: [ file(110, 240, 830, 'spring.factories  (Spring Cloud Vault)', ['...ConfigDataLocationResolver=', '  VaultConfigDataLocationResolver'], { c: 'vlt', z: 30 }), file(980, 240, 830, 'spring.factories  (common-vault-starter)', ['...ConfigDataLocationResolver=', '  VaultCredentialLocationResolver'], { c: 'org', z: 30, hi: 1 }),
      on(1, T(110, 580, 'Asked in order', { z: 38, b: 1 }), move(1, -200, 0, R(290, 650, 310, 110, 'f-ink', { r: 55 }), C(445, 717, 'vault://', { z: 38, c: 'white', m: 1 })), arr(612, 705, 672, 705), bean(690, 635, 500, 140, 'our resolver', 'org', { z: 38, b: 1, sub: 'order 0' }), bean(1260, 635, 500, 140, 'Spring Cloud Vault’s', 'vlt', { z: 38, b: 1, sub: 'asked later' }), tick(1190, 640, 32), C(940, 850, 'claims exactly vault://', { z: 38, c: 'org', b: 1 })) ] },

    { stage: 1, body: [ box(110, 240, 780, 660, 'What the import returns', 'vlt'), T(140, 345, 'Built by Spring Cloud Vault', { z: 30, c: 'mut' }), move(0, 0, 160, bean(150, 385, 700, 120, 'DatabaseRole', 'org', { z: 38, m: 1, sub: 'swapped in by our starter' })),
      [['path', 'database/static-creds/app-static'], ['properties', 'username, password'], ['lease mode', 'decided now']].map(([a, b], i) => T(150, 600 + i * 90, a, { z: 28, c: 'mut' }) + T(325, 600 + i * 90, b, { z: 27, m: 1, c: i === 2 ? 'org' : 'ink' })),
      only(1, 2, R(960, 260, 850, 280, 'f-paper st-org sw3', { r: 18 }), T(1000, 325, 'Dynamic role', { z: 38, b: 1 }), T(1770, 325, 'ROTATE', { z: 38, c: 'org', m: 1, b: 1, a: 'end' }), R(1000, 380, 380, 46, 'f-blu', { r: 8 }), T(1018, 413, 'user A', { z: 28, c: 'white', b: 1 }), R(1330, 446, 420, 46, 'f-grn', { r: 8 }), T(1348, 479, 'user B, before A ends', { z: 28, c: 'white', b: 1 })),
      only(2, 2, R(960, 600, 850, 260, 'f-paper st-grn sw3', { r: 18 }), T(1000, 665, 'Static role (this talk)', { z: 38, b: 1 }), T(1770, 665, 'no lease', { z: 38, c: 'grn', b: 1, a: 'end' }), R(1000, 730, 750, 50, 'f-blu', { r: 8 }), T(1018, 765, 'same user, Vault changes the password', { z: 28, c: 'white', b: 1 })),
      on(3, T(960, 320, 'If a bean registered the role later:', { z: 38, b: 1 }), R(960, 370, 850, 130, 'f-vlt-t st-vlt sw3'), T(1000, 448, 'lease 1, from the import', { z: 36, c: 'vlt', b: 1 }), R(960, 540, 850, 130, 'f-red-t st-red sw3'), T(1000, 618, 'lease 2, from the bean', { z: 36, c: 'red', b: 1 }), cross(1750, 605, 32), T(960, 760, 'Two leases for one database', { z: 38, c: 'red', b: 1 })) ] },

    { stage: 1, body: [ fade(3, box(110, 240, 840, 450, 'Bootstrap registry', 'vlt', { fill: 'f-vlt-t' }), entry(320, 'SecretLeaseContainer', 1), entry(438, 'SessionManager', 1), entry(556, 'VaultClient', 1), on(1, arr(530, 406, 530, 436), T(550, 431, 'needs', { z: 26, c: 'mut' }), arr(530, 524, 530, 554), T(550, 549, 'needs', { z: 26, c: 'mut' })),
      R(1370, 240, 440, 450, 'f-vlt', { r: 22 }), C(1590, 320, 'Vault', { z: 54, c: 'white', b: 1 }), `<circle cx="1590" cy="465" r="62" fill="none" class="st-white" stroke-width="12"/>`, R(1505, 465, 170, 130, 'f-white'), dot(1590, 525, 15, 'vlt'),
      on(1, arr(962, 490, 1356, 490, 'vlt'), C(1160, 470, 'log in', { z: 30, c: 'vlt', b: 1 }), arr(1356, 560, 962, 560, 'vlt'), C(1160, 604, 'token', { z: 30, c: 'vlt', b: 1 }))),
      box(110, 740, 1700, 190, 'Environment', 'blu'), on(2, arr(962, 370, 1356, 370), C(1160, 350, 'read the database role', { z: 30 })),
      on(2, move(2, 500, -260, [['spring.datasource.username', 'app_user'], ['spring.datasource.password', '••••••••']].map(([k, v], i) => R(140 + i * 825, 820, 805, 76, 'f-blu') + T(164 + i * 825, 868, k, { z: 28, c: 'white', m: 1 }) + T(921 + i * 825, 868, v, { z: 28, c: 'white', m: 1, b: 1, a: 'end' })))),
      on(3, R(530, 395, 860, 210, 'f-ink sh', { r: 22 }), C(960, 490, 'Still no ApplicationContext', { z: 50, c: 'white', b: 1 }), C(960, 555, 'and the login is already known', { z: 36, c: 'white' })) ] },

    { stage: 2, body: [ fade(2, box(110, 250, 680, 540, 'Bootstrap registry', 'vlt', { fill: 'f-vlt-t' })), box(1110, 250, 700, 540, 'ApplicationContext', 'grn', { fill: 'f-grn-l' }), dim(2, C(1460, 530, 'none of your beans yet', { z: 34, c: 'mut' })),
      only(1, 1, bean(280, 830, 340, 80, 'close(context)', 'ink', { z: 32, m: 1 }), arr(810, 520, 1090, 520, 'org'), C(950, 490, 'closed event', { z: 32, c: 'org', b: 1 })),
      ['VaultClient', 'SessionManager', 'SecretLeaseContainer'].map((s, i) => `<g class="m slow" data-from="2" style="--dx:-1010px;--dy:0px;transition-delay:${i * .18}s">${bean(1150, 350 + i * 135, 620, 100, s, 'vlt', { z: 32, m: 1 })}</g>`),
      only(2, 2, C(960, 875, 'registered as ready-made singletons', { z: 40, b: 1 })), on(3, ['same objects', 'same token', 'no second login'].map((s, i) => tick(420 + i * 430, 865) + T(465 + i * 430, 878, s, { z: 38, b: 1 }))) ] },

    { stage: 2, body: [ T(110, 320, 'A normal bean', { z: 42, c: 'grn', b: 1 }), L(110, 440, 1810, 440, 'line', 10), gate(860, 360, 160, 'Gate 1', 'before init'), gate(1300, 360, 160, 'Gate 2', 'after init'), dot(230, 440, 36, 'grn'),
      on(1, T(110, 660, 'A ready-made singleton', { z: 42, c: 'vlt', b: 1 }), arr(110, 740, 1810, 740, 'vlt'), dot(230, 740, 36, 'vlt'), C(960, 800, 'no gates, no post-processors', { z: 36, c: 'vlt' })),
      on(2, badge(430, 860, 1060, 'So the starter listens to their events')) ] },

    { stage: 3, body: [ bean(110, 240, 860, 96, 'ConfigurationClassPostProcessor', 'grn', { z: 36, m: 1 }), T(110, 385, 'a bean factory post-processor that adds recipes', { z: 30, c: 'mut' }), box(1040, 240, 770, 690, 'Recipes in the context', 'grn', { fill: 'f-grn-l' }),
      on(1, file(110, 430, 860, 'App.java', ['@SpringBootApplication', 'class App { ... }'], { c: 'grn', z: 33 }), move(1, -500, 80, ['OrderService', 'OrderRepository'].map((s, i) => rec(1080, 315 + i * 90, 690, 76, s, 'grn', { z: 30, m: 1 })))),
      on(2, R(110, 690, 860, 96, 'f-grn-t st-grn sw3'), C(540, 749, 'AutoConfigurationImportSelector', { z: 32, m: 1 })), only(2, 2, T(110, 850, 'waits until your own recipes are in', { z: 34, c: 'grn', b: 1 })),
      on(3, T(110, 850, 'reads AutoConfiguration.imports from every jar', { z: 32, c: 'grn', b: 1 }), move(3, -500, 100, [['VaultAutoConfiguration', 'vlt'], ['VaultCredentialAutoConfiguration', 'org'], ['DataSourceAutoConfiguration', 'grn'], ['... many more', 'mut']].map(([s, c], i) => rec(1080, 530 + i * 92, 690, 78, s, c, { z: 30, m: 1 })))) ] },

    { stage: 3, body: [ [[0, 110, 'Before the context', 'META-INF/spring.factories', 'VaultCredentialLocationResolver', 'a helper for the import', 'vlt'], [1, 980, 'Inside the context', 'AutoConfiguration.imports', 'VaultCredentialAutoConfiguration', 'recipes with conditions', 'grn']].map(([n, x, h, f, e, d, c]) => on(n, R(x, 270, 830, 470, `f-paper st-${c} sw4`, { r: 20 }), T(x + 44, 350, h, { z: 48, c, b: 1 }), T(x + 44, 425, f, { z: 33, m: 1 }), L(x + 44, 465, x + 786, 465, 'line', 3), T(x + 44, 535, 'our starter lists', { z: 30, c: 'mut' }), R(x + 40, 562, 750, 80, 'f-org'), C(x + 415, 613, e, { z: 31, c: 'white', m: 1 }), T(x + 44, 700, d, { z: 32 }))),
      on(2, C(960, 860, 'Two moments, so the starter is in both', { z: 48, c: 'org', b: 1 })) ] },

    { stage: 3, body: [ [['@ConditionalOnClass', 'SessionManager is on the classpath', 1], ['@ConditionalOnProperty', 'vault.credential.enabled isn’t false', 1], ['@ConditionalOnProperty', 'spring.cloud.vault.database.enabled', 1], ['@Conditional(Static)', 'static-role: true', 2], ['@ConditionalOnMissingBean', 'the app has none of its own', 3]].map(([a, b, n], i) => { const y = 235 + i * 142; return (n > 1 ? (s) => on(n, s) : (s) => s)(R(110, y, 850, 124, 'f-paper st-line sw2') + T(142, y + 52, a, { z: 30, c: n === 2 ? 'org' : 'grn', m: 1, b: 1 }) + T(142, y + 98, b, { z: 29 })) + (n < 3 ? on(n, tick(905, y + 62, 28)) : ''); }),
      T(1040, 262, 'Recipes in our starter', { z: 34, b: 1 }), ['hikariRetryConfigurer', 'hikariCredentialUpdater', 'vaultDatabaseCredentialBinding', 'staticCredentialRefresher', 'databaseCredentialRotator', 'vaultTokenLifecycleWatcher'].map((s, i) => { const r = rec(1040, 285 + i * 109, 750, 92, s, 'org', { z: 30, m: 1 }); return i < 2 ? fade(3, r) : i === 4 ? fade(2, r) : r; }), on(2, tick(1786, 658), cross(1786, 767)),
      on(3, bean(1080, 296, 670, 178, 'your own credential updater', 'blu', { z: 38, b: 1, sub: 'wins, so our two Hikari recipes are dropped' })) ] },

    { stage: 3, body: [ only(0, 1, box(110, 270, 800, 460, 'VaultAutoConfiguration', 'vlt'), rec(160, 370, 700, 110, 'vaultSessionManager', 'vlt', { z: 34, m: 1 }), T(160, 570, '@ConditionalOnMissingBean', { z: 32, m: 1 }), T(160, 635, 'Is there already a SessionManager?', { z: 34 })),
      only(1, 1, box(1040, 270, 770, 460, 'ApplicationContext', 'grn', { fill: 'f-grn-l' }), bean(1090, 370, 670, 130, 'vaultSessionManager', 'vlt', { z: 34, m: 1, sub: 'handed over in stage two' }), arr(922, 610, 1080, 480), cross(860, 425, 34), T(1090, 620, 'Yes, so no second one', { z: 38, c: 'grn', b: 1 })),
      on(2, [['VaultAutoConfiguration', 'first', 'vlt'], ['VaultCredentialAutoConfiguration', 'our starter', 'org'], ['DataSourceAutoConfiguration', 'later', 'grn']].map(([s, d, c], i) => rec([110, 640, 1330][i], 410, [470, 630, 480][i], 160, s, c, { z: 28, m: 1, sub: d })), arr(586, 490, 632, 490), arr(1276, 490, 1322, 490), C(960, 720, '@AutoConfiguration(after = Vault..., before = DataSource...)', { z: 34, m: 1 })) ] },

    { stage: 4, body: [ T(110, 245, 'Recipes', { z: 36, c: 'grn', b: 1 }), [['orderService', 'grn'], ['settings binder', 'grn', 1], ['dataSource', 'grn'], ['credentialBinding', 'org'], ['orderRepository', 'grn'], ['credentialUpdater', 'org'], ['retryConfigurer', 'org', 1], ['refresher', 'org'], ['other processors', 'mut', 1], ['tokenWatcher', 'org']].map(([s, c, p], i) => { const r = rec(110 + (i % 5) * 344, 270 + (i > 4) * 110, 324, 90, s, c, { z: 28, m: 1 }); return p ? dim(1, r) : r; }),
      on(1, T(110, 575, 'Built first, standing in line', { z: 36, b: 1 }), move(1, 0, -200, [['settings binder', 'grn'], ['HikariRetryConfigurer', 'org'], ['other processors', 'mut']].map(([s, c], i) => bean(110 + i * 590, 620, 520, 120, s, c, { z: 34, m: 1 })))),
      on(2, arr(638, 680, 692, 680), arr(1228, 680, 1282, 680), ['1  PriorityOrdered', '2  Ordered', '3  the rest'].map((s, i) => C(370 + i * 590, 800, s, { z: 36, b: 1 })), badge(640, 850, 640, 'our starter adds this one')) ] },

    { stage: 5, body: [ road(480), traveller([560, 860, 1180, 1480], 480, 'bean', 'grn'),
      [[1, 110, 230, 'Object created', ['Dependencies are passed in,', 'then the other properties are set.']], [2, 430, 860, 'postProcessBeforeInitialization', ['Settings from application.yml are copied', 'into @ConfigurationProperties beans.']], [3, 750, 1180, 'afterPropertiesSet', ['Everything the bean depends on is ready,', 'so it can start its own work.']], [4, 950, 1480, 'postProcessAfterInitialization', ['A bean can be wrapped here. @Transactional:', 'the context keeps a proxy around your object.']]].map(([n, x, ax, h, l]) => only(n, n, arr(ax, 650, ax, 578, 'grn'), R(x, 655, 860, 240, 'f-paper st-grn sw4', { r: 18 }), T(x + 40, 725, h, { z: 38, c: 'grn', b: 1 }), l.map((s, k) => T(x + 40, 790 + k * 50, s, { z: 32 })))),
      on(4, `<circle cx="1480" cy="480" r="62" fill="none" class="st-vlt" stroke-width="8"/>`) ] },

    { stage: 5, body: [ [['Change the recipe', 'Bean factory post-processor', 'fill in ${...} placeholders'], ['Change the object', 'Bean post-processor', 'copy settings into it'], ['Replace it with a wrapper', 'Bean post-processor, gate 2', '@Transactional proxy']].map(([a, b, c], i) => { const x = 110 + i * 580, m = x + 270; return on(i, R(x, 290, 540, 530, `f-paper st-${i === 2 ? 'vlt' : 'grn'} sw4`, { r: 20 }), i === 0 ? R(m - 100, 350, 200, 140, 'recipe st-grn sw5', { r: 12 }) + L(m - 60, 400, m + 60, 400, 'org', 9) + L(m - 60, 440, m + 20, 440, 'grn', 7) : i === 1 ? dot(m, 420, 68, 'grn') + dot(m + 26, 400, 20, 'org') : `<circle cx="${m}" cy="420" r="78" class="f-vlt-t st-vlt" stroke-width="7"/>` + dot(m, 420, 42, 'grn'), C(m, 595, a, { z: 40, b: 1 }), C(m, 670, b, { z: 31, c: 'mut' }), C(m, 745, c, { z: 31 })); }) ] },

    { stage: 5, body: [ road(440, 'org'), only(1, 1, ball(560, 440, 'pool', 'blu')), `<g class="t" data-from="2" style="--dx:-920px">${ball(1480, 440, 'pool', 'blu')}</g>`, bean(110, 640, 470, 130, 'credential updater', 'org', { z: 36, b: 1, sub: 'needs the DataSource' }), arr(590, 705, 700, 705, 'org'), dim(1, rec(720, 640, 470, 130, 'dataSource', 'blu', { z: 34, m: 1, sub: 'recipe' })),
      on(1, pool(720, 590, 640, 2)), only(1, 1, R(1470, 620, 340, 250, 'f-blu'), C(1640, 675, 'Environment', { z: 34, c: 'white', b: 1 }), T(1505, 740, 'app_user', { z: 32, c: 'white', m: 1 }), T(1505, 790, '••••••••', { z: 32, c: 'white', m: 1 }), T(1505, 842, 'from Vault', { z: 28, c: 'white' }), arr(1462, 745, 1374, 745, 'blu')),
      only(2, 2, bean(1430, 640, 380, 150, 'our post-processor', 'org', { z: 33, b: 1, sub: '“this is the pool”' }), arr(1424, 715, 1374, 740, 'org')), on(3, T(1420, 690, 'Same object,', { z: 38, c: 'blu', b: 1 }), T(1420, 740, 'one new part inside', { z: 38, c: 'blu', b: 1 }), T(1420, 820, 'Done before the first', { z: 32 }), T(1420, 862, 'connection opens', { z: 32 })) ] },

    { stage: 5, body: [ bean(110, 440, 340, 170, 'pool', 'blu', { z: 44, b: 1, sub: 'needs a connection' }), arr(460, 525, 600, 525), bean(620, 440, 450, 170, 'retry wrapper', 'org', { z: 42, b: 1, sub: 'around the login step' }), bean(1400, 290, 410, 170, 'PostgreSQL', 'blu', { z: 42, b: 1 }), arr(1080, 470, 1385, 345, 'red'), T(1090, 370, 'old password', { z: 32, c: 'red', b: 1 }), cross(1400, 290, 34), T(1450, 262, 'refused: SQLSTATE 28...', { z: 28, c: 'red', b: 1 }),
      on(1, bean(1400, 660, 410, 170, 'Vault', 'vlt', { z: 42, b: 1, sub: 'through the refresher' }), arr(1080, 570, 1385, 705, 'vlt'), T(1240, 600, 'current password?', { z: 28, c: 'vlt', b: 1 }), arr(1385, 780, 1010, 620, 'vlt'), T(990, 745, 'new password', { z: 28, c: 'vlt', b: 1 }), arr(1080, 515, 1385, 425, 'grn'), T(1225, 520, 'once more', { z: 30, c: 'grn', b: 1 }), tick(1810, 455, 34)),
      on(2, ['one retry', 'only logins, never SQL'].map((s, i) => tick(150 + i * 300, 880) + T(195 + i * 300, 893, s, { z: 36, b: 1 }))) ] },

    { stage: 5, body: [ [['dataSource', 'the pool', 'blu', 0], ['updater', 'can change the pool', 'org', 0], ['binding', 'holds the current login', 'org', 0], ['refresher', 'keeps it current', 'org', 2]].map(([s, d, c, n], i) => { const x = 110 + i * 437, b = bean(x, 240, 389, 140, s, c, { z: 38, b: 1, sub: d }); return (n ? dim(n, rec(x, 240, 389, 140, s, c, { z: 38, sub: d })) + on(n, b) : b) + (i ? arr(x - 4, 310, x - 44, 310) : ''); }),
      only(1, 1, pool(110, 460, 580, 0), arr(990, 620, 706, 620, 'org'), C(848, 596, 'apply', { z: 32, c: 'org', b: 1 }), R(1000, 480, 430, 270, 'f-paper st-org sw4'), T(1035, 540, 'constructor', { z: 32, c: 'org', m: 1, b: 1 }), T(1035, 605, 'app_user', { z: 32, m: 1 }), T(1035, 655, '••••••••', { z: 32, m: 1 }), T(1035, 715, 'from the environment', { z: 29, c: 'mut' }), R(110, 840, 1700, 90, 'f-red-t st-red sw3'), C(960, 897, 'Something missing? The app stops here, at startup.', { z: 38, c: 'red', b: 1 })),
      only(2, 2, bean(160, 540, 420, 180, 'Vault', 'vlt', { z: 46, b: 1 }), bean(1320, 540, 440, 180, 'refresher', 'org', { z: 42, b: 1, sub: 'afterPropertiesSet' }), arr(1310, 590, 595, 590, 'vlt'), C(950, 565, 'read once', { z: 34, c: 'vlt', b: 1 }), arr(595, 670, 1305, 670, 'vlt'), C(950, 725, 'login, and seconds until the next change', { z: 31, c: 'vlt' }), `<circle cx="1540" cy="850" r="68" class="f-paper st-org" stroke-width="8"/><path d="M1540 850V806" class="st-org spin" stroke-width="8" stroke-linecap="round"/>`, T(1440, 862, 'timer', { z: 38, c: 'org', b: 1, a: 'end' })),
      on(3, L(110, 650, 960, 650, 'line', 10), gate(620, 570, 160, 'Gate 2', 'after init', 'org'), `<g class="t" data-from="3" style="--dx:-600px">${ball(850, 650, 'refr.', 'org')}</g>`, badge(360, 830, 520, '“I’ll remember this one”'), pool(1170, 450, 640, 0), arr(890, 868, 1480, 868, 'org'), arr(1490, 868, 1490, 786, 'org'), T(1520, 880, 'knows who to ask', { z: 32, c: 'org', b: 1 })) ] },

    { stage: 5, body: [ ['dataSource', 'credentialUpdater', 'credentialBinding', 'refresher', 'orderService', 'orderRepository'].map((s, i) => bean(110 + (i % 3) * 577, 250 + (i > 2) * 125, 546, 104, s, i ? (i < 4 ? 'org' : 'grn') : 'blu', { z: 34, m: 1 })), C(960, 580, 'afterSingletonsInstantiated()', { z: 46, c: 'grn', m: 1, b: 1 }),
      on(1, bean(180, 670, 580, 160, 'token watcher', 'org', { z: 44, b: 1, sub: 'waited for this moment' }), bean(1160, 670, 580, 160, 'SessionManager', 'vlt', { z: 40, m: 1 }), arr(775, 720, 1145, 720, 'org'), C(960, 697, 'subscribe', { z: 32, c: 'org', b: 1 }), arr(1145, 785, 775, 785, 'vlt'), C(960, 830, 'login events', { z: 32, c: 'vlt', b: 1 }), tick(780, 925, 28), T(826, 938, 'The app is ready', { z: 42, b: 1 })) ] },

    { stage: 6, body: [ R(110, 290, 440, 220, 'f-vlt'), C(330, 370, 'Vault', { z: 46, c: 'white', b: 1 }), C(330, 445, 'password 2', { z: 38, c: 'white', m: 1, b: 1 }), R(750, 290, 440, 220, 'f-org'), C(970, 370, 'refresher', { z: 46, c: 'white', b: 1 }), dim(1, C(970, 440, 'timer running', { z: 34, c: 'white' })), on(1, C(970, 440, 'timer fires', { z: 34, c: 'white' }), arr(740, 370, 565, 370), C(652, 345, 'read', { z: 30 }), arr(565, 440, 740, 440, 'vlt'), C(652, 485, 'new', { z: 30, c: 'vlt' })),
      R(1390, 290, 420, 600, 'f-blu-t st-blu sw4', { r: 20 }), C(1600, 350, 'running pool', { z: 38, c: 'blu', b: 1 }), [0, 1, 2, 3, 4].map((i) => R(1430, 385 + i * 96, 340, 74, 'f-mut', { r: 10 }) + dim(2, C(1600, 434 + i * 96, 'password 1', { z: 30, c: 'white', m: 1 })) + `<g class="s" data-from="2" style="transition-delay:${i * .15}s">${R(1430, 385 + i * 96, 340, 74, 'f-grn', { r: 10 }) + C(1600, 434 + i * 96, 'password 2', { z: 30, c: 'white', m: 1 })}</g>`),
      on(2, arr(1200, 400, 1376, 400, 'org'), C(1288, 370, 'switch', { z: 32, c: 'org', b: 1 }), R(110, 670, 1080, 150, 'f-grn', { r: 18 }), C(650, 765, 'No restart. No redeploy.', { z: 58, c: 'white', b: 1 })) ] },

    { body: [ L(220, 430, 1730, 430, 'grn', 10), STAGES.map((s, i) => dot(220 + i * 302, 430, 34, [0, 2, 3, 4].includes(i) ? 'org' : 'grn') + C(220 + i * 302, 442, i + 1, { z: 34, c: 'white', b: 1 }) + C(220 + i * 302, 365, s, { z: 32, b: 1 })),
      [[0, 0, 0, 'Resolver', 'sets the lease mode', 'org'], [0, 0, 1, 'Registry', 'holds Vault’s objects', 'vlt'], [1, 2, 0, 'Conditions', 'keep what’s needed', 'org'], [2, 3, 0, 'Post-processor', 'adds the retry', 'org'], [2, 4, 0, 'Refresher', 'sets its timer', 'org'], [2, 4, 1, 'Token watcher', 'starts to listen', 'org']].map(([n, i, r, a, b, c]) => on(n, bean(75 + i * 302, 510 + r * 160, 290, 140, a, c, { z: 32, b: 1, sub: b }))),
      on(3, C(960, 920, 'Each part acts when what it needs is ready', { z: 54, b: 1 })) ] },

    { cover: true, body: [ T(150, 470, 'Thank you', { z: 150, b: 1 }), T(156, 580, 'Questions?', { z: 64, c: 'grn', b: 1 }), T(156, 760, 'The password changes. The app keeps running.', { z: 46, c: 'org', b: 1 }) ] },
  ];
  root.STAGES = STAGES;
  root.slideSVG = (i, title) => {
    const s = root.SLIDES[i];
    const rail = s.cover ? '' : STAGES.map((n, k) => R(110 + k * 286, 40, 270, 10, s.stage > k + 1 ? 'f-grn' : s.stage === k + 1 ? 'f-org' : 'f-line', { r: 5 }) + T(110 + k * 286, 86, `${k + 1}  ${n}`, { z: 26, b: s.stage === k + 1, c: s.stage === k + 1 ? 'ink' : 'mut' })).join('');
    return `<svg viewBox="0 0 1920 1080" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg">${rail}${s.cover ? '' : T(110, 180, title, { z: 58, b: 1 })}${j(s.body)}${T(1810, 1040, i + 1, { z: 26, c: 'mut', a: 'end' })}</svg>`;
  };
  root.maxStep = (i) => Math.max(0, ...[...root.slideSVG(i, '').matchAll(/data-from="(\d+)"/g)].map((m) => +m[1]));
})(globalThis);
