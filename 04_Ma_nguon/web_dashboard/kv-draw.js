// Vẽ báo cáo: định dạng số, biểu đồ, bảng và điều hướng giữa các trang.
(function () {
  const L = d3.formatLocale({ decimal: '.', thousands: ',', grouping: [3], currency: ['', ''], minus: '-' });
  const KV = (window.KV = {});
  KV.f0 = L.format(',.0f');
  KV.f1 = L.format(',.1f');
  KV.f2 = L.format('.2f');
  KV.unit = () => (dash.params().donvi === 'nghin'
    ? { ten: 'Nghìn đồng', suf: 'Kđ', f: KV.f0 }
    : { ten: 'Triệu đồng', suf: 'Mđ', f: KV.f1 });
  const ok = (v) => v != null && !Number.isNaN(v);
  KV.money = (v) => (ok(v) ? KV.unit().f(v) : '');
  KV.pct = (v) => (ok(v) ? KV.f1(v) + '%' : '');
  KV.chg = (v) => (ok(v) ? (v > 0 ? '+' : '') + KV.f1(v) + '%' : '—');
  KV.ax = (v) => KV.unit().f(v) + KV.unit().suf;
  KV.dmy = (s) => {
    if (s == null) return '';
    const t = String(s);
    if (!/^\d{4}-\d{2}-\d{2}/.test(t)) return t;
    const [y, m, d] = t.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  };
  KV.C = { wine: '#8A2B46', teal: '#4B8B87', orange: '#D9A04F', purple: '#7D69A9', rose: '#C96A80', slate: '#8D9BB3', lav: '#C9CBDA', mint: '#B8DBD4', bar: '#D99AAB' };
  KV.pal = [KV.C.wine, KV.C.teal, KV.C.orange, KV.C.purple, KV.C.rose, KV.C.slate, KV.C.lav, KV.C.mint];

  // Trạng thái chung của nhiều nguồn: lỗi > đang tải > khác > ok.
  KV.st = (...ids) => {
    const s = ids.map((i) => dash.data(i).status);
    if (s.includes('error')) return 'error';
    if (s.includes('loading')) return 'loading';
    return s.find((x) => x !== 'ok') || 'ok';
  };
  KV.msg = (el, text) => {
    el.replaceChildren();
    const p = document.createElement('p');
    p.className = 'kv-empty';
    p.textContent = text;
    el.append(p);
  };
  // true = chưa vẽ được (đang tải hoặc lỗi)
  KV.wait = (el, ...ids) => {
    const st = KV.st(...ids);
    if (st === 'loading') { el.replaceChildren(); return true; }
    el.classList.remove('dash-skeleton');
    const box = el.closest('.kv-tablewrap');
    if (box) box.classList.remove('dash-skeleton');
    if (st !== 'ok') {
      if (el.tagName === 'TBODY' || el.tagName === 'TABLE') { el.replaceChildren(); KV.failRow(el, st); } else KV.msg(el, st === 'error' ? 'Không tải được dữ liệu cho phần này.' : 'Chưa có dữ liệu.');
      return true;
    }
    return false;
  };
  KV.failRow = (el, st) => {
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.colSpan = 12; td.className = 'kv-empty';
    td.textContent = st === 'error' ? 'Không tải được dữ liệu cho bảng này.' : 'Chưa có dữ liệu.';
    tr.append(td); el.append(tr);
  };

  KV.svg = (el, h, label) => {
    const w = Math.max(220, el.clientWidth || 600);
    const svg = d3.select(el).append('svg').attr('class', 'kv-svg').attr('width', w).attr('height', h)
      .attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', label);
    return { svg, w, h };
  };
  KV.measure = (svg, strs, cls = 'kv-tick') => {
    const t = svg.append('text').attr('class', cls);
    let m = 0;
    strs.forEach((s) => { t.text(s); m = Math.max(m, t.node().getComputedTextLength() || String(s).length * 6.2); });
    t.remove();
    return m;
  };
  KV.tip = (el) => {
    const t = document.createElement('div');
    t.className = 'kv-tip';
    t.hidden = true;
    el.append(t);
    return {
      show(ev, lines) {
        t.replaceChildren(...lines.map((l, i) => {
          const d = document.createElement('div');
          if (i === 0) d.className = 'kv-tip-h';
          d.textContent = l;
          return d;
        }));
        t.hidden = false;
        const [x, y] = d3.pointer(ev, el);
        const tw = t.offsetWidth, th = t.offsetHeight, W = el.clientWidth;
        t.style.left = Math.min(Math.max(4, x + 14), W - tw - 4) + 'px';
        t.style.top = (y - th - 12 < 0 ? y + 16 : y - th - 12) + 'px';
      },
      hide() { t.hidden = true; },
    };
  };
  KV.legend = (el, items) => {
    const d = document.createElement('div');
    d.className = 'kv-leg';
    items.forEach(([label, color]) => {
      const s = document.createElement('span'), i = document.createElement('i');
      i.style.background = color;
      s.append(i, document.createTextNode(label));
      d.append(s);
    });
    el.append(d);
  };
  const ink = (hex) => {
    const c = d3.rgb(hex);
    return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) > 170 ? '#2B2F3A' : '#FFFFFF';
  };
  const fit = (node, text, max) => {
    node.text(text);
    if (node.node().getComputedTextLength() <= max) return;
    let s = text;
    while (s.length > 1 && node.node().getComputedTextLength() > max) { s = s.slice(0, -1); node.text(s + '…'); }
    if (s.length <= 1) node.text('');
  };

  // Ngắt chữ thành nhiều dòng cho vừa bề rộng; từ quá dài thì cắt bớt.
  KV.wrap = (node, text, max, cx) => {
    const words = String(text).split(/\s+/);
    let line = [], ts = node.append('tspan').attr('x', cx);
    words.forEach((w) => {
      line.push(w); ts.text(line.join(' '));
      if (line.length > 1 && ts.node().getComputedTextLength() > max) {
        line.pop(); ts.text(line.join(' ')); line = [w];
        ts = node.append('tspan').attr('x', cx).attr('dy', '1.15em').text(w);
      }
    });
    node.selectAll('tspan').each(function () { fit(d3.select(this), this.textContent, max); });
  };

  // ───── Cột (nhóm hoặc chồng) ─────
  KV.columns = (el, o) => {
    el.replaceChildren();
    if (o.legend !== false) KV.legend(el, o.series.map((s) => [s.label, s.color]));
    const H = o.h || 240;
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    const sum = (d) => d3.sum(o.series, (s) => d.v[s.key] || 0);
    const top = d3.max(o.data, (d) => (o.stacked ? sum(d) : d3.max(o.series, (s) => d.v[s.key] || 0))) || 1;
    const y = d3.scaleLinear([0, top], [H - 24, 10]).nice(4);
    const ticks = y.ticks(4);
    const ml = KV.measure(svg, ticks.map(KV.ax)) + 12;
    const x = d3.scaleBand(o.data.map((d) => d.x), [ml, w - 6]).paddingInner(o.stacked ? 0.32 : 0.22).paddingOuter(0.12);
    const g = svg.append('g');
    g.selectAll('.kv-grid').data(ticks).join('line').attr('class', 'kv-grid').attr('x1', ml).attr('x2', w - 6).attr('y1', y).attr('y2', y);
    g.selectAll('.yt').data(ticks).join('text').attr('class', 'kv-tick yt').attr('x', ml - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(KV.ax);
    const skip = Math.max(1, Math.ceil(30 / x.step()));
    g.selectAll('.xt').data(o.data.filter((d, i) => i % skip === 0)).join('text')
      .attr('class', (d) => 'kv-tick xt' + (d.chon ? ' kv-tick-on' : '')).attr('x', (d) => x(d.x) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => d.x);
    const x1 = d3.scaleBand(o.series.map((s) => s.key), [0, x.bandwidth()]).padding(0.08);
    o.data.forEach((d) => {
      let acc = 0;
      o.series.forEach((s) => {
        const v = d.v[s.key] || 0;
        const y0 = o.stacked ? y(acc) : y(0), y1 = o.stacked ? y(acc + v) : y(v);
        if (o.stacked) acc += v;
        g.append('rect').attr('x', o.stacked ? x(d.x) : x(d.x) + x1(s.key)).attr('width', o.stacked ? x.bandwidth() : x1.bandwidth())
          .attr('y', y1).attr('height', Math.max(0, y0 - y1)).attr('fill', s.color).attr('opacity', o.dim && !d.chon ? 0.42 : 1);
      });
    });
    g.selectAll('.kv-hit').data(o.data).join('rect').attr('class', 'kv-hit' + (o.onClick ? ' kv-click' : ''))
      .attr('x', (d) => x(d.x) - (x.step() * x.paddingInner()) / 2).attr('width', x.step()).attr('y', 0).attr('height', H - 24).attr('fill', 'transparent')
      .on('mousemove', (ev, d) => tip.show(ev, [o.tipTitle ? o.tipTitle(d) : d.x,
        ...o.series.map((s) => `${s.label}: ${KV.money(d.v[s.key] || 0)}`),
        ...(o.stacked && o.series.length > 1 ? [`Tổng: ${KV.money(sum(d))}`] : [])]))
      .on('mouseleave', () => tip.hide())
      .on('click', (ev, d) => o.onClick && o.onClick(d));
  };

  // ───── Thanh ngang (chồng, hoặc âm dương) ─────
  KV.hbars = (el, o) => {
    el.replaceChildren();
    if (!o.data.length) { KV.msg(el, o.empty || 'Không có dữ liệu trong tuần này.'); return; }
    if (o.legend) KV.legend(el, o.legend);
    const rowH = o.rowH || 38, axH = o.axis ? 22 : 4;
    const H = Math.max(o.minH || 0, o.data.length * rowH + axH + 8);
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    const tot = (d) => d3.sum(d.segs, (s) => s.value);
    const lw = Math.min(w * 0.44, KV.measure(svg, o.data.map((d) => d.label)) + 14);
    const lo = Math.min(0, d3.min(o.data, tot)), hi = Math.max(0, d3.max(o.data, tot)) || 1;
    const vw = o.values ? KV.measure(svg, o.data.map((d) => KV.ax(tot(d))), 'kv-val') + 10 : 8;
    const x = d3.scaleLinear([lo, hi], [lw + (lo < 0 ? vw : 0), w - (hi > 0 ? vw : 8)]);
    if (o.axis) x.nice(4);
    const y = d3.scaleBand(o.data.map((d, i) => i), [4, H - axH]).padding(o.pad ?? 0.28);
    const g = svg.append('g');
    if (o.axis) {
      const t = x.ticks(Math.max(2, Math.min(4, Math.floor((w - lw) / 90))));
      g.selectAll('.kv-grid').data(t).join('line').attr('class', 'kv-grid').attr('x1', x).attr('x2', x).attr('y1', 4).attr('y2', H - axH);
      g.selectAll('.xt').data(t).join('text').attr('class', 'kv-tick xt').attr('x', x).attr('y', H - 6).attr('text-anchor', 'middle').text(KV.ax);
    }
    o.data.forEach((d, i) => {
      const yy = y(i), bh = y.bandwidth();
      fit(g.append('text').attr('class', 'kv-cat').attr('x', lw - 10).attr('y', yy + bh / 2).attr('dy', '0.32em').attr('text-anchor', 'end'), d.label, lw - 14);
      let acc = 0;
      d.segs.forEach((s) => {
        const a = s.value >= 0 ? x(acc) : x(acc + s.value), b = s.value >= 0 ? x(acc + s.value) : x(acc);
        g.append('rect').attr('x', a).attr('y', yy).attr('width', Math.max(0, b - a)).attr('height', bh).attr('fill', s.color);
        acc += s.value;
      });
      if (o.values) {
        const v = tot(d);
        g.append('text').attr('class', 'kv-val').attr('x', v >= 0 ? x(v) + 6 : x(v) - 6).attr('y', yy + bh / 2).attr('dy', '0.32em')
          .attr('text-anchor', v >= 0 ? 'start' : 'end').text(KV.ax(v));
      }
      g.append('rect').attr('class', 'kv-hit').attr('x', 0).attr('y', yy - (y.step() - bh) / 2).attr('width', w).attr('height', y.step()).attr('fill', 'transparent')
        .on('mousemove', (ev) => tip.show(ev, [d.label, ...d.segs.filter((s) => s.value).map((s) => `${s.label}: ${KV.money(s.value)}`),
          ...(d.segs.length > 1 ? [`Tổng: ${KV.money(tot(d))}`] : [])]))
        .on('mouseleave', () => tip.hide());
    });
    if (lo < 0) g.append('line').attr('class', 'kv-zero').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 2).attr('y2', H - axH);
  };

  // ───── Pareto: cột + đường lũy kế ─────
  KV.pareto = (el, o) => {
    el.replaceChildren();
    KV.legend(el, [[o.barLabel, KV.C.wine], [o.lineLabel, KV.C.teal]]);
    const H = o.h || 270;
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    if (!o.data.length) { KV.msg(el, 'Không có dữ liệu trong tuần này.'); return; }
    const bottom = 46;
    const y = d3.scaleLinear([0, d3.max(o.data, (d) => d.value) || 1], [H - bottom, 10]).nice(2);
    const yr = d3.scaleLinear([0, 100], [H - bottom, 10]);
    const t = y.ticks(2);
    const ml = KV.measure(svg, t.map(KV.ax)) + 12, mr = KV.measure(svg, ['100%']) + 12;
    const x = d3.scaleBand(o.data.map((d) => d.code), [ml, w - mr]).paddingInner(0.22).paddingOuter(0.1);
    const g = svg.append('g');
    g.selectAll('.kv-grid').data(t).join('line').attr('class', 'kv-grid').attr('x1', ml).attr('x2', w - mr).attr('y1', y).attr('y2', y);
    g.selectAll('.yl').data(t).join('text').attr('class', 'kv-tick yl').attr('x', ml - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(KV.ax);
    g.selectAll('.yr').data([0, 50, 100]).join('text').attr('class', 'kv-tick yr').attr('x', w - mr + 8).attr('y', yr).attr('dy', '0.32em').text((d) => d + '%');
    g.selectAll('.bar').data(o.data).join('rect').attr('class', 'bar').attr('x', (d) => x(d.code)).attr('width', x.bandwidth())
      .attr('y', (d) => y(d.value)).attr('height', (d) => y(0) - y(d.value)).attr('fill', KV.C.wine);
    const cx = (d) => x(d.code) + x.bandwidth() / 2;
    g.append('path').attr('class', 'kv-line').attr('stroke', KV.C.teal).attr('d', d3.line().x(cx).y((d) => yr(d.cum))(o.data));
    const bw = x.bandwidth();
    const codeW = KV.measure(svg, o.data.map((d) => d.code));
    const rot = codeW > x.step() - 4;
    o.data.forEach((d) => {
      if (rot) {
        g.append('text').attr('class', 'kv-tick').attr('text-anchor', 'end')
          .attr('transform', `translate(${cx(d) + 3},${H - bottom + 10}) rotate(-40)`).text(d.code);
      } else {
        KV.wrap(g.append('text').attr('class', 'kv-tick').attr('x', cx(d)).attr('y', H - bottom + 14).attr('text-anchor', 'middle'),
          x.step() >= 70 ? `${d.code} ${d.name}` : d.code, x.step() - 4, cx(d));
      }
    });
    g.selectAll('.kv-hit').data(o.data).join('rect').attr('class', 'kv-hit').attr('x', (d) => x(d.code) - (x.step() - bw) / 2).attr('width', x.step())
      .attr('y', 0).attr('height', H - bottom).attr('fill', 'transparent')
      .on('mousemove', (ev, d) => tip.show(ev, [`${d.code} ${d.name}`, `${o.barLabel}: ${KV.money(d.value)}`, `${o.lineLabel}: ${KV.pct(d.cum)}`]))
      .on('mouseleave', () => tip.hide());
  };

  // ───── Treemap ─────
  KV.treemap = (el, o) => {
    el.replaceChildren();
    const H = o.h || 290;
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    if (!o.data.length) { KV.msg(el, 'Không có dữ liệu trong tuần này.'); return; }
    const tong = d3.sum(o.data, (d) => d.value) || 1;
    const root = d3.hierarchy({ children: o.data }).sum((d) => Math.max(0, d.value || 0)).sort((a, b) => b.value - a.value);
    d3.treemap().size([w, H]).paddingInner(2).round(true)(root);
    root.leaves().forEach((n, i) => {
      const col = o.color(n.data, i), cw = n.x1 - n.x0, ch = n.y1 - n.y0;
      const g = svg.append('g').attr('transform', `translate(${n.x0},${n.y0})`);
      g.append('rect').attr('width', cw).attr('height', ch).attr('fill', col);
      if (cw > 46 && ch > 22) fit(g.append('text').attr('class', 'kv-tm').attr('x', 6).attr('y', 16).attr('fill', ink(col)), n.data.name, cw - 10);
      if (cw > 46 && ch > 42) fit(g.append('text').attr('class', 'kv-tm').attr('x', 6).attr('y', ch - 8).attr('fill', ink(col)), KV.ax(n.data.value), cw - 10);
      g.append('rect').attr('class', 'kv-hit').attr('width', cw).attr('height', ch).attr('fill', 'transparent')
        .on('mousemove', (ev) => tip.show(ev, [n.data.name, `Giá trị tồn: ${KV.money(n.data.value)}`, `Tỷ trọng: ${KV.pct((n.data.value / tong) * 100)}`]))
        .on('mouseleave', () => tip.hide());
    });
  };

  // ───── Donut ─────
  KV.donut = (el, o) => {
    el.replaceChildren();
    const H = o.h || 270;
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    if (!o.data.length) { KV.msg(el, 'Không có dữ liệu trong tuần này.'); return; }
    const legendW = w > 420 ? KV.measure(svg, o.data.map((d) => d.name)) + 28 : 0;
    const cx = (w - legendW) / 2, cy = H / 2;
    const r = Math.min((w - legendW) / 2 - 64, H / 2 - 18);
    const pie = d3.pie().sort(null).value((d) => d.value)(o.data);
    const arc = d3.arc().innerRadius(r * 0.66).outerRadius(r), lab = d3.arc().innerRadius(r * 1.12).outerRadius(r * 1.12);
    const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);
    pie.forEach((p, i) => {
      g.append('path').attr('d', arc(p)).attr('fill', o.colors[i]).attr('stroke', 'var(--color-bg)').attr('stroke-width', 1.5)
        .on('mousemove', (ev) => tip.show(ev, [p.data.name, `${o.valueLabel}: ${KV.money(p.data.value)}`, `Tỷ trọng: ${KV.f2(p.data.pct)}%`]))
        .on('mouseleave', () => tip.hide());
      const [lx, ly] = lab.centroid(p), right = lx >= 0, [ax, ay] = arc.centroid(p);
      const ex = right ? r + 26 : -r - 26;
      g.append('polyline').attr('class', 'kv-lead').attr('points', [[ax * 1.18, ay * 1.18], [lx, ly], [ex, ly]].map((q) => q.join(',')).join(' '));
      g.append('text').attr('class', 'kv-val').attr('x', right ? ex + 4 : ex - 4).attr('y', ly).attr('dy', '0.32em').attr('text-anchor', right ? 'start' : 'end')
        .text(KV.f2(p.data.pct) + '%');
    });
    if (legendW) {
      const lg = svg.append('g').attr('transform', `translate(${w - legendW + 6},${cy - (o.data.length * 20) / 2})`);
      o.data.forEach((d, i) => {
        lg.append('circle').attr('cx', 5).attr('cy', i * 20 + 6).attr('r', 5).attr('fill', o.colors[i]);
        lg.append('text').attr('class', 'kv-cat').attr('x', 15).attr('y', i * 20 + 6).attr('dy', '0.32em').text(d.name);
      });
    } else KV.legend(el, o.data.map((d, i) => [d.name, o.colors[i]]));
  };

  // ───── Phân tán ─────
  KV.scatter = (el, o) => {
    el.replaceChildren();
    KV.legend(el, o.groups.map((g) => [g.label, g.color]));
    const H = o.h || 270;
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    if (!o.data.length) { KV.msg(el, 'Không có lô tồn lâu trong tuần này.'); return; }
    const y = d3.scaleLinear([0, d3.max(o.data, (d) => d.y) || 1], [H - 26, 12]).nice(4);
    const yt = y.ticks(4), ml = KV.measure(svg, yt.map(KV.ax)) + 12;
    const x = d3.scaleLinear(d3.extent(o.data, (d) => d.x), [ml + 8, w - 12]).nice(4);
    const xt = x.ticks(Math.max(3, Math.min(6, Math.floor(w / 110))));
    const g = svg.append('g');
    g.selectAll('.kv-grid').data(yt).join('line').attr('class', 'kv-grid').attr('x1', ml).attr('x2', w - 8).attr('y1', y).attr('y2', y);
    g.selectAll('.kv-gridv').data(xt).join('line').attr('class', 'kv-grid kv-gridv').attr('x1', x).attr('x2', x).attr('y1', 12).attr('y2', H - 26);
    g.selectAll('.yt').data(yt).join('text').attr('class', 'kv-tick yt').attr('x', ml - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(KV.ax);
    g.selectAll('.xt').data(xt).join('text').attr('class', 'kv-tick xt').attr('x', x).attr('y', H - 8).attr('text-anchor', 'middle').text(KV.f0);
    const col = new Map(o.groups.map((q) => [q.key, q.color]));
    g.selectAll('circle').data(o.data).join('circle').attr('cx', (d) => x(d.x)).attr('cy', (d) => y(d.y)).attr('r', 5.5)
      .attr('fill', (d) => col.get(d.group) || KV.C.slate).attr('opacity', (d) => (o.pick != null && o.pick !== '' && d.group !== o.pick ? 0.22 : 1))
      .on('mousemove', (ev, d) => tip.show(ev, o.tip(d))).on('mouseleave', () => tip.hide());
  };

  // ───── Thác nước ─────
  KV.waterfall = (el, o) => {
    el.replaceChildren();
    const H = o.h || 260;
    const { svg, w } = KV.svg(el, H, o.label);
    const tip = KV.tip(el);
    if (!o.data.length) { KV.msg(el, 'Không có dữ liệu trong tuần này.'); return; }
    let run = 0;
    const st = o.data.map((d) => {
      let a, b;
      if (d.kieu === 'tong') { a = 0; b = d.giaTri; run = d.giaTri; } else { a = run; b = run + d.giaTri; run = b; }
      return { ...d, a, b };
    });
    const y = d3.scaleLinear([0, d3.max(st, (d) => Math.max(d.a, d.b)) || 1], [H - 40, 22]).nice(4);
    const yt = y.ticks(4), ml = KV.measure(svg, yt.map(KV.ax)) + 12;
    const x = d3.scaleBand(st.map((d) => d.buoc), [ml, w - 6]).padding(0.3);
    const g = svg.append('g');
    g.selectAll('.kv-grid').data(yt).join('line').attr('class', 'kv-grid').attr('x1', ml).attr('x2', w - 6).attr('y1', y).attr('y2', y);
    g.selectAll('.yt').data(yt).join('text').attr('class', 'kv-tick yt').attr('x', ml - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(KV.ax);
    const color = { tong: KV.C.wine, tang: KV.C.teal, giam: KV.C.orange };
    st.forEach((d, i) => {
      const top = y(Math.max(d.a, d.b)), bot = y(Math.min(d.a, d.b));
      g.append('rect').attr('x', x(d.buoc)).attr('width', x.bandwidth()).attr('y', top).attr('height', Math.max(1, bot - top)).attr('fill', color[d.kieu]);
      g.append('text').attr('class', 'kv-val').attr('x', x(d.buoc) + x.bandwidth() / 2).attr('y', top - 6).attr('text-anchor', 'middle')
        .text((d.kieu === 'tang' ? '+' : '') + KV.unit().f(d.giaTri));
      if (i < st.length - 1) g.append('line').attr('class', 'kv-conn').attr('x1', x(d.buoc) + x.bandwidth()).attr('x2', x(st[i + 1].buoc)).attr('y1', y(d.b)).attr('y2', y(d.b));
      const cx = x(d.buoc) + x.bandwidth() / 2;
      KV.wrap(g.append('text').attr('class', 'kv-tick').attr('x', cx).attr('y', H - 26).attr('text-anchor', 'middle'), d.buoc, x.step() - 4, cx);
      g.append('rect').attr('class', 'kv-hit').attr('x', x(d.buoc) - (x.step() - x.bandwidth()) / 2).attr('width', x.step()).attr('y', 0).attr('height', H - 40).attr('fill', 'transparent')
        .on('mousemove', (ev) => tip.show(ev, [d.buoc, KV.money(d.giaTri)])).on('mouseleave', () => tip.hide());
    });
  };

  // ───── Bảng: dòng cha mở ra dòng con, dòng tổng cuối ─────
  KV.open = {};
  KV.rows = (tbody, o) => {
    tbody.replaceChildren();
    const open = o.open ? (KV.open[o.open] ||= new Set()) : null;
    const maxBar = d3.max(o.rows.filter((r) => r.cap !== 0), (r) => r.tyTrong) || 100;
    let shown = 0;
    o.rows.forEach((r) => {
      if (r.cap === 2 && !(open && open.has(r.cha))) return;
      const tr = document.createElement('tr');
      tr.dataset.key = r.key;
      tr.className = r.cap === 0 ? 'kv-total' : r.cap === 2 ? 'kv-child' : 'kv-parent';
      if (o.sel != null && o.sel !== '' && o.sel === r[o.selField || 'key']) tr.classList.add('kv-sel');
      if (o.onClick && r.cap !== 0) { tr.classList.add('kv-click'); tr.addEventListener('click', () => o.onClick(r)); }
      o.cols.forEach((c, i) => {
        const td = document.createElement('td'), v = r[c.f];
        if (c.t !== 'text' && c.t !== 'date') td.className = 'kv-num';
        if (i === 0 && open && r.cap === 1) {
          const b = document.createElement('button');
          const on = open.has(r.key);
          b.type = 'button'; b.className = 'kv-exp'; b.textContent = on ? '−' : '+';
          b.setAttribute('aria-expanded', String(on)); b.setAttribute('aria-label', (on ? 'Thu gọn ' : 'Mở ') + r.ten);
          b.addEventListener('click', (ev) => { ev.stopPropagation(); if (open.has(r.key)) open.delete(r.key); else open.add(r.key); dash.draw(o.draw); });
          td.append(b);
        }
        if (c.t === 'bar') {
          td.className = 'kv-barcell';
          const bw = document.createElement('div'), track = document.createElement('span');
          const bar = document.createElement('span'), val = document.createElement('span');
          bw.className = 'kv-bw'; track.className = 'kv-bart'; bar.className = 'kv-bar'; val.className = 'kv-barv';
          bar.style.width = r.cap === 0 || !v ? '0' : `${Math.max(2, (v / maxBar) * 100)}%`;
          val.textContent = KV.pct(v);
          track.append(bar); bw.append(track, val); td.append(bw);
        } else {
          const s = document.createElement('span');
          s.textContent = v == null ? '' : c.t === 'money' ? KV.money(v) : c.t === 'pct' ? KV.pct(v) : c.t === 'int' ? KV.f0(v)
            : c.t === 'chg' ? KV.unit().f(v) : c.t === 'date' ? KV.dmy(v) : String(v);
          if (c.t === 'chg' && v != null) s.className = v < 0 ? 'kv-neg' : '';
          td.append(s);
        }
        tr.append(td);
      });
      tbody.append(tr);
      shown++;
    });
    if (!shown) { KV.failRow(tbody, 'empty'); if (o.empty) tbody.querySelector('td').textContent = o.empty; }
  };

  // ───────────── Phần dùng chung ─────────────
  dash.draw('kpi', (el) => {
    const d = dash.data(el.dataset.source);
    if (d.status === 'loading') { el.textContent = '—'; return; }
    el.classList.remove('dash-skeleton');
    const row = d.status === 'ok' && d.data && d.data[0];
    if (!row) { el.textContent = '—'; return; }
    const v = row[el.dataset.field];
    const f = el.dataset.fmt;
    el.classList.remove('kv-up', 'kv-down');
    if (f === 'money') el.textContent = KV.money(v) || '—';
    else if (f === 'pct') el.textContent = KV.pct(v) || '—';
    else if (f === 'int') el.textContent = ok(v) ? KV.f0(v) : '—';
    else if (f === 'chg') { el.textContent = KV.chg(v); if (ok(v) && v !== 0) el.classList.add(v > 0 ? 'kv-up' : 'kv-down'); }
    else el.textContent = v == null || v === '' ? '—' : String(v);
  });

  dash.draw('donvi', (el) => { el.textContent = KV.unit().ten; });

  dash.draw('khoang', (el) => {
    const d = dash.data('tuan');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    el.classList.remove('dash-skeleton');
    const W = dash.params().tuan ?? d3.max(d.data, (r) => r.Tuan);
    const t = d.data.find((r) => r.Tuan === W);
    if (!t) { el.textContent = '—'; return; }
    const mk = (f) => {
      const s = document.createElement('span');
      s.dataset.source = 'tuan'; s.dataset.field = f; s.dataset.where = 'Tuan=' + W;
      s.textContent = KV.dmy(t[f]);
      return s;
    };
    el.replaceChildren(mk('TuNgay'), document.createTextNode(' – '), mk('DenNgay'));
  });

  dash.draw('tuanSel', (sel) => {
    const d = dash.data('tuan');
    const rows = d.status === 'ok' ? d3.sort(d.data, (r) => -r.Tuan) : [];
    const W = dash.params().tuan ?? d3.max(rows, (r) => r.Tuan);
    sel.replaceChildren(...rows.map((r) => new Option(`${r.MaTuan} · ${KV.dmy(r.TuNgay).slice(0, 5)} – ${KV.dmy(r.DenNgay)}`, String(r.Tuan))));
    if (W != null) sel.value = String(W);
    sel.onchange = () => dash.setParams({ tuan: Number(sel.value) });
  });

  dash.draw('loc', (sel) => {
    const list = sel.dataset.list, d = dash.data(list), key = sel.dataset.param;
    const rows = d.status === 'ok' ? d.data : [];
    const opts = rows.map((r) => (list === 'kho' ? [r.MaKho, r.TenKho] : [r.MaCT, r.CongTrinh]));
    sel.replaceChildren(new Option(sel.dataset.all, ''), ...opts.map(([v, t]) => new Option(t, v)));
    sel.value = dash.params()[key] ?? '';
    sel.onchange = () => dash.setParams({ [key]: sel.value });
  });

  // ───────────── Tổng quan ─────────────
  dash.draw('tq_cot', (el) => {
    if (KV.wait(el, 'tq_tuan')) return;
    KV.columns(el, {
      label: 'Cột nhóm: tổng nhập và tổng xuất mỗi tuần trong 12 tuần',
      data: dash.data('tq_tuan').data.map((r) => ({ x: r.nhan, chon: r.chon, Tuan: r.Tuan, v: { nhap: r.tongNhap, xuat: r.tongXuat } })),
      series: [{ key: 'nhap', label: 'Tổng nhập', color: KV.C.wine }, { key: 'xuat', label: 'Tổng xuất', color: KV.C.teal }],
      dim: true, h: 250, tipTitle: (d) => `Tuần ${d.Tuan}`, onClick: (d) => dash.setParams({ tuan: d.Tuan }),
    });
  });
  dash.draw('tq_buoc', (el) => {
    if (KV.wait(el, 'tq_buoc')) return;
    KV.waterfall(el, { label: 'Thác nước: tồn đầu kỳ, cộng nhập, trừ xuất, ra tồn cuối kỳ của tuần chọn', data: dash.data('tq_buoc').data, h: 250 });
  });
  dash.draw('tq_bang', (tb) => {
    if (KV.wait(tb, 'tq_tuan')) return;
    const rows = d3.sort(dash.data('tq_tuan').data, (r) => -r.Tuan).map((r) => ({ ...r, key: r.Tuan, cap: 1 }));
    const W = rows.find((r) => r.chon)?.Tuan;
    KV.rows(tb, {
      rows, sel: W, selField: 'Tuan', onClick: (r) => dash.setParams({ tuan: r.Tuan }),
      cols: [{ f: 'nhan', t: 'text' }, { f: 'TuNgay', t: 'date' }, { f: 'tonDau', t: 'money' }, { f: 'muaNCC', t: 'money' }, { f: 'traVe', t: 'money' },
        { f: 'tongXuat', t: 'money' }, { f: 'bienDong', t: 'chg' }, { f: 'tonCuoi', t: 'money' }, { f: 'tonLau', t: 'money' }, { f: 'dichVu', t: 'money' }],
    });
  });

  // ───────────── Tồn kho ─────────────
  dash.draw('tk_nhom', (el) => {
    if (KV.wait(el, 'tk_nhom')) return;
    KV.treemap(el, {
      label: 'Treemap: giá trị tồn của 7 nhóm lớn nhất và phần còn lại', h: 292,
      data: dash.data('tk_nhom').data.map((r) => ({ name: r.nhom, value: r.giaTri })), color: (d, i) => KV.pal[i % KV.pal.length],
    });
  });
  dash.draw('tk_kho', (el) => {
    if (KV.wait(el, 'tk_kho')) return;
    const rows = dash.data('tk_kho').data;
    const kho = [...new Map(rows.map((r) => [r.MaKho, r.tenKho]))];
    const data = d3.groups(rows, (r) => r.Tuan).map(([t, g]) => ({ x: 'T' + t, Tuan: t, chon: g[0].chon, v: Object.fromEntries(g.map((r) => [r.MaKho, r.giaTri])) }));
    KV.columns(el, {
      label: 'Cột chồng: tồn cuối mỗi tuần tách theo kho', data, stacked: true, h: 252, tipTitle: (d) => `Tuần ${d.Tuan}`,
      series: kho.map(([k, t], i) => ({ key: k, label: t, color: [KV.C.wine, KV.C.teal, KV.C.orange][i % 3] })),
    });
  });
  dash.draw('tk_bang', (tb) => {
    if (KV.wait(tb, 'tk_bang')) return;
    KV.rows(tb, { rows: dash.data('tk_bang').data, open: 'tk', draw: 'tk_bang',
      cols: [{ f: 'ten', t: 'text' }, { f: 'giaTri', t: 'money' }, { f: 'tyTrong', t: 'bar' }, { f: 'soMH', t: 'int' }] });
  });

  // ───────────── Nhập kho ─────────────
  dash.draw('nk_ncc', (el) => {
    if (KV.wait(el, 'nk_ncc')) return;
    KV.pareto(el, {
      label: 'Pareto: tiền nhập theo nhà cung cấp và tỷ lệ cộng dồn', barLabel: 'Nhập NCC', lineLabel: 'Tỷ trọng lũy kế', h: 272,
      data: dash.data('nk_ncc').data.map((r) => ({ code: r.MaNCC, name: r.ten, value: r.giaTri, cum: r.luyKe })),
    });
  });
  dash.draw('nk_trave', (el) => {
    if (KV.wait(el, 'nk_trave')) return;
    KV.hbars(el, {
      label: 'Thanh ngang: tiền hàng trả về theo công trình', values: true, rowH: 56, minH: 200, empty: 'Không có hàng trả về trong tuần này.',
      data: dash.data('nk_trave').data.map((r) => ({ label: r.congTrinh, segs: [{ label: 'Trả về', value: r.giaTri, color: KV.C.wine }] })),
    });
  });
  dash.draw('nk_bang', (tb) => {
    if (KV.wait(tb, 'nk_bang')) return;
    KV.rows(tb, { rows: dash.data('nk_bang').data, open: 'nk-' + (dash.params().nhapTab || 'ncc'), draw: 'nk_bang',
      cols: [{ f: 'ten', t: 'text' }, { f: 'giaTri', t: 'money' }, { f: 'tyTrong', t: 'bar' }, { f: 'kho', t: 'text' }, { f: 'soLuong', t: 'int' }] });
  });

  // ───────────── Xuất kho ─────────────
  dash.draw('xk_heat', (tbl) => {
    if (KV.wait(tbl, 'xk_heat')) return;
    tbl.replaceChildren();
    const rows = dash.data('xk_heat').data, p = dash.params();
    const weeks = rows.length ? Object.keys(rows[0]).filter((k) => /^T\d+$/.test(k)) : [];
    const vals = rows.flatMap((r) => weeks.map((k) => r[k]));
    const lo = d3.min(vals) ?? 0, hi = d3.max(vals) ?? 1;
    const col = d3.scaleLinear([lo, hi], ['#FBF0F2', '#CF7C93']).interpolate(d3.interpolateRgb).clamp(true);
    const Wsel = 'T' + (p.tuan ?? d3.max(weeks.map((k) => +k.slice(1))));
    const thead = document.createElement('thead'), hr = document.createElement('tr');
    const h0 = document.createElement('th'); h0.dataset.field = 'congTrinh'; h0.textContent = 'Công trình'; hr.append(h0);
    weeks.forEach((k) => { const th = document.createElement('th'); th.dataset.field = k; th.textContent = k; if (k === Wsel) th.className = 'kv-colsel'; hr.append(th); });
    thead.append(hr);
    const tbody = document.createElement('tbody');
    rows.forEach((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.MaCT;
      if (p.ctXk === r.MaCT) tr.className = 'kv-sel';
      const c0 = document.createElement('td'); c0.textContent = r.congTrinh; c0.className = 'kv-rowh'; tr.append(c0);
      weeks.forEach((k) => {
        const td = document.createElement('td'); td.className = 'kv-num kv-heatcell' + (k === Wsel ? ' kv-colsel' : '');
        td.style.background = col(r[k]); td.style.color = '#2B2F3A';
        td.textContent = KV.unit().f(r[k]);
        td.title = `${r.congTrinh} · ${k}: ${KV.money(r[k])}`;
        td.addEventListener('click', () => dash.setParams({ ctXk: p.ctXk === r.MaCT ? '' : r.MaCT }));
        tr.append(td);
      });
      tbody.append(tr);
    });
    tbl.append(thead, tbody);
  });
  dash.draw('xk_bang', (tb) => {
    if (KV.wait(tb, 'xk_bang')) return;
    const ct = dash.params().ctXk;
    const open = (KV.open.xk ||= new Set());
    if (ct) open.add(ct);
    KV.rows(tb, { rows: dash.data('xk_bang').data, open: 'xk', draw: 'xk_bang',
      cols: [{ f: 'ten', t: 'text' }, { f: 'giaTri', t: 'money' }, { f: 'tyTrong', t: 'bar' }, { f: 'traVe', t: 'money' }, { f: 'dichVu', t: 'money' }] });
  });
  dash.draw('xk_baotri', (tb) => {
    if (KV.wait(tb, 'xk_baotri')) return;
    KV.rows(tb, { rows: dash.data('xk_baotri').data.map((r) => ({ ...r, key: r.MaBaoTri, cap: 1 })),
      cols: [{ f: 'MaBaoTri', t: 'text' }, { f: 'vatTu', t: 'text' }, { f: 'soLuong', t: 'int' }], empty: 'Không có phiếu chờ định giá trong tuần này.' });
  });

  // ───────────── Dịch vụ ngoài ─────────────
  const DVC = [KV.C.wine, KV.C.purple, KV.C.teal, KV.C.orange, KV.C.rose, KV.C.slate];
  const loaiDV = () => d3.sort([...new Set((dash.data('dv_tuan').data || []).map((r) => r.LoaiDV))]);
  dash.draw('dv_tuan', (el) => {
    if (KV.wait(el, 'dv_tuan')) return;
    const rows = dash.data('dv_tuan').data, loai = loaiDV();
    const data = d3.groups(rows, (r) => r.Tuan).map(([t, g]) => ({ x: 'T' + t, Tuan: t, chon: g[0].chon, v: Object.fromEntries(g.map((r) => [r.LoaiDV, r.giaTri])) }));
    KV.columns(el, { label: 'Cột chồng: chi phí dịch vụ mỗi tuần theo loại dịch vụ', data, stacked: true, h: 252, tipTitle: (d) => `Tuần ${d.Tuan}`,
      series: loai.map((l, i) => ({ key: l, label: l, color: DVC[i % DVC.length] })) });
  });
  dash.draw('dv_ct', (el) => {
    if (KV.wait(el, 'dv_ct', 'dv_tuan')) return;
    const loai = loaiDV(), rows = dash.data('dv_ct').data;
    const coMat = loai.filter((l) => rows.some((r) => r.LoaiDV === l));
    const data = d3.sort(d3.groups(rows, (r) => r.congTrinh), ([t]) => t).map(([t, g]) => ({
      label: t, segs: coMat.map((l) => ({ label: l, value: d3.sum(g.filter((r) => r.LoaiDV === l), (r) => r.giaTri), color: DVC[loai.indexOf(l) % DVC.length] })),
    }));
    KV.hbars(el, { label: 'Thanh ngang chồng: chi phí dịch vụ tuần chọn theo công trình và loại dịch vụ', data, axis: true, rowH: 62, minH: 200, pad: 0.22,
      legend: coMat.map((l) => [l, DVC[loai.indexOf(l) % DVC.length]]), empty: 'Không có chi phí dịch vụ trong tuần này.' });
  });
  dash.draw('dv_bang', (tb) => {
    if (KV.wait(tb, 'dv_bang')) return;
    KV.rows(tb, { rows: dash.data('dv_bang').data.map((r) => ({ ...r, key: r.SoPhieu, cap: 1 })),
      cols: [{ f: 'congTrinh', t: 'text' }, { f: 'giaTri', t: 'money' }, { f: 'LoaiDV', t: 'text' }, { f: 'tyTrong', t: 'bar' }], empty: 'Không có chi phí dịch vụ trong tuần này.' });
  });

  // ───────────── Sử dụng nhiều ─────────────
  dash.draw('sd_doi', (el) => {
    if (KV.wait(el, 'sd_doi')) return;
    KV.hbars(el, { label: 'Thanh ngang âm dương: 3 vật tư tăng và 3 vật tư giảm giá trị xuất nhiều nhất so với tuần trước', values: true, rowH: 40, minH: 200,
      empty: 'Tuần chọn là tuần đầu tiên, chưa có tuần trước để so sánh.',
      data: dash.data('sd_doi').data.map((r) => ({ label: r.ten, segs: [{ label: 'Thay đổi', value: r.thayDoi, color: KV.C.teal }] })) });
  });
  dash.draw('sd_cocau', (el) => {
    if (KV.wait(el, 'sd_cocau')) return;
    KV.donut(el, { label: 'Biểu đồ vành khuyên: tỷ trọng nhóm dùng nhiều và phần còn lại trong tổng xuất', h: 262, valueLabel: 'Giá trị xuất',
      data: dash.data('sd_cocau').data.map((r) => ({ name: r.nhom, value: r.giaTri, pct: r.pct })), colors: [KV.C.wine, KV.C.teal] });
  });
  dash.draw('sd_bang', (tb) => {
    if (KV.wait(tb, 'sd_bang')) return;
    KV.rows(tb, { rows: dash.data('sd_bang').data, open: 'sd', draw: 'sd_bang',
      cols: [{ f: 'ten', t: 'text' }, { f: 'giaTri', t: 'money' }, { f: 'tyTrong', t: 'bar' }, { f: 'thayDoi', t: 'chg' }, { f: 'soLuong', t: 'int' }] });
  });

  // ───────────── Tồn lâu ─────────────
  const NAMC = [KV.C.wine, KV.C.teal, KV.C.orange, KV.C.purple];
  dash.draw('tl_lo', (el) => {
    if (KV.wait(el, 'tl_lo')) return;
    const rows = dash.data('tl_lo').data;
    const nams = d3.sort([...new Set(rows.map((r) => r.nam))]);
    KV.scatter(el, { label: 'Biểu đồ phân tán: số lượng và giá trị từng lô tồn lâu, tô màu theo năm ghi nhận', h: 268, pick: dash.params().namTl,
      groups: nams.map((n, i) => ({ key: n, label: String(n), color: NAMC[i % NAMC.length] })),
      data: rows.map((r) => ({ x: r.soLuong, y: r.giaTri, group: r.nam, r })),
      tip: (d) => [d.r.ten, `${d.r.MaLo} · ghi nhận ${d.r.nam}`, `Số lượng: ${KV.f0(d.r.soLuong)} ${d.r.dvt}`, `Giá trị: ${KV.money(d.r.giaTri)}`] });
  });
  dash.draw('tl_nam', (tb) => {
    if (KV.wait(tb, 'tl_nam')) return;
    const pick = dash.params().namTl;
    KV.rows(tb, { rows: dash.data('tl_nam').data.map((r) => ({ ...r, key: r.nam, cap: 1 })), sel: pick, selField: 'nam',
      onClick: (r) => dash.setParams({ namTl: pick === r.nam ? '' : r.nam }),
      cols: [{ f: 'nam', t: 'text' }, { f: 'soLo', t: 'int' }, { f: 'giaTri', t: 'money' }] });
  });
  dash.draw('tl_bang', (tb) => {
    if (KV.wait(tb, 'tl_bang')) return;
    KV.rows(tb, { rows: dash.data('tl_bang').data.map((r) => ({ ...r, key: r.MaLo, cap: 1 })),
      cols: [{ f: 'ten', t: 'text' }, { f: 'giaTri', t: 'money' }, { f: 'soLuong', t: 'int' }, { f: 'dvt', t: 'text' }, { f: 'ghiNhan', t: 'date' }, { f: 'ghiChu', t: 'text' }] });
  });

  // ───────────── Điều hướng, nút và in ─────────────
  const pages = () => [...document.querySelectorAll('.kv-page')];
  function show(id, link) {
    pages().forEach((s) => { s.hidden = s.id !== id; });
    document.querySelectorAll('.kv-nav').forEach((b) => {
      const on = b.dataset.page === id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    if (link) dash.setLink(id);
  }
  document.querySelectorAll('.kv-nav').forEach((b) => b.addEventListener('click', () => show(b.dataset.page, true)));
  document.querySelectorAll('.kv-reset').forEach((b) => b.addEventListener('click', () => dash.resetParams()));
  document.querySelectorAll('.kv-unit').forEach((s) => s.addEventListener('change', () => dash.setParams({ donvi: s.value })));
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => dash.setParams({ nhapTab: b.dataset.tab })));
  dash.onData(() => {
    const p = dash.params(), tab = p.nhapTab || 'ncc';
    document.querySelectorAll('.kv-unit').forEach((s) => { if (document.activeElement !== s) s.value = p.donvi || 'trieu'; });
    document.querySelectorAll('[data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    document.querySelectorAll('[data-tabtext]').forEach((s) => { s.hidden = s.dataset.tabtext !== tab; });
  });
  let start = 'tong-quan';
  try {
    const h = decodeURIComponent(location.hash.slice(1));
    const target = h && document.getElementById(h);
    const sec = target && target.closest('.kv-page');
    if (sec) start = sec.id;
  } catch (e) { /* bỏ qua địa chỉ lạ */ }
  show(start, false);
  let truocIn = null;
  window.addEventListener('beforeprint', () => { if (truocIn) return; truocIn = pages().map((s) => s.hidden); pages().forEach((s) => { s.hidden = false; }); });
  window.addEventListener('afterprint', () => { if (!truocIn) return; pages().forEach((s, i) => { s.hidden = truocIn[i]; }); truocIn = null; });
})();
