// Các phép tính của báo cáo. Mỗi phép tính đọc tuần và đơn vị đang chọn:
// tuần trống nghĩa là tuần mới nhất trong bảng Tuần; đơn vị "trieu" chia 1.000.000, "nghin" chia 1.000.
// Tỷ trọng và thay đổi phần trăm trả về dạng 0–100.

// ───────────── TỔNG QUAN ─────────────
dash.calc('tq_tuan', {
  title: 'Cân đối nhập, xuất, tồn theo tuần',
  description: 'Tồn đầu và tồn cuối từ bảng Tồn kho; nhập tách Mua NCC và Trả về; xuất, tồn lâu (trong tồn) và dịch vụ cộng theo tuần.',
  inputs: ['tuan', 'tonkho', 'nhap', 'xuat', 'tonlau', 'dichvu'],
  fn: (tuan, tonkho, nhap, xuat, tonlau, dichvu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const tong = (rows, f) => d3.rollup(rows, (v) => d3.sum(v, f), (r) => r.Tuan);
    const tonDau = tong(tonkho, (r) => r.TonDau), tonCuoi = tong(tonkho, (r) => r.TonCuoi);
    const mua = tong(nhap.filter((r) => r.NguonNhap === 'Mua NCC'), (r) => r.ThanhTien);
    const tra = tong(nhap.filter((r) => r.NguonNhap === 'Trả về'), (r) => r.ThanhTien);
    const xu = tong(xuat, (r) => r.ThanhTien);
    const tl = tong(tonlau.filter((r) => r.PhamVi === 'Trong tồn'), (r) => r.GiaTri);
    const dv = tong(dichvu, (r) => r.ChiPhi);
    return d3.sort(tuan, (r) => r.Tuan).map((t) => {
      const k = t.Tuan, n = (mua.get(k) ?? 0) + (tra.get(k) ?? 0), x = xu.get(k) ?? 0;
      return {
        Tuan: k, nhan: 'T' + k, TuNgay: t.TuNgay,
        tonDau: (tonDau.get(k) ?? 0) / U, muaNCC: (mua.get(k) ?? 0) / U, traVe: (tra.get(k) ?? 0) / U,
        tongNhap: n / U, tongXuat: x / U, bienDong: (n - x) / U, tonCuoi: (tonCuoi.get(k) ?? 0) / U,
        tonLau: (tl.get(k) ?? 0) / U, dichVu: (dv.get(k) ?? 0) / U, chon: k === W,
      };
    });
  },
});

dash.calc('kpi_tq', {
  title: 'Chỉ số tổng quan tuần chọn',
  description: 'Bốn chỉ số của tuần chọn và thay đổi phần trăm so với tuần liền trước.',
  inputs: ['tq_tuan'],
  fn: (tq_tuan) => {
    const i = tq_tuan.findIndex((r) => r.chon);
    if (i < 0) return [];
    const c = tq_tuan[i], t = i > 0 ? tq_tuan[i - 1] : null;
    const doi = (f) => (t && t[f] ? ((c[f] - t[f]) / t[f]) * 100 : null);
    return [{
      tonCuoi: c.tonCuoi, tonCuoiDoi: doi('tonCuoi'),
      tongNhap: c.tongNhap, tongNhapDoi: doi('tongNhap'),
      tongXuat: c.tongXuat, tongXuatDoi: doi('tongXuat'),
      tonLau: c.tonLau, tonLauDoi: doi('tonLau'),
    }];
  },
});

dash.calc('tq_buoc', {
  title: 'Từ tồn đầu đến tồn cuối tuần chọn',
  description: 'Tồn đầu cộng Mua NCC và Trả về, trừ Xuất kho, ra Tồn cuối.',
  inputs: ['tq_tuan'],
  fn: (tq_tuan) => {
    const c = tq_tuan.find((r) => r.chon);
    if (!c) return [];
    return [
      { buoc: 'Tồn đầu kỳ', giaTri: c.tonDau, kieu: 'tong' },
      { buoc: 'Mua NCC', giaTri: c.muaNCC, kieu: 'tang' },
      { buoc: 'Trả về', giaTri: c.traVe, kieu: 'tang' },
      { buoc: 'Xuất kho', giaTri: -c.tongXuat, kieu: 'giam' },
      { buoc: 'Tồn cuối kỳ', giaTri: c.tonCuoi, kieu: 'tong' },
    ];
  },
});

