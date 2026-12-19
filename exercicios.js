// Ilustrações animadas (boneco de perfil, olhando para a direita) e instruções de cada exercício.
// Cada pose: h = quadril, s = ombro, w/w2 = mãos, f/f2 = pés, eb/kb = para onde dobra o cotovelo/joelho: f frente, b trás, u cima, d baixo.
// O chão fica em y = 125. Comprimentos: tronco 42, coxa 30, canela 30, braço 22, antebraço 22.
(function () {
  const C = { ua: 22, fa: 22, th: 30, sh: 30 };
  const F = 125;

  // ---------- objetos de cena ----------
  const P = {
    parede: x => `<rect x="${x}" y="0" width="8" height="${F}" class="obj"/>`,
    mesa: (x1, x2, y) => `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="6" rx="2" class="obj"/><rect x="${x1 + 4}" y="${y}" width="5" height="${F - y}" class="obj"/><rect x="${x2 - 9}" y="${y}" width="5" height="${F - y}" class="obj"/>`,
    cadeira: (x, enc) => { // x = canto esquerdo do assento; enc = encosto à esquerda (1) ou direita (-1)
      const bx = enc === -1 ? x + 36 : x;
      return `<rect x="${x}" y="88" width="40" height="5" rx="2" class="obj"/><rect x="${x + 2}" y="88" width="4" height="${F - 88}" class="obj"/><rect x="${x + 34}" y="88" width="4" height="${F - 88}" class="obj"/><rect x="${bx}" y="50" width="4" height="40" rx="2" class="obj"/>`;
    },
    sofa: x => `<rect x="${x}" y="84" width="52" height="${F - 84}" rx="6" class="obj"/><rect x="${x}" y="50" width="16" height="${F - 50}" rx="6" class="obj"/>`,
    caixa: (x1, x2, y) => `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="${F - y}" rx="3" class="obj"/>`,
    barra: (x1, x2, y) => `<rect x="${x1}" y="${y - 2}" width="${x2 - x1}" height="4" rx="2" class="obj"/><rect x="${x1}" y="-20" width="4" height="${y + 20}" class="obj"/><rect x="${x2 - 4}" y="-20" width="4" height="${y + 20}" class="obj"/>`,
    banco: (x1, x2, y) => `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="8" rx="3" class="obj"/><rect x="${x1 + 8}" y="${y}" width="6" height="${F - y}" class="obj"/><rect x="${x2 - 14}" y="${y}" width="6" height="${F - y}" class="obj"/>`,
    estaca: x => `<rect x="${x - 2}" y="54" width="5" height="${F - 54}" class="obj"/><circle cx="${x}" cy="52" r="5" class="obj"/>`,
    porta: x => `<rect x="${x}" y="-20" width="10" height="${F + 20}" class="obj"/><circle cx="${x}" cy="78" r="3" class="obj"/>`
  };

  // ---------- geometria ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len = v => Math.hypot(v[0], v[1]);
  function ik(a, t, l1, l2, side) { // junta do meio entre a e t
    let d = sub(t, a), D = len(d);
    if (D < 1e-6) return [a[0], a[1] + l1];
    if (D >= l1 + l2) { const u = [d[0] / D, d[1] / D]; return [a[0] + u[0] * l1, a[1] + u[1] * l1]; }
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const u = [d[0] / D, d[1] / D];
    const c = sg => [a[0] + u[0] * x - u[1] * sg * h, a[1] + u[1] * x + u[0] * sg * h];
    const A = c(1), B = c(-1);
    const sc = { f: q => q[0], b: q => -q[0], d: q => q[1], u: q => -q[1] }[side] || (q => q[0]);
    return sc(A) >= sc(B) ? A : B;
  }
  function reach(a, t, l) { // ponta real (se o alvo estiver longe demais, estica na direção)
    const d = sub(t, a), D = len(d);
    return D <= l ? t : [a[0] + d[0] / D * l, a[1] + d[1] / D * l];
  }
  function esqueleto(p) {
    const h = p.h, s = p.s, ts = sub(s, h), tl = len(ts) || 1;
    const head = [s[0] + ts[0] / tl * 13 + (p.hd || [0, 0])[0], s[1] + ts[1] / tl * 13 + (p.hd || [0, 0])[1]];
    const out = { head, s, h, segs: [] };
    out.maos = [];
    const arm = (w, side) => { const W = reach(s, w, C.ua + C.fa - 0.01); const e = ik(s, W, C.ua, C.fa, side); out.maos.push(W); return [[s, e], [e, W]]; };
    const leg = (f, side) => { const Ft = reach(h, f, C.th + C.sh - 0.01); const k = ik(h, Ft, C.th, C.sh, side); return [[h, k], [k, Ft]]; };
    out.back = [];
    if (p.w2) out.back.push(...arm(p.w2, p.eb2 || p.eb || 'd'));
    if (p.f2) out.back.push(...leg(p.f2, p.kb2 || p.kb || 'f'));
    out.segs.push([h, s]);
    out.segs.push(...leg(p.f, p.kb || 'f'));
    out.segs.push(...arm(p.w, p.eb || 'd'));
    out.extra = (p.x || []).map(l => [[l[0], l[1]], [l[2], l[3]]]);
    return out;
  }
  const r1 = n => Math.round(n * 10) / 10;
  function linha(a, b, cls, dur) { // a e b: [[x1,y1],[x2,y2]] em cada pose
    const v = (i, j) => r1(a[i][j]) + ';' + r1(b[i][j]) + ';' + r1(a[i][j]);
    const an = (k, i, j) => `<animate attributeName="${k}" values="${v(i, j)}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
    return `<line class="${cls}" x1="${r1(a[0][0])}" y1="${r1(a[0][1])}" x2="${r1(a[1][0])}" y2="${r1(a[1][1])}">${an('x1', 0, 0)}${an('y1', 0, 1)}${an('x2', 1, 0)}${an('y2', 1, 1)}</line>`;
  }
  function figura(ex, cls) {
    const A = esqueleto(ex.a), B = esqueleto(ex.b || ex.a), d = ex.dur || 3;
    const hv = (i) => r1(A.head[i]) + ';' + r1(B.head[i]) + ';' + r1(A.head[i]);
    const anh = k => `<animate attributeName="c${k}" values="${hv(k === 'x' ? 0 : 1)}" dur="${d}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
    let g = `<svg viewBox="0 -24 240 156" class="${cls || 'fig'}" role="img" aria-label="Animação: ${ex.n}">`;
    g += `<rect x="0" y="${F}" width="240" height="8" class="chao"/>`;
    g += (ex.cena || '');
    A.extra.forEach((l, i) => { g += linha(l, B.extra[i], 'elas', d) });
    A.back.forEach((l, i) => { g += linha(l, B.back[i], 'tras', d) });
    A.segs.forEach((l, i) => { g += linha(l, B.segs[i], 'corpo', d) });
    g += `<circle r="9" class="cab" cx="${r1(A.head[0])}" cy="${r1(A.head[1])}">${anh('x')}${anh('y')}</circle>`;
    if (ex.hal) A.maos.slice(-1).forEach((m) => { const n = B.maos[B.maos.length - 1]; g += linha([[m[0] - 8, m[1]], [m[0] + 8, m[1]]], [[n[0] - 8, n[1]], [n[0] + 8, n[1]]], 'hal', d) });
    if (ex.fecha) g += `<line class="olho" x1="${r1(A.head[0]) + 2}" y1="${r1(A.head[1]) - 1}" x2="${r1(A.head[0]) + 7}" y2="${r1(A.head[1]) - 1}"/>`;
    return g + '</svg>';
  }

  // ---------- exercícios ----------
  const X = {
    // EMPURRAR
    p0: { cena: P.parede(178), a: { h: [125, 71], s: [143, 33], w: [178, 36], f: [100, F], eb: 'd' }, b: { h: [134, 76], s: [158, 42], w: [178, 38], f: [100, F], eb: 'd' },
      passos: ['Fique de frente para a parede, a um braço de distância, pés na largura do quadril.', 'Apoie as mãos na parede na altura do peito, um pouco mais abertas que os ombros.', 'Dobre os cotovelos e leve o peito em direção à parede, com o corpo reto da cabeça aos pés.', 'Empurre a parede até esticar os braços.'],
      cuidado: 'Não deixe o quadril ir para a frente nem os ombros subirem para perto das orelhas.' },
    p1: { cena: P.mesa(160, 232, 85), a: { h: [109, 91], s: [143, 67], w: [168, 85], f: [60, F], eb: 'd' }, b: { h: [116, 101], s: [152, 84], w: [168, 85], f: [60, F], eb: 'd' },
      passos: ['Use uma mesa, bancada ou pia firme que não deslize.', 'Mãos na borda, um pouco mais abertas que os ombros; pés para trás até o corpo ficar reto e inclinado.', 'Desça o peito até perto da borda, cotovelos apontando para trás (cerca de 45° do corpo).', 'Empurre de volta até esticar os braços.'],
      cuidado: 'Barriga firme: o quadril não pode cair nem ficar empinado.' },
    p2: { a: { h: [115, 105], s: [151, 84], w: [153, F], f: [70, 110], eb: 'u', kb: 'd' }, b: { h: [120, 114], s: [160, 106], w: [153, F], f: [70, 110], eb: 'u', kb: 'd' },
      passos: ['Apoie os joelhos no chão (use uma toalha dobrada) e as mãos abaixo dos ombros.', 'Alinhe cabeça, tronco e quadril numa linha reta até os joelhos.', 'Desça o peito até quase tocar o chão, cotovelos a 45° do corpo.', 'Empurre o chão até esticar os braços.'],
      cuidado: 'Não dobre o quadril para trás; o corpo desce inteiro, como uma tábua.' },
    p3: { a: { h: [113, 99], s: [150, 81], w: [151, F], f: [56, F], eb: 'u' }, b: { h: [114, 115], s: [153, 108], w: [149, F], f: [54, F], eb: 'u' },
      passos: ['Mãos no chão um pouco mais abertas que os ombros, pernas esticadas, apoio na ponta dos pés.', 'Corpo reto da cabeça aos calcanhares, barriga e glúteos contraídos.', 'Desça até o peito ficar a um palmo do chão, cotovelos a 45°.', 'Empurre o chão até esticar os braços.'],
      cuidado: 'Se o quadril cair ou a lombar doer, volte para a flexão de joelhos.' },
    p4: { cena: P.caixa(30, 72, 95), a: { h: [111, 88], s: [150, 81], w: [151, F], f: [62, 95], eb: 'u' }, b: { h: [113, 104], s: [153, 108], w: [149, F], f: [62, 95], eb: 'u' },
      passos: ['Apoie os pés num degrau, sofá baixo ou cadeira firme, e as mãos no chão.', 'Corpo reto e firme, mãos abaixo dos ombros.', 'Desça o peito até perto do chão, sem deixar a lombar afundar.', 'Empurre até esticar os braços.'],
      cuidado: 'Quanto mais alto o apoio dos pés, mais difícil; comece baixo.' },
    p5: { a: { h: [113, 99], s: [150, 81], w: [151, F], w2: [192, F], f: [58, F], eb: 'u', eb2: 'u' }, b: { h: [111, 114], s: [148, 108], w: [151, F], w2: [192, F], f: [58, F], eb: 'u', eb2: 'u' },
      passos: ['Posição de flexão com as mãos bem afastadas, bem mais abertas que os ombros.', 'Desça levando o corpo para o lado de um dos braços, que dobra.', 'O outro braço fica quase esticado, só como apoio.', 'Suba e repita para o outro lado.'],
      cuidado: 'Só faça quando já tiver 12 flexões completas com facilidade.' },

    // PUXAR
    r0: { cena: P.porta(205), a: { h: [155, 69], s: [140, 30], w: [183, 58], f: [176, F], eb: 'd', x: [[205, 78, 183, 58]] }, b: { h: [165, 67], s: [158, 26], w: [176, 46], f: [176, F], eb: 'd', x: [[205, 78, 176, 46]] },
      passos: ['Dê um nó numa toalha grossa, passe o nó para o outro lado da porta e feche a porta (abrindo para o lado oposto a você).', 'Segure as pontas, pés perto da porta, e incline o corpo para trás com os braços esticados.', 'Puxe o peito em direção às mãos, levando os cotovelos para trás e juntando as escápulas.', 'Volte devagar até esticar os braços.'],
      cuidado: 'Confira se a porta está bem fechada e travada. Quanto mais perto os pés da porta, mais difícil.' },
    r1: { cena: P.mesa(10, 118, 68), a: { h: [150, 112], s: [110, 115], w: [114, 71], f: [186, F], eb: 'd', kb: 'u' }, b: { h: [146, 100], s: [106, 88], w: [114, 71], f: [186, F], eb: 'd', kb: 'u' },
      passos: ['Use uma mesa bem firme e pesada. Deite de costas embaixo dela, com o peito abaixo da borda.', 'Segure a borda com as mãos na largura dos ombros e dobre os joelhos, pés no chão.', 'Puxe o peito até a borda, mantendo o corpo reto dos ombros aos joelhos.', 'Desça devagar até esticar os braços.'],
      cuidado: 'Teste antes se a mesa não vira. Nunca use mesa leve ou de vidro.' },
    r2: { cena: P.mesa(10, 118, 68), a: { h: [152, 117], s: [110, 115], w: [114, 71], f: [228, F], eb: 'd', kb: 'u' }, b: { h: [146, 101], s: [106, 88], w: [114, 71], f: [228, F], eb: 'd', kb: 'u' },
      passos: ['Mesma posição da remada sob a mesa, mas com as pernas esticadas e apoio nos calcanhares.', 'Corpo inteiro reto, como uma tábua.', 'Puxe o peito até a borda da mesa.', 'Desça devagar.'],
      cuidado: 'Mesa firme e pesada é obrigatório. Se o quadril cair, volte para joelhos dobrados.' },
    r3: { cena: P.barra(95, 165, 8), dur: 4, a: { h: [130, 70], s: [130, 28], w: [137, 8], f: [112, 104], eb: 'f', kb: 'b' }, b: { h: [130, 94], s: [130, 52], w: [137, 8], f: [112, 124], eb: 'f', kb: 'b' },
      passos: ['Suba numa cadeira e comece com o queixo acima da barra, segurando com as palmas para a frente.', 'Tire os pés da cadeira.', 'Desça o mais devagar que conseguir (3 a 5 segundos) até esticar os braços.', 'Volte para cima com a ajuda da cadeira e repita.'],
      cuidado: 'Instale a barra de porta conforme o fabricante e teste o peso antes.' },
    r4: { cena: P.barra(95, 165, 8), a: { h: [130, 94], s: [130, 52], w: [137, 8], f: [112, 124], eb: 'f', kb: 'b', x: [[130, 8, 112, 124]] }, b: { h: [130, 70], s: [130, 28], w: [137, 8], f: [112, 104], eb: 'f', kb: 'b', x: [[130, 8, 112, 104]] },
      passos: ['Prenda um elástico de resistência na barra e apoie um pé (ou joelho) dentro da alça.', 'Segure a barra com as palmas para a frente, braços esticados.', 'Puxe até o queixo passar a barra, levando os cotovelos para baixo e para trás.', 'Desça devagar até esticar os braços.'],
      cuidado: 'Use elásticos mais finos conforme ficar mais forte.' },
    r5: { cena: P.barra(95, 165, 8), a: { h: [130, 94], s: [130, 52], w: [137, 8], f: [112, 124], eb: 'f', kb: 'b' }, b: { h: [130, 70], s: [130, 28], w: [137, 8], f: [112, 104], eb: 'f', kb: 'b' },
      passos: ['Pendure-se na barra com as palmas para a frente, mãos um pouco mais abertas que os ombros.', 'Contraia a barriga e puxe as escápulas para baixo.', 'Puxe até o queixo passar a barra.', 'Desça controlando até esticar os braços.'],
      cuidado: 'Sem balanço: se precisar balançar, volte para a barra assistida.' },

    // AGACHAR
    s0: { cena: P.cadeira(62, 1), a: { h: [96, 86], s: [112, 47], w: [126, 64], f: [128, F], eb: 'd', kb: 'u' }, b: { h: [122, 65], s: [125, 23], w: [140, 44], f: [128, F], eb: 'd', kb: 'u' },
      passos: ['Sente na ponta de uma cadeira firme encostada na parede, pés no chão afastados na largura do quadril.', 'Cruze os braços no peito (ou use as mãos nas coxas no começo).', 'Incline o tronco para a frente e levante empurrando o chão com os pés.', 'Sente de novo devagar, sem desabar.'],
      cuidado: 'Os joelhos apontam na direção dos pés, sem cair para dentro.' },
    s1: { a: { h: [121, 66], s: [122, 24], w: [126, 70], f: [126, F], eb: 'd', kb: 'f' }, b: { h: [100, 96], s: [122, 59], w: [164, 60], f: [126, F], eb: 'd', kb: 'f' },
      passos: ['Pés na largura dos ombros, pontas levemente para fora.', 'Leve o quadril para trás e para baixo, como se fosse sentar, braços à frente.', 'Desça até onde conseguir com os calcanhares no chão e a coluna reta.', 'Suba empurrando o chão.'],
      cuidado: 'Joelhos na direção dos pés; com dor no joelho, desça só até onde não doer.' },
    s2: { a: { h: [120, 68], s: [120, 26], w: [128, 72], f: [152, F], f2: [88, 123], eb: 'd', kb: 'f', kb2: 'd' }, b: { h: [120, 95], s: [121, 53], w: [128, 98], f: [152, F], f2: [88, 123], eb: 'd', kb: 'f', kb2: 'd' },
      passos: ['Dê um passo largo, um pé à frente e outro atrás, apoiado na ponta.', 'Tronco reto, mãos na cintura (ou segurando numa cadeira).', 'Desça dobrando os dois joelhos até o de trás chegar perto do chão.', 'Suba empurrando com a perna da frente. Faça todas de um lado e depois troque.'],
      cuidado: 'O joelho da frente fica acima do pé, sem passar muito à frente dos dedos.' },
    s3: { cena: P.cadeira(30, 1), a: { h: [124, 68], s: [126, 26], w: [132, 72], f: [156, F], f2: [70, 87], eb: 'd', kb: 'f', kb2: 'd' }, b: { h: [120, 96], s: [126, 55], w: [132, 100], f: [156, F], f2: [70, 87], eb: 'd', kb: 'f', kb2: 'd' },
      passos: ['De costas para uma cadeira firme, apoie o peito de um pé no assento.', 'Pé da frente afastado o suficiente para o joelho não passar muito dos dedos.', 'Desça dobrando o joelho da frente até a coxa ficar quase paralela ao chão.', 'Suba empurrando com a perna da frente. Depois troque de lado.'],
      cuidado: 'Comece segurando numa parede para equilíbrio.' },
    s4: { cena: P.cadeira(172, -1), a: { h: [118, 66], s: [122, 24], w: [176, 56], f: [120, F], f2: [146, 118], eb: 'd', kb: 'f', kb2: 'u' }, b: { h: [97, 100], s: [125, 64], w: [176, 56], f: [120, F], f2: [156, 96], eb: 'd', kb: 'f', kb2: 'u' },
      passos: ['De frente para uma cadeira pesada, segure o encosto com as duas mãos.', 'Apoie o peso numa perna e estique a outra à frente.', 'Desça devagar o quanto conseguir, usando os braços como ajuda.', 'Suba usando o mínimo de ajuda dos braços. Depois troque de perna.'],
      cuidado: 'Exercício avançado: só depois de dominar o agachamento búlgaro.' },

    // QUADRIL
    h0: { a: { h: [104, 119], s: [62, 118], w: [100, 123], f: [138, F], eb: 'd', kb: 'u' }, b: { h: [106, 94], s: [66, 116], w: [100, 123], f: [138, F], eb: 'd', kb: 'u' },
      passos: ['Deite de costas, joelhos dobrados, pés no chão na largura do quadril, braços ao lado do corpo.', 'Contraia os glúteos e suba o quadril até alinhar ombros, quadril e joelhos.', 'Segure 1 segundo no alto.', 'Desça devagar.'],
      cuidado: 'Suba com os glúteos, não arqueando a lombar.' },
    h1: { dur: 5, a: { h: [104, 119], s: [62, 118], w: [100, 123], f: [138, F], eb: 'd', kb: 'u' }, b: { h: [106, 94], s: [66, 116], w: [100, 123], f: [138, F], eb: 'd', kb: 'u' },
      passos: ['Mesma posição da ponte de glúteo.', 'Suba o quadril contraindo bem os glúteos.', 'Segure 3 segundos parado no alto.', 'Desça devagar e repita.'],
      cuidado: 'Se sentir câimbra na parte de trás da coxa, aproxime os pés do quadril.' },
    h2: { a: { h: [104, 119], s: [62, 118], w: [100, 123], f: [138, F], f2: [150, 100], eb: 'd', kb: 'u', kb2: 'u' }, b: { h: [106, 94], s: [66, 116], w: [100, 123], f: [138, F], f2: [162, 74], eb: 'd', kb: 'u', kb2: 'u' },
      passos: ['Deite como na ponte, e estique uma perna para cima ou para a frente.', 'Empurre o chão com o pé apoiado e suba o quadril.', 'Mantenha o quadril nivelado, sem cair para o lado da perna solta.', 'Desça devagar. Faça todas de um lado e depois troque.'],
      cuidado: 'Comece com poucas repetições: é bem mais difícil que a ponte comum.' },
    h3: { cena: P.sofa(14), a: { h: [98, 116], s: [64, 92], w: [96, 108], f: [142, F], eb: 'd', kb: 'u' }, b: { h: [106, 88], s: [66, 86], w: [104, 82], f: [142, F], eb: 'd', kb: 'u' },
      passos: ['Sente no chão de costas para o sofá e apoie a parte de cima das costas na borda do assento.', 'Joelhos dobrados, pés no chão na largura do quadril.', 'Suba o quadril até o tronco ficar alinhado com as coxas, como uma mesa.', 'Desça devagar sem sentar no chão.'],
      cuidado: 'O sofá não pode deslizar; encoste-o na parede.' },
    h4: { a: { h: [120, 66], s: [121, 24], w: [124, 70], f: [120, F], f2: [112, 122], eb: 'd', kb: 'f', kb2: 'd' }, b: { h: [118, 68], s: [160, 64], w: [160, 106], f: [120, F], f2: [60, 64], eb: 'd', kb: 'f', kb2: 'd' },
      passos: ['Em pé numa perna só, joelho levemente dobrado (segure numa parede no começo).', 'Incline o tronco para a frente levando a outra perna para trás, em linha com as costas.', 'Desça até sentir alongar a parte de trás da coxa, coluna reta.', 'Volte contraindo o glúteo da perna de apoio. Depois troque de lado.'],
      cuidado: 'Coluna sempre reta; não arredonde as costas para descer mais.' },

    // CORE
    c0: { dur: 4, a: { h: [112, 113], s: [150, 102], w: [172, 123], f: [66, 110], eb: 'd', kb: 'd' }, b: { h: [112, 112], s: [150, 101], w: [172, 123], f: [66, 110], eb: 'd', kb: 'd' },
      passos: ['Apoie antebraços e joelhos no chão, cotovelos abaixo dos ombros.', 'Alinhe cabeça, tronco e quadril em linha reta até os joelhos.', 'Contraia a barriga como se fosse levar um soco leve.', 'Segure o tempo indicado respirando normalmente.'],
      cuidado: 'Não prenda a respiração.' },
    c1: { dur: 4, a: { h: [109, 111], s: [150, 102], w: [172, 123], f: [55, 123], eb: 'd' }, b: { h: [109, 110], s: [150, 101], w: [172, 123], f: [55, 123], eb: 'd' },
      passos: ['Apoie os antebraços no chão, cotovelos abaixo dos ombros.', 'Estique as pernas, apoio na ponta dos pés.', 'Corpo reto da cabeça aos calcanhares, glúteos e barriga contraídos.', 'Segure o tempo indicado respirando normalmente.'],
      cuidado: 'Se a lombar afundar ou doer, pare e volte para a prancha com joelhos.' },
    c2: { a: { h: [112, 119], s: [70, 117], w: [72, 76], w2: [74, 76], f: [143, 89], f2: [141, 89], eb: 'u', kb: 'u', kb2: 'u' }, b: { h: [112, 119], s: [70, 117], w: [30, 108], w2: [74, 76], f: [172, 114], f2: [141, 89], eb: 'u', kb: 'u', kb2: 'u' },
      passos: ['Deite de costas, braços esticados para o teto, joelhos dobrados a 90° no alto.', 'Cole a lombar no chão.', 'Estique devagar um braço para trás e a perna oposta para a frente, sem tocar o chão.', 'Volte e troque de lado. Cada lado conta uma repetição.'],
      cuidado: 'A lombar não pode descolar do chão; se descolar, diminua o movimento.' },
    c3: { dur: 4, a: { h: [101, 110], s: [62, 101], w: [80, 124], w2: [104, 104], f: [182, 123], eb: 'd', eb2: 'u' }, b: { h: [101, 109], s: [62, 100], w: [80, 124], w2: [104, 103], f: [182, 123], eb: 'd', eb2: 'u' },
      passos: ['Deite de lado, apoiado no antebraço, cotovelo abaixo do ombro.', 'Pernas esticadas, um pé sobre o outro (ou um à frente do outro).', 'Suba o quadril até o corpo ficar reto.', 'Segure o tempo indicado e troque de lado.'],
      cuidado: 'Ombro de apoio firme; não deixe o corpo afundar.' },
    c4: { dur: 4, a: { h: [112, 121], s: [74, 108], w: [36, 96], f: [172, 102], eb: 'u' }, b: { h: [112, 121], s: [74, 107], w: [36, 95], f: [172, 101], eb: 'u' },
      passos: ['Deite de costas e cole a lombar no chão.', 'Tire ombros e pernas do chão, braços esticados para trás da cabeça.', 'O corpo forma uma canoa; a lombar continua colada.', 'Segure o tempo indicado.'],
      cuidado: 'Ficou difícil? Dobre os joelhos ou deixe os braços ao lado do corpo.' },

    // CORE NA GESTAÇÃO
    g0: { cena: P.cadeira(62, 1), dur: 5, a: { h: [92, 86], s: [94, 44], w: [108, 78], f: [126, F], eb: 'd', kb: 'u' }, b: { h: [92, 86], s: [94, 42], w: [110, 76], f: [126, F], eb: 'd', kb: 'u' },
      passos: ['Sente numa cadeira firme, coluna reta, pés no chão.', 'Inspire pelo nariz deixando a barriga e as costelas expandirem.', 'Ao soltar o ar, contraia de leve o assoalho pélvico (como segurar o xixi) e encolha a barriga.', 'Segure alguns segundos e relaxe.'],
      cuidado: 'Siga as orientações do seu obstetra ou fisioterapeuta pélvica.' },
    g1: { a: { h: [108, 83], s: [150, 83], w: [150, F], f: [80, 123], eb: 'd', kb: 'd', kb2: 'd', w2: [151, F], f2: [79, 123] }, b: { h: [108, 83], s: [150, 83], w: [194, 80], f: [48, 82], eb: 'd', kb: 'd', kb2: 'd', w2: [151, F], f2: [79, 123] },
      passos: ['Fique de quatro apoios: mãos abaixo dos ombros, joelhos abaixo do quadril.', 'Estique um braço à frente e a perna oposta para trás, até a altura do tronco.', 'Segure 2 segundos sem girar o quadril.', 'Volte e troque de lado.'],
      cuidado: 'Movimento lento e controlado; a barriga não deve fazer pressão para baixo.' },
    g2: { dur: 4, a: { h: [100, 112], s: [62, 101], w: [80, 124], w2: [104, 106], f: [140, 108], eb: 'd', eb2: 'u', kb: 'd' }, b: { h: [100, 111], s: [62, 100], w: [80, 124], w2: [104, 105], f: [140, 107], eb: 'd', eb2: 'u', kb: 'd' },
      passos: ['Deite de lado apoiado no antebraço, joelhos dobrados para trás.', 'Suba o quadril até alinhar ombro, quadril e joelho.', 'Respire normalmente.', 'Segure o tempo indicado e troque de lado.'],
      cuidado: 'Pare se sentir dor no púbis ou desconforto na barriga.' },

    // EQUILÍBRIO
    b0: { cena: P.cadeira(150, -1), dur: 4, a: { h: [116, 66], s: [117, 24], w: [186, 54], f: [118, F], eb: 'd' }, b: { h: [117, 66], s: [118, 24], w: [186, 54], f: [118, F], eb: 'd' },
      passos: ['Fique em pé ao lado de uma cadeira firme ou de uma bancada.', 'Apoie as mãos de leve no encosto.', 'Pés juntos, olhar para a frente, corpo alto.', 'Mantenha o tempo indicado, tentando usar cada vez menos as mãos.'],
      cuidado: 'Faça perto de uma parede ou com alguém por perto.' },
    b1: { cena: P.cadeira(170, -1), dur: 4, a: { h: [116, 66], s: [117, 24], w: [120, 69], f: [118, F], eb: 'd' }, b: { h: [118, 66], s: [119, 24], w: [122, 69], f: [118, F], eb: 'd' },
      passos: ['Fique em pé com os pés juntos, a cadeira ao alcance das mãos.', 'Solte as mãos e olhe para um ponto fixo à frente.', 'Mantenha o tempo indicado.', 'Se desequilibrar, segure na cadeira e recomece.'],
      cuidado: 'Sempre com apoio ao alcance da mão.' },
    b2: { cena: P.cadeira(170, -1), dur: 4, a: { h: [116, 66], s: [117, 24], w: [120, 69], f: [127, F], f2: [107, F], eb: 'd' }, b: { h: [118, 66], s: [119, 24], w: [122, 69], f: [127, F], f2: [107, F], eb: 'd' },
      passos: ['Coloque um pé exatamente à frente do outro, calcanhar encostando nos dedos.', 'Braços soltos, olhar num ponto fixo.', 'Mantenha o tempo indicado.', 'Troque o pé da frente.'],
      cuidado: 'Comece com os pés um pouco afastados para o lado se estiver difícil.' },
    b3: { cena: P.cadeira(170, -1), dur: 4, a: { h: [116, 66], s: [117, 24], w: [120, 69], f: [118, F], f2: [98, 100], eb: 'd', kb2: 'f' }, b: { h: [118, 66], s: [119, 24], w: [122, 69], f: [118, F], f2: [98, 99], eb: 'd', kb2: 'f' },
      passos: ['Fique em pé ao lado da cadeira.', 'Tire um pé do chão, dobrando o joelho para trás.', 'Mantenha o tempo indicado, corpo alto.', 'Troque de perna.'],
      cuidado: 'Cadeira ou parede sempre ao alcance da mão.' },
    b4: { cena: P.cadeira(170, -1), fecha: 1, dur: 4, a: { h: [116, 66], s: [117, 24], w: [120, 69], f: [118, F], f2: [98, 100], eb: 'd', kb2: 'f' }, b: { h: [118, 66], s: [119, 24], w: [122, 69], f: [118, F], f2: [98, 99], eb: 'd', kb2: 'f' },
      passos: ['Fique num pé só ao lado da cadeira, já estável.', 'Feche os olhos.', 'Mantenha o tempo indicado.', 'Abra os olhos, troque de perna e repita.'],
      cuidado: 'Faça só com alguém por perto e a cadeira encostada em você.' },

    // ISOMÉTRICO
    i0: { cena: P.parede(62), dur: 5, a: { h: [80, 70], s: [77, 28], w: [100, 72], f: [108, F], eb: 'd', kb: 'u' }, b: { h: [80, 94], s: [77, 52], w: [104, 92], f: [112, F], eb: 'd', kb: 'u' },
      passos: ['Encoste as costas na parede e afaste os pés uns dois passos.', 'Escorregue pela parede até os joelhos ficarem entre 90° e 120°, como sentado numa cadeira invisível.', 'Mantenha parado o tempo indicado, respirando normalmente.', 'Suba escorregando pela parede e descanse 2 minutos.'],
      cuidado: 'Nunca prenda a respiração. Comece com menos dobra no joelho e desça mais com o tempo.' },

    // SALTOS
    j0: { dur: 1, a: { h: [121, 66], s: [122, 24], w: [126, 68], f: [124, F], eb: 'd' }, b: { h: [121, 54], s: [122, 12], w: [150, -16], f: [124, 113], eb: 'd' },
      passos: ['Pés juntos, braços ao lado do corpo.', 'Salte abrindo as pernas e levantando os braços acima da cabeça.', 'Salte de volta fechando pernas e braços.', 'Mantenha o ritmo pelo tempo indicado. Pode trocar por pular corda.'],
      cuidado: 'Aterrisse na ponta dos pés, com os joelhos levemente dobrados.' },
    j1: { dur: 1.2, a: { h: [104, 92], s: [122, 54], w: [98, 82], f: [124, F], eb: 'd', kb: 'f' }, b: { h: [121, 50], s: [123, 8], w: [140, -18], f: [123, 108], eb: 'd', kb: 'f' },
      passos: ['Pés na largura do quadril, agache um pouco levando os braços para trás.', 'Salte para cima balançando os braços.', 'Aterrisse suave na ponta dos pés, dobrando os joelhos para amortecer.', 'Pare um instante e repita.'],
      cuidado: 'A aterrissagem deve ser silenciosa; joelhos alinhados com os pés.' },

    // COM HALTERES OU EQUIPAMENTO CASEIRO
    p2h: { hal: 1, a: { h: [122, 119], s: [80, 118], w: [82, 76], f: [152, F], eb: 'd', kb: 'u' }, b: { h: [122, 119], s: [80, 118], w: [98, 100], f: [152, F], eb: 'd', kb: 'u' },
      passos: ['Deite de costas no chão, joelhos dobrados, um halter (ou garrafa com areia) em cada mão.', 'Comece com os braços esticados para o teto, acima do peito.', 'Desça os halteres até os braços encostarem no chão, cotovelos a 45° do corpo.', 'Empurre de volta para cima.'],
      cuidado: 'O chão limita a descida e protege o ombro. Quando chegar ao topo da faixa, aumente o peso.' },
    r0h: { hal: 1, a: { h: [112, 72], s: [142, 42], w: [143, 86], f: [122, F], eb: 'u', kb: 'f' }, b: { h: [112, 72], s: [142, 42], w: [124, 66], f: [122, F], eb: 'u', kb: 'f' },
      passos: ['Em pé com um halter em cada mão, joelhos levemente dobrados.', 'Incline o tronco à frente (cerca de 45°) com a coluna reta, braços pendurados.', 'Puxe os halteres em direção ao quadril, levando os cotovelos para trás e juntando as escápulas.', 'Desça devagar até esticar os braços.'],
      cuidado: 'Coluna reta o tempo todo; com dor lombar, apoie uma mão numa cadeira e faça um braço por vez.' },
    s1h: { hal: 1, a: { h: [121, 66], s: [122, 24], w: [134, 44], f: [126, F], eb: 'd', kb: 'f' }, b: { h: [100, 96], s: [118, 58], w: [132, 74], f: [126, F], eb: 'd', kb: 'f' },
      passos: ['Segure um halter (ou galão de água) na vertical, encostado no peito.', 'Pés na largura dos ombros, pontas levemente para fora.', 'Agache levando o quadril para trás e para baixo, peito aberto, cotovelos por dentro dos joelhos.', 'Suba empurrando o chão.'],
      cuidado: 'Joelhos na direção dos pés. Quando chegar ao topo da faixa, aumente o peso.' },
    h1h: { hal: 1, a: { h: [120, 66], s: [121, 24], w: [124, 68], f: [122, F], eb: 'd', kb: 'f' }, b: { h: [106, 66], s: [146, 52], w: [146, 94], f: [122, F], eb: 'd', kb: 'f' },
      passos: ['Em pé com um halter em cada mão na frente das coxas, joelhos levemente dobrados.', 'Leve o quadril para trás, deslizando os halteres rente às pernas, coluna reta.', 'Desça até sentir alongar a parte de trás da coxa (mais ou menos no joelho).', 'Volte empurrando o quadril para a frente e contraindo os glúteos.'],
      cuidado: 'Não arredonde as costas. Com dor lombar, comece sem peso.' },
    o0: { hal: 1, cena: P.cadeira(62, 1), a: { h: [92, 86], s: [94, 44], w: [106, 38], f: [126, F], eb: 'd', kb: 'u' }, b: { h: [92, 86], s: [94, 44], w: [98, 2], f: [126, F], eb: 'd', kb: 'u' },
      passos: ['Sente numa cadeira firme, costas apoiadas, um halter em cada mão na altura dos ombros.', 'Palmas para a frente, cotovelos um pouco à frente do corpo.', 'Empurre os halteres para cima até quase esticar os braços.', 'Desça devagar até a altura das orelhas.'],
      cuidado: 'Com dor no ombro, faça só até onde não doer ou troque por flexão inclinada.' },
    o1: { hal: 1, a: { h: [120, 66], s: [121, 24], w: [132, 18], f: [122, F], eb: 'd' }, b: { h: [120, 66], s: [121, 24], w: [125, -18], f: [122, F], eb: 'd' },
      passos: ['Em pé, pés na largura do quadril, halteres na altura dos ombros.', 'Contraia barriga e glúteos para não arquear a lombar.', 'Empurre os halteres para cima até quase esticar os braços.', 'Desça devagar até a altura das orelhas.'],
      cuidado: 'Se a lombar arquear, volte para a versão sentada.' },
    r1c: { cena: P.estaca(92), a: { h: [136, 110], s: [94, 98], w: [93, 55], f: [182, F], eb: 'd', kb: 'u' }, b: { h: [134, 96], s: [92, 76], w: [93, 55], f: [182, F], eb: 'd', kb: 'u' },
      passos: ['Coloque duas cadeiras pesadas de costas uma para a outra e apoie um cabo de vassoura firme (ou cano grosso) sobre os encostos.', 'Deite embaixo, segure o cabo com as mãos na largura dos ombros, joelhos dobrados.', 'Puxe o peito até o cabo, corpo reto dos ombros aos joelhos.', 'Desça devagar até esticar os braços.'],
      cuidado: 'Teste antes: o cabo precisa aguentar seu peso e as cadeiras não podem deslizar. Use só cabo de madeira maciça ou metal.' },
    c3t: { a: { h: [106, 94], s: [150, 82], w: [150, F], w2: [152, F], f: [55, 123], eb: 'u', eb2: 'u' }, b: { h: [106, 94], s: [150, 82], w: [150, F], w2: [144, 90], f: [55, 123], eb: 'u', eb2: 'd' },
      passos: ['Fique em prancha alta: mãos no chão abaixo dos ombros, pernas esticadas, pés um pouco afastados.', 'Tire uma mão do chão e toque o ombro oposto.', 'Volte a mão e troque de lado, sem balançar o quadril.', 'Continue alternando pelo tempo indicado.'],
      cuidado: 'Quanto mais afastados os pés, mais fácil. O quadril fica parado.' },
    // COM BANCO
    bh: { hal: 1, cena: P.banco(36, 130, 84), a: { h: [102, 77], s: [60, 77], w: [62, 34], f: [134, F], eb: 'd', kb: 'u' }, b: { h: [102, 77], s: [60, 77], w: [76, 62], f: [134, F], eb: 'd', kb: 'u' },
      passos: ['Deite de costas no banco, pés firmes no chão, um halter em cada mão.', 'Comece com os braços esticados acima do peito.', 'Desça os halteres devagar até a altura do peito, cotovelos a 45° do corpo.', 'Empurre de volta para cima.'],
      cuidado: 'O banco precisa ser firme e não balançar. Com dor no ombro, desça só até onde não doer.' },
    r0b: { hal: 1, cena: P.banco(56, 146, 84), a: { h: [88, 60], s: [130, 56], w: [128, 100], w2: [134, 84], f: [96, F], f2: [64, 82], eb: 'u', eb2: 'f', kb2: 'd' }, b: { h: [88, 60], s: [130, 56], w: [102, 58], w2: [134, 84], f: [96, F], f2: [64, 82], eb: 'u', eb2: 'f', kb2: 'd' },
      passos: ['Apoie um joelho e a mão do mesmo lado no banco; o outro pé fica no chão.', 'Costas retas e paralelas ao chão, halter pendurado na outra mão.', 'Puxe o halter em direção ao quadril, cotovelo rente ao corpo.', 'Desça devagar. Faça todas de um lado e depois troque.'],
      cuidado: 'Não gire o tronco para puxar; quem trabalha é a costa, não o impulso.' },
    s1b: { cena: P.banco(126, 206, 100), a: { h: [118, 64], s: [120, 22], w: [124, 66], f: [150, 100], f2: [112, F], eb: 'd', kb: 'f', kb2: 'f' }, b: { h: [150, 42], s: [151, 2], w: [154, 44], f: [152, 100], f2: [138, 90], eb: 'd', kb: 'f', kb2: 'f' },
      passos: ['De frente para um banco firme ou degrau, apoie o pé inteiro em cima.', 'Suba empurrando com a perna de cima, sem dar impulso com a de baixo.', 'Fique em pé no banco e desça devagar com a mesma perna.', 'Faça todas de um lado e depois troque.'],
      cuidado: 'Comece com um degrau baixo e segure numa parede se precisar. Com halteres fica mais difícil.' },
    h3b: { hal: 1, cena: P.banco(10, 66, 84), a: { h: [98, 116], s: [64, 90], w: [100, 110], f: [142, F], eb: 'd', kb: 'u' }, b: { h: [106, 88], s: [66, 86], w: [106, 81], f: [142, F], eb: 'd', kb: 'u' },
      passos: ['Sente no chão de costas para o banco e apoie a parte de cima das costas na borda.', 'Coloque um halter (ou galão) sobre o quadril e segure com as mãos.', 'Suba o quadril até o tronco ficar alinhado com as coxas, contraindo os glúteos.', 'Desça devagar sem sentar no chão.'],
      cuidado: 'Proteja o osso do quadril com uma toalha dobrada embaixo do peso.' },
  };

  window.EXERCICIOS = X;
  window.figuraExercicio = (id, cls) => X[id] ? figura(X[id], cls) : '';
  window.videoExercicio = nome => 'https://www.youtube.com/results?search_query=' + encodeURIComponent('como fazer ' + nome + ' exercício');
})();
