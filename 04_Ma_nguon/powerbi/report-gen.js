// Builds the PBIR parts for the "Kho vat tu - Bao cao tuan" report.
// Runs in node (to check, and to draw page backgrounds) and in the Power BI page (to publish).
//   KVR.layout()      -> per-page frame spec (cards, titles, icons) for bg-gen.js
//   KVR.build(base)   -> { path: object } for every JSON part
(function (root) {
  const BLUE = '#1F5AA6', NAVY = '#123E75', SKY = '#5AA6E0', INK = '#1F2A37', MUTED = '#6B7785', ORANGE = '#E07B39';
  const W34 = "'2026-W34  17/08 – 23/08/2026'";
  const VC = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.17.0/schema.json';
  const PG = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.2.0/schema.json';
  // Icon chip colours, cycled over the KPI tiles and cards of each page: [tint, stroke].
  const CHIPS = [['#E1EEFB', '#1F5AA6'], ['#DDF3F0', '#1F8A80'], ['#FDF0DA', '#C27C0E'], ['#ECE8FA', '#6B54C6'], ['#FBE6DE', '#C8582A'], ['#E0F2FB', '#2286C3']];

  const lit = (v) => ({ expr: { Literal: { Value: v } } });
  const str = (s) => lit("'" + String(s).replace(/'/g, "''") + "'");
  const num = (n) => lit(n + 'D');
  const bool = (b) => lit(b ? 'true' : 'false');
  const col = (c) => ({ solid: { color: str(c) } });

  const M = (t, p) => ({ Measure: { Expression: { SourceRef: { Entity: t } }, Property: p } });
  const C = (t, p) => ({ Column: { Expression: { SourceRef: { Entity: t } }, Property: p } });
  const ref = (f) => { const k = f.Measure || f.Column; return k.Expression.SourceRef.Entity + '.' + k.Property; };
  const proj = (f, name) => {
    const k = f.Measure || f.Column;
    const p = { field: f, queryRef: ref(f), nativeQueryRef: k.Property };
    if (name) p.displayName = name;
    return p;
  };
  const role = (...items) => ({ projections: items.map((it) => (Array.isArray(it) ? proj(it[0], it[1]) : proj(it))) });

  const F = {
    tuan: C('DM_Tuan', 'NhanTuan'), maTuan: C('DM_Tuan', 'MaTuan'),
    kho: C('DM_Kho', 'TenKho'), ct: C('DM_CongTrinh', 'CongTrinh'), ncc: C('DM_NCC', 'NhaCungCap'),
    vt: C('DM_VatTu', 'TenVatTu'), nhomVT: C('DM_VatTu', 'NhomVT'), dvt: C('DM_VatTu', 'DVT'),
    nhom7: C('F_TonKho', 'NhomTop7'), nguon: C('F_Nhap', 'NguonNhap'), nhomSD: C('F_Xuat', 'NhomSuDung'),
    loaiDV: C('F_DichVu', 'LoaiDV'), soPhieuDV: C('F_DichVu', 'SoPhieu'),
    btMa: C('F_BaoTri', 'MaBaoTri'), btSL: C('F_BaoTri', 'SoLuong'), btTT: C('F_BaoTri', 'TrangThai'),
    lo: C('F_TonLau', 'MaLo'), nam: C('F_TonLau', 'NamGhiNhan'), ghiChu: C('F_TonLau', 'GhiChu'), phamVi: C('F_TonLau', 'PhamVi'),
    buoc: C('Buoc', 'Buoc'), giaTriBuoc: M('Buoc', 'Giá trị bước'),
  };
  const tk = (p) => M('F_TonKho', p), nk = (p) => M('F_Nhap', p), xk = (p) => M('F_Xuat', p),
    dv = (p) => M('F_DichVu', p), tl = (p) => M('F_TonLau', p);

  const keep = (name, field, values) => {
    const k = field.Column;
    return {
      name, field, type: 'Categorical',
      filter: {
        Version: 2,
        From: [{ Name: 'f', Entity: k.Expression.SourceRef.Entity, Type: 0 }],
        Where: [{ Condition: { In: { Expressions: [{ Column: { Expression: { SourceRef: { Source: 'f' } }, Property: k.Property } }], Values: values.map((v) => [{ Literal: { Value: "'" + v + "'" } }]) } } }],
      },
    };
  };

  function container(o) {
    const pad = o.pad == null ? 2 : o.pad;
    const vco = {
      background: [{ properties: { show: bool(!!o.bg), color: col(o.bg || '#FFFFFF'), transparency: num(o.bgT || 0) } }],
      border: [{ properties: { show: bool(false) } }],
      dropShadow: [{ properties: { show: bool(false) } }],
      padding: [{ properties: { top: num(pad), bottom: num(pad), left: num(pad), right: num(pad) } }],
      title: [{ properties: { show: bool(false) } }],
      visualHeader: [{ properties: { show: bool(o.header !== false) } }],
    };
    if (o.link) vco.visualLink = [{ properties: { show: bool(true), type: str('PageNavigation'), navigationSection: str(o.link) } }];
    if (o.tooltip) vco.visualTooltip = [{ properties: { show: bool(false) } }];
    const visual = { visualType: o.type, drillFilterOtherVisuals: true, visualContainerObjects: vco };
    if (o.query) visual.query = { queryState: o.query };
    if (o.sort) visual.query.sortDefinition = { sort: o.sort.map(([f, d]) => ({ field: f, direction: d || 'Descending' })), isDefaultSort: true };
    if (o.objects) visual.objects = o.objects;
    if (o.sync) visual.syncGroup = { groupName: o.sync, fieldChanges: true, filterChanges: true };
    const v = { $schema: VC, name: o.name, position: { x: o.x, y: o.y, z: o.z || 0, height: o.h, width: o.w, tabOrder: o.z || 0 }, visual };
    if (o.filters) v.filterConfig = { filters: o.filters };
    return v;
  }

  // Page grid: 1280 x 720, a 200 px sidebar on the left.
  const SB = 200;
  const L = { m: SB + 16, gap: 14, kpiY: 76, kpiH: 96, r2Y: 186, r2H: 258, r3Y: 458, r3H: 250 };
  const fullW = 1280 - L.m - 16, halfW = (fullW - L.gap) / 2, kpiW = fullW / 4, x2 = L.m + halfW + L.gap;
  const NAV = [
    { sec: 'VẬN HÀNH' }, { id: 'tongquan', t: 'Tổng quan', icon: 'grid' }, { id: 'tonkho', t: 'Tồn kho', icon: 'box' },
    { id: 'nhapkho', t: 'Nhập kho', icon: 'download' }, { id: 'xuatkho', t: 'Xuất kho', icon: 'upload' },
    { sec: 'PHÂN TÍCH' }, { id: 'dichvu', t: 'Dịch vụ ngoài', icon: 'wrench' }, { id: 'sudung', t: 'Sử dụng nhiều', icon: 'bars' },
    { id: 'tonlau', t: 'Tồn lâu', icon: 'clock' },
  ];
  // y of each nav row (centre), shared with bg-gen.js.
  const navRows = (() => { let y = 104; return NAV.map((n) => { const r = Object.assign({ y: y + (n.sec ? 6 : 0) }, n); y += n.sec ? 30 : 40; return r; }); })();

  function page(id, title, note, icon) {
    const P = { id, title, note, icon, visuals: [], interactions: [], z: 0, cards: [], kpis: [], chip: 0 };
    P.add = (o) => { o.z = P.z++; o.name = id + '_' + o.name; P.visuals.push(container(o)); return o.name; };
    // Sidebar buttons that open each page (the drawing of the sidebar is in the background).
    for (const n of navRows) if (n.id && n.id !== id) P.add({ name: 'nav_' + n.id, type: 'actionButton', x: 12, y: n.y - 17, w: SB - 24, h: 34, pad: 0, header: false, link: n.id,
      objects: { icon: [{ properties: { show: bool(false) } }], text: [{ properties: { show: bool(false) } }], fill: [{ properties: { show: bool(false) } }], outline: [{ properties: { show: bool(false) } }] } });
    P.slicer = P.add({
      name: 'tuan', type: 'slicer', x: 1280 - 16 - 340, y: 18, w: 340, h: 44, pad: 4, sync: 'TuanBaoCao', bg: '#FFFFFF',
      query: { Values: role([F.tuan, 'Tuần báo cáo']) },
      objects: {
        data: [{ properties: { mode: str('Dropdown') } }],
        selection: [{ properties: { singleSelect: bool(true), strictSingleSelect: bool(true), selectAllCheckboxEnabled: bool(false) } }],
        header: [{ properties: { show: bool(false) } }],
        items: [{ properties: { fontColor: col(NAVY), textSize: num(11) } }],
        general: [{ properties: { filter: { filter: {
          Version: 2, From: [{ Name: 'd', Entity: 'DM_Tuan', Type: 0 }],
          Where: [{ Condition: { In: { Expressions: [{ Column: { Expression: { SourceRef: { Source: 'd' } }, Property: 'NhanTuan' } }], Values: [[{ Literal: { Value: W34 } }]] } } }],
        } } } }],
      },
    });
    // KPI tile i of 4: frame + label + icon drawn in the background; the numbers are cards.
    P.kpi = (i, label, icon, main, sub, subLabel) => {
      const x = L.m + i * kpiW, hero = i === 0;
      P.kpis.push({ x, y: L.kpiY, w: kpiW, h: L.kpiH, label, icon, hero, chip: hero ? null : CHIPS[(i - 1) % CHIPS.length] });
      const mainW = sub ? kpiW * 0.58 : kpiW - 28;
      P.add({
        name: 'kpi' + i, type: 'card', x: x + 12, y: L.kpiY + 42, w: mainW, h: 46, pad: 0, header: false,
        query: { Values: role(main) },
        objects: {
          labels: [{ properties: { color: col(hero ? '#FFFFFF' : INK), fontSize: num(22), labelDisplayUnits: num(1), bold: bool(true) } }],
          categoryLabels: [{ properties: { show: bool(false) } }],
        },
      });
      if (sub) P.add({
        name: 'kpi' + i + 's', type: 'card', x: x + 12 + mainW, y: L.kpiY + 40, w: kpiW - mainW - 24, h: 50, pad: 0, header: false,
        query: { Values: role([sub, subLabel]) },
        objects: {
          labels: [{ properties: { color: col(hero ? '#FFFFFF' : BLUE), fontSize: num(12), labelDisplayUnits: num(1), bold: bool(true) } }],
          categoryLabels: [{ properties: { show: bool(true), color: col(hero ? '#D6E6FA' : MUTED), fontSize: num(8) } }],
        },
      });
    };
    // A white card with icon, title and note drawn in the background; the visual sits below the heading.
    P.card = (o) => {
      P.cards.push({ x: o.x, y: o.y, w: o.w, h: o.h, title: o.title, sub: o.subtitle, icon: o.icon, chip: CHIPS[P.chip++ % CHIPS.length] });
      return P.add(Object.assign({ header: !/tableEx|pivotTable/.test(o.type) }, o, { x: o.x + 10, y: o.y + 50, w: o.w - 20, h: o.h - 58 }));
    };
    P.allWeeks = (name) => P.interactions.push({ source: P.slicer, target: name, type: 'NoFilter' });
    return P;
  }

  const legendTop = { legend: [{ properties: { show: bool(true), position: str('Top'), fontSize: num(9) } }] };
  const axes = (o) => Object.assign({ categoryAxis: [{ properties: { showAxisTitle: bool(false), fontSize: num(8) } }], valueAxis: [{ properties: { showAxisTitle: bool(false), fontSize: num(8), labelDisplayUnits: num(1), gridlineStyle: str('dotted') } }] }, o || {});
  const tableStyle = (bars) => {
    const o = {
      columnHeaders: [{ properties: { fontColor: col(NAVY), backColor: col('#E8F0FA'), bold: bool(true), fontSize: num(10) } }],
      values: [{ properties: { fontSize: num(11), backColorSecondary: col('#F6F9FD') } }],
      grid: [{ properties: { rowPadding: num(3), outlineColor: col('#D5E1F0') } }],
      total: [{ properties: { backColor: col('#E8F0FA'), fontColor: col(NAVY) } }],
    };
    if (bars && bars.length) o.columnFormatting = bars.map((m) => ({
      properties: { dataBars: { positiveColor: col('#8DBDEB'), negativeColor: col('#F2A58A'), axisColor: col('#9AA8BD'), reverseDirection: bool(false), hideText: bool(false) } },
      selector: { metadata: ref(m) },
    }));
    return o;
  };
  const matrixStyle = (bars) => Object.assign({ rowHeaders: [{ properties: { fontSize: num(10), fontColor: col(INK) } }], subTotals: [{ properties: { backColor: col('#E8F0FA') } }] }, tableStyle(bars));
  const heat = (measure, color) => ({
    values: [{
      properties: { backColor: { solid: { color: { expr: { FillRule: {
        Input: measure,
        FillRule: { linearGradient2: { min: { color: { Literal: { Value: "'#F4F8FD'" } } }, max: { color: { Literal: { Value: "'" + color + "'" } } }, nullColoringStrategy: { strategy: { Literal: { Value: "'asZero'" } } } } },
      } } } } } },
      selector: { data: [{ dataViewWildcard: { matchingOption: 1 } }], metadata: ref(measure) },
    }],
  });
  const slicerKho = (P, label) => P.add({
    name: 'loc', type: 'slicer', x: 1280 - 16 - 340 - 14 - 190, y: 18, w: 190, h: 44, pad: 4, bg: '#FFFFFF',
    query: { Values: role([F.kho, label]) },
    objects: { data: [{ properties: { mode: str('Dropdown') } }], header: [{ properties: { show: bool(false) } }], items: [{ properties: { fontColor: col(NAVY), textSize: num(10) } }] },
  });

  function pages() {
    const out = [];

    let P = page('tongquan', 'Tổng quan', 'Nhập, xuất và tồn kho của tuần báo cáo · triệu đồng', 'grid');
    P.kpi(0, 'Tồn cuối kỳ', 'box', tk('Tồn cuối'), tk('% Tồn cuối so tuần trước'), 'so tuần trước');
    P.kpi(1, 'Tổng nhập', 'download', nk('Tổng nhập'), nk('% Nhập so tuần trước'), 'so tuần trước');
    P.kpi(2, 'Tổng xuất', 'upload', xk('Tổng xuất'), xk('% Xuất so tuần trước'), 'so tuần trước');
    P.kpi(3, 'Tồn lâu', 'clock', tl('Tồn lâu'), tl('% Tồn lâu so tuần trước'), 'so tuần trước');
    P.allWeeks(P.card({
      name: 'cot', type: 'clusteredColumnChart', x: L.m, y: L.r2Y, w: halfW, h: L.r2H, icon: 'chart',
      title: 'Nhập và xuất 12 tuần', subtitle: 'Triệu đồng · không theo ô chọn tuần',
      query: { Category: role([F.maTuan, 'Tuần']), Y: role(nk('Tổng nhập'), xk('Tổng xuất')) },
      objects: axes(legendTop),
    }));
    P.card({
      name: 'buoc', type: 'waterfallChart', x: x2, y: L.r2Y, w: halfW, h: L.r2H, icon: 'waterfall',
      title: 'Từ tồn đầu đến tồn cuối', subtitle: 'Tuần đang chọn · cộng nhập, trừ xuất',
      query: { Category: role([F.buoc, 'Bước']), Y: role([F.giaTriBuoc, 'Giá trị']) },
      sort: [[F.buoc, 'Ascending']],
      objects: axes({
        labels: [{ properties: { show: bool(true), labelDisplayUnits: num(1), fontSize: num(9) } }],
        sentimentColors: [{ properties: { increaseFill: col('#2FA58F'), decreaseFill: col(ORANGE), totalFill: col(NAVY) } }],
        legend: [{ properties: { show: bool(false) } }],
      }),
    });
    P.allWeeks(P.card({
      name: 'bang', type: 'tableEx', x: L.m, y: L.r3Y, w: fullW, h: L.r3H, icon: 'table',
      title: 'Cân đối nhập, xuất và tồn kho', subtitle: 'Mỗi dòng là một tuần',
      query: { Values: role([F.tuan, 'Tuần'], tk('Tồn đầu'), [nk('Nhập NCC'), 'Mua NCC'], nk('Trả về'), xk('Tổng xuất'), tk('Tồn cuối'), tl('Tồn lâu'), [dv('Dịch vụ ngoài'), 'Dịch vụ']) },
      sort: [[F.tuan, 'Ascending']],
      objects: Object.assign(tableStyle(), { total: [{ properties: { totals: bool(false) } }] }),
    }));
    out.push(P);

    P = page('tonkho', 'Tồn kho', 'Giá trị tồn cuối kỳ theo nhóm, kho và mặt hàng · triệu đồng', 'box');
    P.kpi(0, 'Tồn cuối kỳ', 'box', tk('Tồn cuối'), tk('Số kho'), 'kho');
    P.kpi(1, 'Số mặt hàng tồn', 'hash', tk('Số mặt hàng tồn'));
    P.kpi(2, 'Chưa phân nhóm', 'tag', tk('Chưa phân nhóm'), tk('% Chưa phân nhóm'), 'tổng tồn');
    P.kpi(3, 'Tồn lâu', 'clock', tl('Tồn lâu'), tl('% Tồn lâu trong tồn kho'), 'tổng tồn');
    P.card({
      name: 'nhom', type: 'treemap', x: L.m, y: L.r2Y, w: halfW, h: L.r2H, icon: 'layers',
      title: 'Giá trị tồn theo nhóm', subtitle: '7 nhóm lớn nhất và phần còn lại',
      query: { Group: role([F.nhom7, 'Nhóm']), Values: role(tk('Tồn cuối')) },
      objects: { labels: [{ properties: { show: bool(true), labelDisplayUnits: num(1) } }], legend: [{ properties: { show: bool(false) } }] },
    });
    P.allWeeks(P.card({
      name: 'kho', type: 'columnChart', x: x2, y: L.r2Y, w: halfW, h: L.r2H, icon: 'warehouse',
      title: 'Phân bổ theo kho', subtitle: '12 tuần · triệu đồng',
      query: { Category: role([F.maTuan, 'Tuần']), Y: role(tk('Tồn cuối')), Series: role([F.kho, 'Kho']) },
      objects: axes(legendTop),
    }));
    slicerKho(P, 'Kho');
    P.card({
      name: 'bang', type: 'pivotTable', x: L.m, y: L.r3Y, w: fullW, h: L.r3H, icon: 'list',
      title: 'Tồn theo nhóm và mặt hàng', subtitle: 'Chọn dấu + để xem vật tư',
      query: { Rows: role([F.nhomVT, 'Nhóm'], [F.vt, 'Vật tư']), Values: role([tk('Tồn cuối'), 'Giá trị tồn'], [tk('Tỷ trọng tồn'), 'Tỷ trọng'], [tk('Số mặt hàng tồn'), 'Số mặt hàng']) },
      sort: [[tk('Tồn cuối')]],
      objects: matrixStyle([tk('Tỷ trọng tồn')]),
    });
    out.push(P);

    P = page('nhapkho', 'Nhập kho', 'Nhập từ nhà cung cấp và hàng công trình trả về · triệu đồng', 'download');
    P.kpi(0, 'Tổng nhập', 'download', nk('Tổng nhập'), nk('% Nhập so tuần trước'), 'so tuần trước');
    P.kpi(1, 'Nhập từ NCC', 'factory', nk('Nhập NCC'), nk('Số NCC'), 'nhà cung cấp');
    P.kpi(2, 'Công trình trả về', 'undo', nk('Trả về'), nk('Số CT trả về'), 'công trình');
    P.kpi(3, 'Top 3 nhà cung cấp', 'star', nk('Tỷ trọng top 3 NCC'));
    P.card({
      name: 'ncc', type: 'lineClusteredColumnComboChart', x: L.m, y: L.r2Y, w: halfW, h: L.r2H, icon: 'trend',
      title: 'Mức tập trung nhà cung cấp', subtitle: 'Tiền nhập theo nhà cung cấp và tỷ lệ lũy kế',
      query: { Category: role([F.ncc, 'Nhà cung cấp']), Y: role(nk('Nhập NCC')), Y2: role([nk('Lũy kế NCC %'), 'Lũy kế']) },
      sort: [[nk('Nhập NCC')]],
      objects: axes(Object.assign({ dataPoint: [{ properties: { fill: col(BLUE) } }, { properties: { fill: col(ORANGE) }, selector: { metadata: ref(nk('Lũy kế NCC %')) } }] }, legendTop)),
    });
    P.card({
      name: 'trave', type: 'clusteredBarChart', x: x2, y: L.r2Y, w: halfW, h: L.r2H, icon: 'undo',
      title: 'Hàng công trình trả về', subtitle: 'Triệu đồng · theo công trình',
      query: { Category: role([F.ct, 'Công trình']), Y: role(nk('Trả về')) },
      sort: [[nk('Trả về')]],
      objects: axes({ labels: [{ properties: { show: bool(true), labelDisplayUnits: num(1) } }], dataPoint: [{ properties: { fill: col('#2FA58F') } }] }),
    });
    slicerKho(P, 'Kho nhận');
    P.card({
      name: 'bang', type: 'pivotTable', x: L.m, y: L.r3Y, w: fullW, h: L.r3H, icon: 'list',
      title: 'Chi tiết nhập kho', subtitle: 'Nguồn nhập → nhà cung cấp → vật tư',
      query: { Rows: role([F.nguon, 'Nguồn'], [F.ncc, 'Nhà cung cấp'], [F.vt, 'Vật tư']), Values: role([nk('Tổng nhập'), 'Giá trị nhập'], [nk('Tỷ trọng nhập'), 'Tỷ trọng'], [nk('Số lượng nhập'), 'Số lượng']) },
      sort: [[nk('Tổng nhập')]],
      objects: matrixStyle([nk('Tỷ trọng nhập')]),
    });
    out.push(P);

    P = page('xuatkho', 'Xuất kho', 'Xuất vật tư cho công trình · triệu đồng', 'upload');
    P.kpi(0, 'Tổng xuất', 'upload', xk('Tổng xuất'), xk('Số công trình xuất'), 'công trình');
    P.kpi(1, 'Xuất nhiều nhất', 'building', xk('Xuất CT lớn nhất'), xk('CT xuất nhiều nhất'), 'công trình');
    P.kpi(2, 'Hàng trả về', 'undo', nk('Trả về'));
    P.kpi(3, 'Dịch vụ ngoài', 'wrench', dv('Dịch vụ ngoài'));
    P.allWeeks(P.card({
      name: 'nhiet', type: 'pivotTable', x: L.m, y: L.r2Y, w: fullW, h: L.r2H, icon: 'flame',
      title: 'Cường độ xuất hàng qua 12 tuần', subtitle: 'Màu đậm là giá trị xuất cao · không theo ô chọn tuần',
      query: { Rows: role([F.ct, 'Công trình']), Columns: role([F.maTuan, 'Tuần']), Values: role([xk('Tổng xuất'), 'Xuất']) },
      objects: Object.assign(matrixStyle(), heat(xk('Tổng xuất'), '#3B7DD0'), { subTotals: [{ properties: { rowSubtotals: bool(false), columnSubtotals: bool(false) } }] }),
    }));
    P.card({
      name: 'bang', type: 'tableEx', x: L.m, y: L.r3Y, w: 640, h: L.r3H, icon: 'building',
      title: 'Đối chiếu công trình', subtitle: 'Trả về và dịch vụ chỉ có ở cấp công trình',
      query: { Values: role([F.ct, 'Công trình'], [xk('Tổng xuất'), 'Xuất kho'], [xk('Tỷ trọng xuất'), 'Tỷ trọng'], nk('Trả về'), [dv('Dịch vụ ngoài'), 'Dịch vụ']) },
      sort: [[xk('Tổng xuất')]],
      objects: tableStyle([xk('Tỷ trọng xuất')]),
    });
    P.card({
      name: 'baotri', type: 'tableEx', x: L.m + 640 + L.gap, y: L.r3Y, w: fullW - 640 - L.gap, h: L.r3H, icon: 'alert',
      title: 'Phiếu bảo trì chưa định giá', subtitle: 'Chưa có đơn giá nên chưa có tiền',
      query: { Values: role([F.btMa, 'Phiếu'], [F.vt, 'Vật tư'], [F.btSL, 'SL']) },
      filters: [keep('chodinhgia', F.btTT, ['Chờ định giá'])],
      objects: tableStyle(),
    });
    out.push(P);

    P = page('dichvu', 'Dịch vụ ngoài', 'Chi phí thuê ngoài, theo dõi riêng với xuất vật tư · triệu đồng', 'wrench');
    P.kpi(0, 'Tổng chi phí', 'coins', dv('Dịch vụ ngoài'));
    P.kpi(1, 'Công trình', 'building', dv('Số CT dịch vụ'), dv('Số dòng dịch vụ'), 'dòng dịch vụ');
    P.kpi(2, 'Loại dịch vụ', 'wrench', dv('Số loại dịch vụ'));
    P.kpi(3, 'Chi phí lớn nhất', 'star', dv('Chi phí DV lớn nhất'), dv('CT dịch vụ lớn nhất'), 'công trình');
    P.allWeeks(P.card({
      name: 'tuan12', type: 'columnChart', x: L.m, y: L.r2Y, w: halfW, h: L.r2H, icon: 'calendar',
      title: 'Chi phí theo loại dịch vụ', subtitle: '12 tuần · triệu đồng',
      query: { Category: role([F.maTuan, 'Tuần']), Y: role(dv('Dịch vụ ngoài')), Series: role([F.loaiDV, 'Loại dịch vụ']) },
      objects: axes(legendTop),
    }));
    P.card({
      name: 'ct', type: 'barChart', x: x2, y: L.r2Y, w: halfW, h: L.r2H, icon: 'building',
      title: 'Chi phí theo công trình', subtitle: 'Tuần đang chọn · tách theo loại dịch vụ',
      query: { Category: role([F.ct, 'Công trình']), Y: role(dv('Dịch vụ ngoài')), Series: role([F.loaiDV, 'Loại dịch vụ']) },
      sort: [[dv('Dịch vụ ngoài')]],
      objects: axes(legendTop),
    });
    P.card({
      name: 'bang', type: 'tableEx', x: L.m, y: L.r3Y, w: fullW, h: L.r3H, icon: 'list',
      title: 'Chi tiết dịch vụ ngoài', subtitle: 'Mỗi dòng là một phiếu dịch vụ',
      query: { Values: role([F.ct, 'Công trình'], [F.soPhieuDV, 'Phiếu'], [F.loaiDV, 'Dịch vụ'], [dv('Dịch vụ ngoài'), 'Chi phí'], [dv('Tỷ trọng dịch vụ'), 'Tỷ trọng']) },
      sort: [[dv('Dịch vụ ngoài')]],
      objects: tableStyle([dv('Tỷ trọng dịch vụ')]),
    });
    out.push(P);

    P = page('sudung', 'Sử dụng nhiều', 'Nhóm vật tư dùng nhiều trong tổng xuất · triệu đồng', 'bars');
    P.kpi(0, 'Vật tư dùng nhiều', 'bars', xk('Dùng nhiều'), xk('% Dùng nhiều'), 'tổng xuất');
    P.kpi(1, 'Tổng xuất', 'upload', xk('Tổng xuất'), xk('Số VT dùng nhiều'), 'vật tư dùng nhiều');
    P.kpi(2, 'Vật tư đứng đầu', 'star', xk('Giá trị VT đứng đầu'), xk('VT đứng đầu'), 'vật tư');
    P.kpi(3, 'Phần còn lại', 'pie', xk('Phần còn lại'));
    P.card({
      name: 'doi', type: 'clusteredBarChart', x: L.m, y: L.r2Y, w: halfW, h: L.r2H, icon: 'swap',
      title: 'Thay đổi giá trị xuất', subtitle: 'Vật tư dùng nhiều · so với tuần trước',
      query: { Category: role([F.vt, 'Vật tư']), Y: role([xk('Thay đổi xuất'), 'Thay đổi']) },
      sort: [[xk('Thay đổi xuất')]],
      filters: [keep('dungnhieu', F.nhomSD, ['Dùng nhiều'])],
      objects: axes({ labels: [{ properties: { show: bool(true), labelDisplayUnits: num(1) } }], dataPoint: [{ properties: { fill: col('#2FA58F') } }] }),
    });
    P.card({
      name: 'cocau', type: 'donutChart', x: x2, y: L.r2Y, w: halfW, h: L.r2H, icon: 'pie',
      title: 'Cơ cấu sử dụng', subtitle: 'Tỷ trọng nhóm dùng nhiều trong tổng xuất',
      query: { Y: role(xk('Dùng nhiều'), xk('Phần còn lại')) },
      objects: { legend: [{ properties: { show: bool(true), position: str('Right') } }], labels: [{ properties: { labelStyle: str('Percent of total') } }] },
    });
    P.card({
      name: 'bang', type: 'pivotTable', x: L.m, y: L.r3Y, w: fullW, h: L.r3H, icon: 'list',
      title: 'Vật tư theo công trình', subtitle: 'Chọn dấu + để xem từng công trình',
      query: { Rows: role([F.vt, 'Vật tư'], [F.ct, 'Công trình']), Values: role([xk('Tổng xuất'), 'Dùng nhiều'], [xk('Tỷ trọng xuất'), 'Tỷ trọng'], [xk('Thay đổi xuất'), 'Thay đổi'], [xk('Số lượng xuất'), 'Số lượng']) },
      sort: [[xk('Tổng xuất')]],
      filters: [keep('dungnhieu', F.nhomSD, ['Dùng nhiều'])],
      objects: matrixStyle([xk('Tỷ trọng xuất'), xk('Thay đổi xuất')]),
    });
    out.push(P);

    P = page('tonlau', 'Tồn lâu', 'Các lô hàng tồn lâu còn nằm trong kho · triệu đồng', 'clock');
    P.kpi(0, 'Tồn lâu', 'clock', tl('Tồn lâu'), tl('% Tồn lâu so tuần trước'), 'so tuần trước');
    P.kpi(1, 'Số lô tồn lâu', 'archive', tl('Số lô tồn lâu'), tl('Số MH tồn lâu'), 'mặt hàng');
    P.kpi(2, 'Tỷ trọng trong tồn kho', 'percent', tl('% Tồn lâu trong tồn kho'));
    P.kpi(3, 'Ngoài tổng tồn', 'archive', tl('Ngoài tổng tồn'));
    P.card({
      name: 'phantan', type: 'scatterChart', x: L.m, y: L.r2Y, w: halfW, h: L.r2H, icon: 'scatter',
      title: 'Số lượng và giá trị từng lô', subtitle: 'Mỗi điểm là một lô · màu theo năm ghi nhận',
      query: { Category: role([F.lo, 'Lô']), Series: role([F.nam, 'Năm']), X: role([tl('Số lượng tồn lâu'), 'Số lượng']), Y: role([tl('Tồn lâu'), 'Giá trị']) },
      objects: axes(legendTop),
    });
    P.card({
      name: 'nam', type: 'tableEx', x: x2, y: L.r2Y, w: halfW, h: L.r2H, icon: 'calendar',
      title: 'Theo năm ghi nhận', subtitle: 'Số lô và giá trị',
      query: { Values: role([F.nam, 'Năm'], [tl('Số lô tồn lâu'), 'Số lô'], [tl('Tồn lâu'), 'Giá trị']) },
      objects: tableStyle([tl('Tồn lâu')]),
    });
    P.card({
      name: 'bang', type: 'tableEx', x: L.m, y: L.r3Y, w: fullW, h: L.r3H, icon: 'list',
      title: 'Danh sách lô tồn lâu', subtitle: 'Chỉ các lô còn trong tổng tồn',
      query: { Values: role([F.lo, 'Lô'], [F.vt, 'Vật tư'], [tl('Tồn lâu'), 'Giá trị'], [tl('Số lượng tồn lâu'), 'Số lượng'], [F.dvt, 'ĐVT'], [F.nam, 'Năm'], [F.ghiChu, 'Ghi chú']) },
      sort: [[tl('Tồn lâu')]],
      filters: [keep('trongton', F.phamVi, ['Trong tồn'])],
      objects: tableStyle([tl('Tồn lâu')]),
    });
    out.push(P);
    return out;
  }

  function theme() {
    return {
      name: 'Kho vat tu',
      dataColors: [BLUE, SKY, '#F2A541', '#2FA58F', '#8C6FD1', NAVY, '#E07B39', '#9AA8BD'],
      foreground: INK, background: '#FFFFFF', tableAccent: BLUE, good: '#2FA58F', bad: ORANGE, neutral: '#F2A541',
      textClasses: { title: { fontFace: 'Segoe UI Semibold', color: INK }, label: { fontFace: 'Segoe UI', color: INK } },
      visualStyles: { page: { '*': { outspace: [{ color: { solid: { color: '#EEF3F9' } } }] } } },
    };
  }

  const bgName = (id) => 'nen_' + id + '.png';

  function build(base) {
    const report = JSON.parse(JSON.stringify(base));
    const ps = pages();
    report.themeCollection.customTheme = { name: 'KhoVatTu.json', reportVersionAtImport: report.themeCollection.baseTheme.reportVersionAtImport, type: 'RegisteredResources' };
    report.resourcePackages = report.resourcePackages.filter((p) => p.type !== 'RegisteredResources');
    report.resourcePackages.push({ name: 'RegisteredResources', type: 'RegisteredResources', items:
      [{ name: 'KhoVatTu.json', path: 'KhoVatTu.json', type: 'CustomTheme' }].concat(ps.map((P) => ({ name: bgName(P.id), path: bgName(P.id), type: 'Image' }))) });
    const parts = { 'definition/report.json': report, 'StaticResources/RegisteredResources/KhoVatTu.json': theme() };
    parts['definition/pages/pages.json'] = {
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json',
      pageOrder: ps.map((p) => p.id), activePageName: ps[0].id,
    };
    for (const P of ps) {
      const pg = { $schema: PG, name: P.id, displayName: P.title, displayOption: 'FitToPage', height: 720, width: 1280,
        objects: { background: [{ properties: {
          image: { image: { name: str(bgName(P.id)), url: { expr: { ResourcePackageItem: { PackageName: 'RegisteredResources', PackageType: 1, ItemName: bgName(P.id) } } }, scaling: str('Fit') } },
          transparency: num(0),
        } }] } };
      if (P.interactions.length) pg.visualInteractions = P.interactions;
      parts['definition/pages/' + P.id + '/page.json'] = pg;
      for (const v of P.visuals) parts['definition/pages/' + P.id + '/visuals/' + v.name + '/visual.json'] = v;
    }
    return parts;
  }

  function layout() {
    return { SB, L, nav: navRows, pages: pages().map((P) => ({ id: P.id, title: P.title, note: P.note, icon: P.icon, kpis: P.kpis, cards: P.cards, image: bgName(P.id) })) };
  }

  root.KVR = { build, layout };
})(typeof window !== 'undefined' ? window : globalThis);