// ───────────── TỒN KHO ─────────────
dash.calc('kpi_tk', {
  title: 'Chỉ số tồn kho tuần chọn',
  description: 'Tồn cuối cả hai kho, từng kho theo thứ tự bảng Kho, và nhóm "Chưa phân nhóm" của bảng Vật tư.',
  inputs: ['tuan', 'tonkho', 'kho', 'vattu'],
  fn: (tuan, tonkho, kho, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const w = tonkho.filter((r) => r.Tuan === W);
    const tong = d3.sum(w, (r) => r.TonCuoi) || 1;
    const nhom = new Map(vattu.map((v) => [v.MaVT, v.NhomVT]));
    const theoKho = (m) => d3.sum(w.filter((r) => r.MaKho === m), (r) => r.TonCuoi);
    const a = kho[0] ?? {}, b = kho[1] ?? {};
    const cpn = d3.sum(w.filter((r) => nhom.get(r.MaVT) === 'Chưa phân nhóm'), (r) => r.TonCuoi);
    return [{
      tonCuoi: d3.sum(w, (r) => r.TonCuoi) / U, soKho: new Set(w.map((r) => r.MaKho)).size,
      tenKhoA: a.TenKho, khoA: theoKho(a.MaKho) / U, khoAPct: (theoKho(a.MaKho) / tong) * 100,
      tenKhoB: b.TenKho, khoB: theoKho(b.MaKho) / U, khoBPct: (theoKho(b.MaKho) / tong) * 100,
      chuaPN: cpn / U, chuaPNPct: (cpn / tong) * 100,
    }];
  },
});

dash.calc('tk_nhom', {
  title: 'Giá trị tồn theo nhóm (7 nhóm lớn nhất)',
  description: 'Tồn cuối tuần chọn cộng theo cột NhomTop7; các nhóm còn lại gộp vào "Còn lại".',
  inputs: ['tuan', 'tonkho'],
  fn: (tuan, tonkho) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const g = d3.rollups(tonkho.filter((r) => r.Tuan === W), (v) => d3.sum(v, (r) => r.TonCuoi), (r) => r.NhomTop7);
    return d3.sort(g, (d) => -d[1]).map(([nhom, v]) => ({ nhom, giaTri: v / U }));
  },
});

dash.calc('tk_kho', {
  title: 'Tồn cuối theo kho, 12 tuần',
  description: 'Tồn cuối mỗi tuần, tách theo kho.',
  inputs: ['tuan', 'tonkho', 'kho'],
  fn: (tuan, tonkho, kho) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const v = d3.rollup(tonkho, (g) => d3.sum(g, (r) => r.TonCuoi), (r) => r.Tuan, (r) => r.MaKho);
    return d3.sort(tuan, (r) => r.Tuan).flatMap((t) => kho.map((k) => ({
      Tuan: t.Tuan, nhan: 'T' + t.Tuan, MaKho: k.MaKho, tenKho: k.TenKho,
      giaTri: (v.get(t.Tuan)?.get(k.MaKho) ?? 0) / U, chon: t.Tuan === W,
    })));
  },
});

dash.calc('tk_bang', {
  title: 'Tồn theo nhóm và mặt hàng',
  description: 'Tồn cuối tuần chọn theo nhóm của bảng Vật tư, mở ra từng mặt hàng; lọc theo kho nếu chọn.',
  inputs: ['tuan', 'tonkho', 'vattu'],
  fn: (tuan, tonkho, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const vt = new Map(vattu.map((v) => [v.MaVT, v]));
    const w = tonkho.filter((r) => r.Tuan === W && (!p.khoTk || r.MaKho === p.khoTk));
    const tong = d3.sum(w, (r) => r.TonCuoi);
    const chia = tong || 1;
    const theoVT = d3.rollups(w, (g) => d3.sum(g, (r) => r.TonCuoi), (r) => r.MaVT);
    const nhom = d3.sort(d3.groups(theoVT, ([m]) => vt.get(m)?.NhomVT ?? 'Chưa phân nhóm'),
      ([, ds]) => -d3.sum(ds, (d) => d[1]));
    const rows = [];
    nhom.forEach(([ten, ds], i) => {
      const key = 'g' + (i + 1), s = d3.sum(ds, (d) => d[1]);
      rows.push({ key, cap: 1, cha: null, ten, giaTri: s / U, tyTrong: (s / chia) * 100, soMH: ds.length });
      d3.sort(ds, (d) => -d[1]).forEach(([m, v]) => rows.push({
        key: key + '-' + m, cap: 2, cha: key, ten: vt.get(m)?.TenVatTu ?? m,
        giaTri: v / U, tyTrong: (v / chia) * 100, soMH: null,
      }));
    });
    rows.push({ key: 'tong', cap: 0, cha: null, ten: 'Tổng', giaTri: tong / U, tyTrong: tong ? 100 : 0, soMH: theoVT.length });
    return rows;
  },
});

// ───────────── NHẬP KHO ─────────────
dash.calc('kpi_nk', {
  title: 'Chỉ số nhập kho tuần chọn',
  description: 'Tổng nhập gồm Mua NCC và hàng công trình Trả về; tỷ trọng 3 nhà cung cấp lớn nhất trong nhập NCC.',
  inputs: ['tuan', 'nhap'],
  fn: (tuan, nhap) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const w = nhap.filter((r) => r.Tuan === W);
    const mua = w.filter((r) => r.NguonNhap === 'Mua NCC'), tra = w.filter((r) => r.NguonNhap === 'Trả về');
    const sMua = d3.sum(mua, (r) => r.ThanhTien);
    const theoNCC = d3.sort(d3.rollups(mua, (g) => d3.sum(g, (r) => r.ThanhTien), (r) => r.MaNCC).map((d) => d[1]), (v) => -v);
    return [{
      tongNhap: d3.sum(w, (r) => r.ThanhTien) / U,
      muaNCC: sMua / U, soNCC: theoNCC.length,
      traVe: d3.sum(tra, (r) => r.ThanhTien) / U, soCTTra: new Set(tra.map((r) => r.MaCT)).size,
      top3Pct: sMua ? (d3.sum(theoNCC.slice(0, 3)) / sMua) * 100 : 0,
    }];
  },
});

dash.calc('nk_ncc', {
  title: 'Nhập NCC theo nhà cung cấp và tỷ lệ lũy kế',
  description: 'Tiền nhập Mua NCC tuần chọn, xếp giảm dần, kèm tỷ lệ cộng dồn.',
  inputs: ['tuan', 'nhap', 'ncc'],
  fn: (tuan, nhap, ncc) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const ten = new Map(ncc.map((r) => [r.MaNCC, r]));
    const g = d3.sort(d3.rollups(nhap.filter((r) => r.Tuan === W && r.NguonNhap === 'Mua NCC'),
      (v) => d3.sum(v, (r) => r.ThanhTien), (r) => r.MaNCC), (d) => -d[1]);
    const tong = d3.sum(g, (d) => d[1]) || 1;
    let cong = 0;
    return g.map(([m, v]) => {
      cong += v;
      return { MaNCC: m, ten: ten.get(m)?.TenNCC ?? m, nhaCungCap: ten.get(m)?.NhaCungCap ?? m, giaTri: v / U, luyKe: (cong / tong) * 100 };
    });
  },
});

dash.calc('nk_trave', {
  title: 'Hàng công trình trả về',
  description: 'Tiền hàng trả về kho tuần chọn, theo công trình.',
  inputs: ['tuan', 'nhap', 'congtrinh'],
  fn: (tuan, nhap, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh]));
    const g = d3.rollups(nhap.filter((r) => r.Tuan === W && r.NguonNhap === 'Trả về'), (v) => d3.sum(v, (r) => r.ThanhTien), (r) => r.MaCT);
    return d3.sort(g, (d) => -d[1]).map(([m, v]) => ({ MaCT: m, congTrinh: ten.get(m) ?? m, giaTri: v / U }));
  },
});

dash.calc('nk_bang', {
  title: 'Chi tiết nhập kho',
  description: 'Nhập tuần chọn theo nhà cung cấp (hoặc công trình trả về), mở ra từng vật tư với kho nhận và số lượng; lọc theo kho nếu chọn.',
  inputs: ['tuan', 'nhap', 'ncc', 'congtrinh', 'vattu', 'kho'],
  fn: (tuan, nhap, ncc, congtrinh, vattu, kho) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const traVe = p.nhapTab === 'trave';
    const khoa = traVe ? 'MaCT' : 'MaNCC';
    const tenCha = new Map(traVe ? congtrinh.map((r) => [r.MaCT, r.CongTrinh]) : ncc.map((r) => [r.MaNCC, r.NhaCungCap]));
    const vt = new Map(vattu.map((r) => [r.MaVT, r])), tk = new Map(kho.map((r) => [r.MaKho, r.TenKho]));
    const w = nhap.filter((r) => r.Tuan === W && r.NguonNhap === (traVe ? 'Trả về' : 'Mua NCC') && (!p.khoNk || r.MaKho === p.khoNk));
    const tong = d3.sum(w, (r) => r.ThanhTien), chia = tong || 1;
    const rows = [];
    d3.sort(d3.groups(w, (r) => r[khoa]), ([, g]) => -d3.sum(g, (r) => r.ThanhTien)).forEach(([m, g]) => {
      const s = d3.sum(g, (r) => r.ThanhTien);
      rows.push({ key: m, cap: 1, cha: null, ten: tenCha.get(m) ?? m, giaTri: s / U, tyTrong: (s / chia) * 100, kho: null, soLuong: null });
      d3.sort(d3.groups(g, (r) => r.MaVT + '~' + r.MaKho), ([, h]) => -d3.sum(h, (r) => r.ThanhTien)).forEach(([k, h]) => {
        const v = d3.sum(h, (r) => r.ThanhTien), r0 = h[0];
        rows.push({
          key: m + '~' + k, cap: 2, cha: m, ten: vt.get(r0.MaVT)?.TenVatTu ?? r0.MaVT,
          giaTri: v / U, tyTrong: (v / chia) * 100, kho: tk.get(r0.MaKho) ?? r0.MaKho, soLuong: d3.sum(h, (r) => r.SoLuong),
        });
      });
    });
    rows.push({ key: 'tong', cap: 0, cha: null, ten: 'Tổng', giaTri: tong / U, tyTrong: tong ? 100 : 0, kho: null, soLuong: null });
    return rows;
  },
});

// ───────────── XUẤT KHO ─────────────
dash.calc('kpi_xk', {
  title: 'Chỉ số xuất kho tuần chọn',
  description: 'Tổng xuất, công trình xuất nhiều nhất, hàng trả về và chi phí dịch vụ ngoài (theo dõi riêng).',
  inputs: ['tuan', 'xuat', 'nhap', 'dichvu', 'congtrinh'],
  fn: (tuan, xuat, nhap, dichvu, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const w = xuat.filter((r) => r.Tuan === W);
    const theoCT = d3.rollups(w, (v) => d3.sum(v, (r) => r.ThanhTien), (r) => r.MaCT);
    const dau = d3.greatest(theoCT, (d) => d[1]) ?? [null, 0];
    const ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh]));
    return [{
      tongXuat: d3.sum(w, (r) => r.ThanhTien) / U, soCT: theoCT.length,
      xuatMax: dau[1] / U, ctMax: ten.get(dau[0]) ?? dau[0],
      traVe: d3.sum(nhap.filter((r) => r.Tuan === W && r.NguonNhap === 'Trả về'), (r) => r.ThanhTien) / U,
      dichVu: d3.sum(dichvu.filter((r) => r.Tuan === W), (r) => r.ChiPhi) / U,
    }];
  },
});

dash.calc('xk_heat', {
  title: 'Xuất kho theo công trình và tuần',
  description: 'Giá trị xuất mỗi công trình trong từng tuần; cột T23…T34 là số tuần.',
  inputs: ['tuan', 'xuat', 'congtrinh'],
  fn: (tuan, xuat, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const v = d3.rollup(xuat, (g) => d3.sum(g, (r) => r.ThanhTien), (r) => r.MaCT, (r) => r.Tuan);
    const tuans = d3.sort(tuan.map((r) => r.Tuan));
    return d3.sort(congtrinh, (r) => r.MaCT).map((c) => {
      const row = { MaCT: c.MaCT, congTrinh: c.CongTrinh };
      tuans.forEach((t) => { row['T' + t] = (v.get(c.MaCT)?.get(t) ?? 0) / U; });
      return row;
    });
  },
});

dash.calc('xk_bang', {
  title: 'Đối chiếu công trình',
  description: 'Xuất kho tuần chọn theo công trình, mở ra từng vật tư; trả về và dịch vụ ngoài chỉ hiện ở cấp công trình.',
  inputs: ['tuan', 'xuat', 'nhap', 'dichvu', 'congtrinh', 'vattu'],
  fn: (tuan, xuat, nhap, dichvu, congtrinh, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const loc = (r) => r.Tuan === W && (!p.ctXk || r.MaCT === p.ctXk);
    const w = xuat.filter(loc);
    const tongTatCa = d3.sum(xuat.filter((r) => r.Tuan === W), (r) => r.ThanhTien) || 1;
    const tra = d3.rollup(nhap.filter((r) => loc(r) && r.NguonNhap === 'Trả về'), (g) => d3.sum(g, (r) => r.ThanhTien), (r) => r.MaCT);
    const dv = d3.rollup(dichvu.filter(loc), (g) => d3.sum(g, (r) => r.ChiPhi), (r) => r.MaCT);
    const ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh])), vt = new Map(vattu.map((r) => [r.MaVT, r.TenVatTu]));
    const rows = [];
    d3.sort(d3.groups(w, (r) => r.MaCT), ([, g]) => -d3.sum(g, (r) => r.ThanhTien)).forEach(([m, g]) => {
      const s = d3.sum(g, (r) => r.ThanhTien);
      rows.push({ key: m, cap: 1, cha: null, ten: ten.get(m) ?? m, giaTri: s / U, tyTrong: (s / tongTatCa) * 100,
        traVe: tra.has(m) ? tra.get(m) / U : null, dichVu: dv.has(m) ? dv.get(m) / U : null });
      d3.sort(d3.rollups(g, (h) => d3.sum(h, (r) => r.ThanhTien), (r) => r.MaVT), (d) => -d[1]).forEach(([v, s2]) => rows.push({
        key: m + '~' + v, cap: 2, cha: m, ten: vt.get(v) ?? v, giaTri: s2 / U, tyTrong: (s2 / tongTatCa) * 100, traVe: null, dichVu: null,
      }));
    });
    const s = d3.sum(w, (r) => r.ThanhTien);
    rows.push({ key: 'tong', cap: 0, cha: null, ten: 'Tổng', giaTri: s / U, tyTrong: (s / tongTatCa) * 100,
      traVe: d3.sum([...tra.values()]) / U, dichVu: d3.sum([...dv.values()]) / U });
    return rows;
  },
});

dash.calc('xk_baotri', {
  title: 'Phiếu bảo trì chưa định giá',
  description: 'Phiếu bảo trì của tuần chọn còn để trống đơn giá, chưa tính vào xuất kho.',
  inputs: ['tuan', 'baotri', 'vattu', 'kho'],
  fn: (tuan, baotri, vattu, kho) => {
    const p = dash.params();
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const vt = new Map(vattu.map((r) => [r.MaVT, r])), tk = new Map(kho.map((r) => [r.MaKho, r.TenKho]));
    return baotri.filter((r) => r.Tuan === W && r.ThanhTien == null).map((r) => ({
      MaBaoTri: r.MaBaoTri, vatTu: vt.get(r.MaVT)?.TenVatTu ?? r.MaVT, soLuong: r.SoLuong, kho: tk.get(r.MaKho) ?? r.MaKho,
    }));
  },
});

// ───────────── DỊCH VỤ NGOÀI ─────────────
dash.calc('kpi_dv', {
  title: 'Chỉ số dịch vụ ngoài tuần chọn',
  description: 'Tổng chi phí, số công trình và loại dịch vụ phát sinh, công trình có chi phí lớn nhất.',
  inputs: ['tuan', 'dichvu', 'congtrinh'],
  fn: (tuan, dichvu, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const w = dichvu.filter((r) => r.Tuan === W);
    const theoCT = d3.rollups(w, (v) => d3.sum(v, (r) => r.ChiPhi), (r) => r.MaCT);
    const dau = d3.greatest(theoCT, (d) => d[1]) ?? [null, 0];
    const ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh]));
    return [{
      tongCP: d3.sum(w, (r) => r.ChiPhi) / U, soCT: theoCT.length, soDong: w.length,
      soLoai: new Set(w.map((r) => r.LoaiDV)).size, cpMax: dau[1] / U, ctMax: dau[0] ? (ten.get(dau[0]) ?? dau[0]) : '—',
    }];
  },
});

dash.calc('dv_tuan', {
  title: 'Chi phí dịch vụ theo loại, 12 tuần',
  description: 'Chi phí dịch vụ ngoài mỗi tuần, tách theo loại dịch vụ.',
  inputs: ['tuan', 'dichvu'],
  fn: (tuan, dichvu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const loai = d3.sort([...new Set(dichvu.map((r) => r.LoaiDV))]);
    const v = d3.rollup(dichvu, (g) => d3.sum(g, (r) => r.ChiPhi), (r) => r.Tuan, (r) => r.LoaiDV);
    return d3.sort(tuan, (r) => r.Tuan).flatMap((t) => loai.map((l) => ({
      Tuan: t.Tuan, nhan: 'T' + t.Tuan, LoaiDV: l, giaTri: (v.get(t.Tuan)?.get(l) ?? 0) / U, chon: t.Tuan === W,
    })));
  },
});

dash.calc('dv_ct', {
  title: 'Chi phí dịch vụ theo công trình',
  description: 'Chi phí dịch vụ ngoài tuần chọn, theo công trình và loại dịch vụ.',
  inputs: ['tuan', 'dichvu', 'congtrinh'],
  fn: (tuan, dichvu, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh]));
    const g = d3.rollups(dichvu.filter((r) => r.Tuan === W), (v) => d3.sum(v, (r) => r.ChiPhi), (r) => r.MaCT, (r) => r.LoaiDV);
    return g.flatMap(([m, ls]) => ls.map(([l, v]) => ({ MaCT: m, congTrinh: ten.get(m) ?? m, LoaiDV: l, giaTri: v / U })));
  },
});

dash.calc('dv_bang', {
  title: 'Chi tiết dịch vụ ngoài',
  description: 'Từng phiếu dịch vụ tuần chọn và tỷ trọng trong tổng chi phí; lọc theo công trình nếu chọn.',
  inputs: ['tuan', 'dichvu', 'congtrinh'],
  fn: (tuan, dichvu, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh]));
    const all = dichvu.filter((r) => r.Tuan === W), tong = d3.sum(all, (r) => r.ChiPhi) || 1;
    return d3.sort(all.filter((r) => !p.ctDv || r.MaCT === p.ctDv), (r) => -r.ChiPhi).map((r) => ({
      SoPhieu: r.SoPhieu, congTrinh: ten.get(r.MaCT) ?? r.MaCT, giaTri: r.ChiPhi / U, LoaiDV: r.LoaiDV, tyTrong: (r.ChiPhi / tong) * 100,
    }));
  },
});

// ───────────── SỬ DỤNG NHIỀU ─────────────
dash.calc('kpi_sd', {
  title: 'Chỉ số vật tư dùng nhiều tuần chọn',
  description: 'Nhóm "Dùng nhiều" theo cột NhomSuDung của bảng Xuất kho (12 mã xuất nhiều nhất tuần).',
  inputs: ['tuan', 'xuat', 'vattu'],
  fn: (tuan, xuat, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const w = xuat.filter((r) => r.Tuan === W), dn = w.filter((r) => r.NhomSuDung === 'Dùng nhiều');
    const tong = d3.sum(w, (r) => r.ThanhTien), sdn = d3.sum(dn, (r) => r.ThanhTien);
    const dau = d3.greatest(d3.rollups(dn, (v) => d3.sum(v, (r) => r.ThanhTien), (r) => r.MaVT), (d) => d[1]) ?? [null, 0];
    const vt = new Map(vattu.map((r) => [r.MaVT, r.TenVatTu]));
    return [{
      dungNhieu: sdn / U, soVT: new Set(dn.map((r) => r.MaVT)).size, dungNhieuPct: tong ? (sdn / tong) * 100 : 0,
      tongXuat: tong / U, dauGiaTri: dau[1] / U, dauTen: vt.get(dau[0]) ?? dau[0] ?? '—', conLai: (tong - sdn) / U,
    }];
  },
});

dash.calc('sd_doi', {
  title: 'Thay đổi giá trị xuất so với tuần trước',
  description: 'Chênh lệch giá trị xuất từng vật tư so với tuần liền trước; 3 mức tăng nhất và 3 mức giảm nhất.',
  inputs: ['tuan', 'xuat', 'vattu'],
  fn: (tuan, xuat, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    if (!tuan.some((r) => r.Tuan === W - 1)) return [];
    const vt = new Map(vattu.map((r) => [r.MaVT, r.TenVatTu]));
    const tong = (t) => d3.rollup(xuat.filter((r) => r.Tuan === t), (v) => d3.sum(v, (r) => r.ThanhTien), (r) => r.MaVT);
    const a = tong(W), b = tong(W - 1);
    const doi = d3.sort([...new Set([...a.keys(), ...b.keys()])].map((m) => [m, (a.get(m) ?? 0) - (b.get(m) ?? 0)]), (d) => -d[1]);
    const chon = [...doi.slice(0, 3).filter((d) => d[1] > 0), ...doi.slice(-3).filter((d) => d[1] < 0)];
    return chon.map(([m, v]) => ({ MaVT: m, ten: vt.get(m) ?? m, thayDoi: v / U }));
  },
});

dash.calc('sd_cocau', {
  title: 'Cơ cấu sử dụng',
  description: 'Tỷ trọng nhóm "Dùng nhiều" và phần còn lại trong tổng xuất tuần chọn.',
  inputs: ['kpi_sd'],
  fn: (kpi_sd) => {
    const k = kpi_sd[0];
    if (!k) return [];
    const t = k.tongXuat || 1;
    return [
      { nhom: 'Dùng nhiều', giaTri: k.dungNhieu, pct: (k.dungNhieu / t) * 100 },
      { nhom: 'Phần còn lại', giaTri: k.conLai, pct: (k.conLai / t) * 100 },
    ];
  },
});

dash.calc('sd_bang', {
  title: 'Vật tư dùng nhiều theo công trình',
  description: 'Giá trị xuất tuần chọn của nhóm "Dùng nhiều", mở ra từng công trình; thay đổi so với tuần trước; lọc theo công trình nếu chọn.',
  inputs: ['tuan', 'xuat', 'vattu', 'congtrinh'],
  fn: (tuan, xuat, vattu, congtrinh) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const coTruoc = tuan.some((r) => r.Tuan === W - 1);
    const cur = xuat.filter((r) => r.Tuan === W);
    const nhom = new Set(cur.filter((r) => r.NhomSuDung === 'Dùng nhiều').map((r) => r.MaVT));
    const loc = (r) => nhom.has(r.MaVT) && (!p.ctSd || r.MaCT === p.ctSd);
    const c = cur.filter(loc), q = xuat.filter((r) => r.Tuan === W - 1 && loc(r));
    const tong = d3.sum(c, (r) => r.ThanhTien), chia = tong || 1;
    const truoc = d3.rollup(q, (v) => d3.sum(v, (r) => r.ThanhTien), (r) => r.MaVT, (r) => r.MaCT);
    const vt = new Map(vattu.map((r) => [r.MaVT, r.TenVatTu])), ten = new Map(congtrinh.map((r) => [r.MaCT, r.CongTrinh]));
    const rows = [];
    d3.sort(d3.groups(c, (r) => r.MaVT), ([, g]) => -d3.sum(g, (r) => r.ThanhTien)).forEach(([m, g]) => {
      const s = d3.sum(g, (r) => r.ThanhTien), t = d3.sum([...(truoc.get(m)?.values() ?? [])]);
      rows.push({ key: m, cap: 1, cha: null, ten: vt.get(m) ?? m, giaTri: s / U, tyTrong: (s / chia) * 100,
        thayDoi: coTruoc ? (s - t) / U : null, soLuong: d3.sum(g, (r) => r.SoLuong) });
      d3.sort(d3.groups(g, (r) => r.MaCT), ([, h]) => -d3.sum(h, (r) => r.ThanhTien)).forEach(([ct, h]) => {
        const s2 = d3.sum(h, (r) => r.ThanhTien), t2 = truoc.get(m)?.get(ct) ?? 0;
        rows.push({ key: m + '~' + ct, cap: 2, cha: m, ten: ten.get(ct) ?? ct, giaTri: s2 / U, tyTrong: (s2 / chia) * 100,
          thayDoi: coTruoc ? (s2 - t2) / U : null, soLuong: d3.sum(h, (r) => r.SoLuong) });
      });
    });
    rows.push({ key: 'tong', cap: 0, cha: null, ten: 'Tổng', giaTri: tong / U, tyTrong: tong ? 100 : 0,
      thayDoi: coTruoc ? (tong - d3.sum(q, (r) => r.ThanhTien)) / U : null, soLuong: d3.sum(c, (r) => r.SoLuong) });
    return rows;
  },
});

// ───────────── TỒN LÂU ─────────────
dash.calc('kpi_tl', {
  title: 'Chỉ số tồn lâu tuần chọn',
  description: 'Lô "Trong tồn" của tuần chọn; năm N là năm của tuần chọn; lô "Ngoài tồn" theo dõi riêng, không tính vào tồn kho.',
  inputs: ['tuan', 'tonlau', 'tonkho', 'vattu'],
  fn: (tuan, tonlau, tonkho, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const t = tuan.find((r) => r.Tuan === W);
    const Y = t ? +String(t.TuNgay).slice(0, 4) : null;
    const w = tonlau.filter((r) => r.Tuan === W);
    const tr = w.filter((r) => r.PhamVi === 'Trong tồn'), ng = w.filter((r) => r.PhamVi !== 'Trong tồn');
    const s = d3.sum(tr, (r) => r.GiaTri), tk = d3.sum(tonkho.filter((r) => r.Tuan === W), (r) => r.TonCuoi);
    const nam = (y) => tr.filter((r) => r.NamGhiNhan === y);
    const vt = new Map(vattu.map((r) => [r.MaVT, r.TenVatTu]));
    return [{
      tongTL: s / U, soMH: new Set(tr.map((r) => r.MaVT)).size, pctTonKho: tk ? (s / tk) * 100 : 0,
      n2Nam: Y - 2, n2GiaTri: d3.sum(nam(Y - 2), (r) => r.GiaTri) / U, n2Lo: nam(Y - 2).length,
      n1Nam: Y - 1, n1GiaTri: d3.sum(nam(Y - 1), (r) => r.GiaTri) / U, n1Lo: nam(Y - 1).length,
      ngoaiGiaTri: d3.sum(ng, (r) => r.GiaTri) / U,
      ngoaiTen: [...new Set(ng.map((r) => vt.get(r.MaVT) ?? r.MaVT))].join(', ') || '—',
    }];
  },
});

dash.calc('tl_lo', {
  title: 'Số lượng và giá trị từng lô tồn lâu',
  description: 'Mỗi dòng là một lô "Trong tồn" của tuần chọn.',
  inputs: ['tuan', 'tonlau', 'vattu'],
  fn: (tuan, tonlau, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const vt = new Map(vattu.map((r) => [r.MaVT, r]));
    return tonlau.filter((r) => r.Tuan === W && r.PhamVi === 'Trong tồn').map((r) => ({
      MaLo: r.MaLo, ten: vt.get(r.MaVT)?.TenVatTu ?? r.MaVT, nam: r.NamGhiNhan, soLuong: r.SoLuong,
      dvt: vt.get(r.MaVT)?.DVT ?? '', giaTri: r.GiaTri / U,
    }));
  },
});

dash.calc('tl_nam', {
  title: 'Tồn lâu theo năm ghi nhận',
  description: 'Số lô và giá trị tồn lâu tuần chọn, theo năm ghi nhận trên sổ kho.',
  inputs: ['tl_lo'],
  fn: (tl_lo) => d3.sort(d3.rollups(tl_lo, (v) => ({ soLo: v.length, giaTri: d3.sum(v, (r) => r.giaTri) }), (r) => r.nam), (d) => -d[0])
    .map(([nam, v]) => ({ nam, soLo: v.soLo, giaTri: v.giaTri })),
});

dash.calc('tl_bang', {
  title: 'Danh sách tồn lâu',
  description: 'Lô "Trong tồn" tuần chọn, xếp theo giá trị; lọc theo năm ghi nhận và kho nếu chọn.',
  inputs: ['tuan', 'tonlau', 'vattu'],
  fn: (tuan, tonlau, vattu) => {
    const p = dash.params(), U = p.donvi === 'nghin' ? 1e3 : 1e6;
    const W = p.tuan ?? d3.max(tuan, (r) => r.Tuan);
    const vt = new Map(vattu.map((r) => [r.MaVT, r]));
    const w = tonlau.filter((r) => r.Tuan === W && r.PhamVi === 'Trong tồn'
      && (p.namTl === '' || p.namTl == null || r.NamGhiNhan === p.namTl) && (!p.khoTl || r.MaKho === p.khoTl));
    return d3.sort(w, (r) => -r.GiaTri).map((r) => ({
      MaLo: r.MaLo, ten: vt.get(r.MaVT)?.TenVatTu ?? r.MaVT, giaTri: r.GiaTri / U, soLuong: r.SoLuong,
      dvt: vt.get(r.MaVT)?.DVT ?? '', ghiNhan: r.NgayGhiNhan ?? String(r.NamGhiNhan), ghiChu: r.GhiChu,
    }));
  },
});
