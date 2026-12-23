"""Dựng index.html của dashboard và các tài liệu để ghi lên.

python3 build.py            -> src/index.html + docs/*.json
"""
import json, os, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, DOCS = os.path.join(HERE, "src"), os.path.join(HERE, "docs")

# ───────────────────────── icons ─────────────────────────
ICON = {
    "grid": '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
    "cube": '<path d="M12 2.8 20.2 7.4v9.2L12 21.2 3.8 16.6V7.4Z"/><path d="M3.8 7.4 12 12l8.2-4.6M12 12v9.2"/>',
    "in": '<path d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5"/><path d="M4 14.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4.5"/>',
    "out": '<path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M4 14.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4.5"/>',
    "wrench": '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.6 17.1a1.6 1.6 0 0 0 2.3 2.3l5.7-5.7a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.3-.5-.5-2.3Z"/>',
    "bars": '<path d="M4 20.5h16.5M6.5 17V11M10.5 17V6.5M14.5 17v-8M18.5 17V4"/>',
    "clock": '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.5v3.8h3.8M12 7.5V12l3 2"/>',
}
def icon(k):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[k]}</svg>'

LOGO = '''<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 42 14v20L24 44 6 34V14Z" fill="#fff"/><path d="M6 14l18 10 18-10M24 24v20" fill="none" stroke="#7E2643" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 9l18 10v7" fill="none" stroke="#7E2643" stroke-width="2.4" stroke-linejoin="round"/></svg>'''

WAREHOUSE = '''<svg viewBox="0 0 220 170" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true">
<path d="M20 98 98 58l100 46-78 42Z"/><path d="M20 98v38l100 46v-38M198 104v38l-78 42"/>
<path d="M20 98 60 58l38 0M60 58l100 46"/>
<path d="M32 92l66-34M44 86l66-34M56 80l66-34M68 74l66-34" opacity=".7"/>
<path d="M36 108v30l26 12v-30Z"/><path d="M36 116l26 12M36 124l26 12M36 132l26 12" opacity=".7"/>
<path d="M70 124v26l24 11v-26Z"/>
<path d="M136 150l18-9 14 7-18 9Z"/><path d="M136 150v12l14 7v-12M168 148v12l-18 9"/>
<path d="M150 136l14-7 12 6-14 7Z"/><path d="M150 136v10l12 6M176 135v10l-14 7"/>
<path d="M0 160 60 130M10 168l70-36M110 170l90-46M140 170l80-41" opacity=".5"/>
</svg>'''

NAV = [
    ("VẬN HÀNH", [("tong-quan", "Tổng quan", "grid"), ("ton-kho", "Tồn kho", "cube"), ("nhap-kho", "Nhập kho", "in"), ("xuat-kho", "Xuất kho", "out")]),
    ("PHÂN TÍCH", [("dich-vu", "Dịch vụ ngoài", "wrench"), ("su-dung", "Sử dụng nhiều", "bars"), ("ton-lau", "Tồn lâu", "clock")]),
]

def sidebar():
    out = [f'<nav class="kv-side" aria-label="Trang báo cáo"><div class="kv-brand">{LOGO}<div><b>Kho vật tư</b><small>BÁO CÁO TUẦN</small></div></div>']
    for head, items in NAV:
        out.append(f'<p class="kv-navh">{head}</p>')
        for pid, label, ic in items:
            out.append(f'<button type="button" class="kv-nav" data-page="{pid}">{icon(ic)}<span>{label}</span></button>')
    out.append(f'<div class="kv-art">{WAREHOUSE}</div><p class="kv-foot">Dữ liệu giả lập</p></nav>')
    return "".join(out)

def head(pid, title):
    return f'''<header class="kv-head" id="{pid}-dau">
<div><h1 id="{pid}-tieude">{title}</h1>
<p class="kv-sub"><span data-draw="khoang">—</span><span aria-hidden="true">·</span><span data-draw="donvi">—</span></p></div>
<div class="kv-ctrls">
<select class="dash-select kv-tuan" data-draw="tuanSel" data-source="tuan" aria-label="Tuần báo cáo"></select>
<select class="dash-select kv-unit" aria-label="Đơn vị tiền"><option value="trieu">Triệu đồng</option><option value="nghin">Nghìn đồng</option></select>
<button type="button" class="kv-reset">↺ Đặt lại</button>
</div></header>'''

def v(src, field, fmt="money", cls=""):
    """Một con số / chữ lấy từ hàng 0 của một phép tính."""
    return f'<span class="{cls} dash-skeleton" data-draw="kpi" data-source="{src}" data-field="{field}" data-row="0" data-fmt="{fmt}">—</span>'

def kpis(pid, cards):
    out = [f'<div class="kv-kpis" id="{pid}-chiso" data-embeddable>']
    for i, (label, value, sub) in enumerate(cards):
        out.append(f'<div class="kv-kpi{" kv-kpi--hero" if i == 0 else ""}"><div class="kv-kpi-l">{label}</div><div class="kv-kpi-v">{value}</div><div class="kv-kpi-s">{sub}</div></div>')
    out.append("</div>")
    return "".join(out)

def card(cid, title, note, body, extra="", cls=""):
    return f'''<article class="kv-card {cls}" id="{cid}" data-embeddable><div class="kv-cardhead"><div><h2>{title}</h2><p class="kv-note">{note}</p></div>{extra}</div>{body}</article>'''

def chart(name, src, h):
    return f'<div class="kv-chart dash-skeleton" data-draw="{name}" data-source="{src}" style="--h:{h}px"></div>'

def table(src, key, cols, draw, th=330):
    ths = "".join(f'<th data-field="{f}"{" class=\"kv-r\"" if r else ""}>{t}</th>' for f, t, r in cols)
    return f'''<div class="kv-tablewrap dash-skeleton" style="--th:{th}px"><table class="kv-table" data-source="{src}" data-row-key="{key}"><thead><tr>{ths}</tr></thead><tbody data-draw="{draw}"></tbody></table></div>'''

def loc(param, lst, all_label, aria):
    return f'<select class="dash-select kv-loc" data-draw="loc" data-param="{param}" data-list="{lst}" data-all="{all_label}" data-source="{lst}" aria-label="{aria}"></select>'

UNIT = '<span data-draw="donvi">—</span>'

def sec(pid, title, *parts, hidden=True):
    return f'<section class="kv-page" id="{pid}" aria-labelledby="{pid}-tieude"{" hidden" if hidden else ""}>{head(pid, title)}{"".join(parts)}</section>'

PAGES = [
  sec("tong-quan", "Tổng quan kho vật tư",
    kpis("tong-quan", [
      ("Tồn cuối kỳ", v("kpi_tq", "tonCuoi"), f'{v("kpi_tq","tonCuoiDoi","chg","kv-chg")} so với tuần trước'),
      ("Tổng nhập", v("kpi_tq", "tongNhap"), f'{v("kpi_tq","tongNhapDoi","chg","kv-chg")} so với tuần trước'),
      ("Tổng xuất", v("kpi_tq", "tongXuat"), f'{v("kpi_tq","tongXuatDoi","chg","kv-chg")} so với tuần trước'),
      ("Tồn lâu", v("kpi_tq", "tonLau"), f'{v("kpi_tq","tonLauDoi","chg","kv-chg")} so với tuần trước'),
    ]),
    '<div class="kv-grid2">',
    card("tong-quan-cot", "Nhập và xuất 12 tuần", f"Cột đậm là tuần đang chọn · chọn một cột để đổi tuần · {UNIT}", chart("tq_cot", "tq_tuan", 270)),
    card("tong-quan-buoc", "Từ tồn đầu đến tồn cuối", f"Tuần đang chọn · cộng nhập, trừ xuất · {UNIT}", chart("tq_buoc", "tq_buoc", 270)),
    "</div>",
    card("tong-quan-bang", "Cân đối nhập, xuất và tồn kho", "Mỗi dòng là một tuần · chọn một dòng để đổi tuần báo cáo.",
      table("tq_tuan", "Tuan", [("nhan","Tuần",0),("TuNgay","Từ ngày",0),("tonDau","Tồn đầu",1),("muaNCC","Mua NCC",1),("traVe","Trả về",1),
        ("tongXuat","Tổng xuất",1),("bienDong","Biến động",1),("tonCuoi","Tồn cuối",1),("tonLau","Tồn lâu",1),("dichVu","Dịch vụ",1)], "tq_bang", 420)),
    hidden=False),

  sec("ton-kho", "Cơ cấu tồn kho",
    kpis("ton-kho", [
      ("Tồn cuối kỳ", v("kpi_tk", "tonCuoi"), f'{v("kpi_tk","soKho","int")} kho'),
      (v("kpi_tk", "tenKhoA", "text"), v("kpi_tk", "khoA"), f'{v("kpi_tk","khoAPct","pct")} tổng tồn'),
      (v("kpi_tk", "tenKhoB", "text"), v("kpi_tk", "khoB"), f'{v("kpi_tk","khoBPct","pct")} tổng tồn'),
      ("Chưa phân nhóm", v("kpi_tk", "chuaPN"), f'{v("kpi_tk","chuaPNPct","pct")} tổng tồn'),
    ]),
    '<div class="kv-grid2 kv-grid2--even">',
    card("ton-kho-nhom", "Giá trị tồn theo nhóm", "7 nhóm lớn nhất · Còn lại gồm phần chưa phân nhóm", chart("tk_nhom", "tk_nhom", 292)),
    card("ton-kho-kho", "Phân bổ theo kho", f"12 tuần · {UNIT}", chart("tk_kho", "tk_kho", 280)),
    "</div>",
    card("ton-kho-bang", "Tồn theo nhóm và mặt hàng", "Chọn dấu + để xem vật tư. Không chọn kho thì là số chung của hai kho.",
      table("tk_bang", "key", [("ten","Nhóm",0),("giaTri",'<span class="kv-sorted">Giá trị tồn</span>',1),("tyTrong","Tỷ trọng",0),("soMH","Số mặt hàng",1)], "tk_bang"),
      extra=loc("khoTk", "kho", "Tất cả kho", "Lọc theo kho")),
  ),

  sec("nhap-kho", "Nhập kho trong tuần",
    kpis("nhap-kho", [
      ("Tổng nhập", v("kpi_nk", "tongNhap"), "Nhập NCC và hàng trả về"),
      ("Nhập từ NCC", v("kpi_nk", "muaNCC"), f'{v("kpi_nk","soNCC","int")} nhà cung cấp'),
      ("Công trình trả về", v("kpi_nk", "traVe"), f'{v("kpi_nk","soCTTra","int")} công trình trả về'),
      ("Top 3 nhà cung cấp", v("kpi_nk", "top3Pct", "pct"), "Tỷ trọng trong nhập NCC"),
    ]),
    '<div class="kv-grid2">',
    card("nhap-kho-ncc", "Mức tập trung nhà cung cấp", f"Tiền nhập theo nhà cung cấp · {UNIT} và tỷ lệ lũy kế", chart("nk_ncc", "nk_ncc", 300)),
    card("nhap-kho-trave", "Hàng công trình trả về", f"{UNIT} · theo công trình", chart("nk_trave", "nk_trave", 240)),
    "</div>",
    card("nhap-kho-bang", "Chi tiết nhập kho", "Chọn dấu + để xem kho nhận và số lượng từng mặt hàng.",
      table("nk_bang", "key", [("ten",'<span data-tabtext="ncc">Nhà cung cấp</span><span data-tabtext="trave" hidden>Công trình</span>',0),
        ("giaTri",'<span class="kv-sorted"><span data-tabtext="ncc">Nhập NCC</span><span data-tabtext="trave" hidden>Trả về</span></span>',1),
        ("tyTrong","Tỷ trọng",0),("kho","Kho nhận",0),("soLuong","Số lượng",1)], "nk_bang"),
      extra='<div class="kv-tools"><div class="kv-tabs" role="group" aria-label="Nguồn nhập"><button type="button" class="kv-tab" data-tab="ncc">Nhập NCC</button><button type="button" class="kv-tab" data-tab="trave">Trả về</button></div>'
            + loc("khoNk", "kho", "Tất cả kho", "Lọc theo kho nhận") + "</div>"),
  ),

  sec("xuat-kho", "Xuất theo công trình",
    kpis("xuat-kho", [
      ("Tổng xuất", v("kpi_xk", "tongXuat"), f'{v("kpi_xk","soCT","int")} công trình'),
      ("Xuất nhiều nhất", v("kpi_xk", "xuatMax"), v("kpi_xk", "ctMax", "text")),
      ("Hàng trả về", v("kpi_xk", "traVe"), "Theo dõi riêng"),
      ("Dịch vụ ngoài", v("kpi_xk", "dichVu"), "Ngoài tiền xuất"),
    ]),
    card("xuat-kho-nhiet", "Cường độ xuất hàng qua 12 tuần", f"Màu đậm là giá trị xuất cao · {UNIT}. Chọn một ô để xem công trình đó ở bảng dưới.",
      '<div class="kv-heatwrap dash-skeleton"><table class="kv-heat" data-draw="xk_heat" data-source="xk_heat" data-row-key="MaCT"></table></div>'),
    '<div class="kv-grid2 kv-grid2--wide">',
    card("xuat-kho-bang", "Đối chiếu công trình", "Trả về và dịch vụ chỉ hiện ở cấp công trình.",
      table("xk_bang", "key", [("ten","Công trình",0),("giaTri",'<span class="kv-sorted">Xuất kho</span>',1),("tyTrong","Tỷ trọng",0),("traVe","Trả về",1),("dichVu","Dịch vụ",1)], "xk_bang"),
      extra=loc("ctXk", "congtrinh", "Tất cả công trình", "Lọc theo công trình")),
    card("xuat-kho-baotri", "Phiếu bảo trì chưa định giá", "Giữ trống tiền khi chưa có đơn giá",
      table("xk_baotri", "MaBaoTri", [("MaBaoTri","Phiếu",0),("vatTu","Vật tư",0),("soLuong","SL",1)], "xk_baotri")),
    "</div>",
  ),

  sec("dich-vu", "Chi phí dịch vụ ngoài",
    kpis("dich-vu", [
      ("Tổng chi phí", v("kpi_dv", "tongCP"), "Tách khỏi chi phí vật tư"),
      ("Công trình", v("kpi_dv", "soCT", "int"), f'{v("kpi_dv","soDong","int")} dòng dịch vụ'),
      ("Loại dịch vụ", v("kpi_dv", "soLoai", "int"), "Có phát sinh trong tuần"),
      ("Chi phí lớn nhất", v("kpi_dv", "cpMax"), v("kpi_dv", "ctMax", "text")),
    ]),
    '<div class="kv-grid2">',
    card("dich-vu-tuan", "Chi phí theo loại dịch vụ", f"12 tuần · {UNIT}", chart("dv_tuan", "dv_tuan", 290)),
    card("dich-vu-ct", "Tỷ trọng theo công trình", f"{UNIT} · rê chuột để xem từng loại", chart("dv_ct", "dv_ct dv_tuan", 240)),
    "</div>",
    card("dich-vu-bang", "Chi tiết dịch vụ ngoài", "Dịch vụ được theo dõi riêng với xuất vật tư.",
      table("dv_bang", "SoPhieu", [("congTrinh","Công trình",0),("giaTri",'<span class="kv-sorted">Dịch vụ ngoài</span>',1),("LoaiDV","Dịch vụ",0),("tyTrong","Tỷ trọng",0)], "dv_bang"),
      extra=loc("ctDv", "congtrinh", "Tất cả công trình", "Lọc theo công trình")),
  ),

  sec("su-dung", "Vật tư sử dụng nhiều",
    kpis("su-dung", [
      (f'{v("kpi_sd","soVT","int")} vật tư dùng nhiều', v("kpi_sd", "dungNhieu"), f'{v("kpi_sd","dungNhieuPct","pct")} tổng xuất'),
      ("Tổng xuất", v("kpi_sd", "tongXuat"), "Tất cả vật tư"),
      ("Vật tư đứng đầu", v("kpi_sd", "dauGiaTri"), v("kpi_sd", "dauTen", "text")),
      ("Phần còn lại", v("kpi_sd", "conLai"), f'Ngoài nhóm {v("kpi_sd","soVT","int")} vật tư'),
    ]),
    '<div class="kv-grid2">',
    card("su-dung-doi", "Thay đổi giá trị xuất", f"3 mức tăng và 3 mức giảm lớn nhất so với tuần trước · {UNIT}", chart("sd_doi", "sd_doi", 250)),
    card("su-dung-cocau", "Cơ cấu sử dụng", "Tỷ trọng của nhóm dùng nhiều trong tổng xuất", chart("sd_cocau", "sd_cocau", 262)),
    "</div>",
    card("su-dung-bang", "Vật tư theo công trình", "Chọn dấu + để xem từng công trình. Thay đổi tính so với tuần trước.",
      table("sd_bang", "key", [("ten","Vật tư",0),("giaTri",'<span class="kv-sorted">Dùng nhiều</span>',1),("tyTrong","Tỷ trọng",0),("thayDoi","Thay đổi",1),("soLuong","Số lượng",1)], "sd_bang"),
      extra=loc("ctSd", "congtrinh", "Tất cả công trình", "Lọc theo công trình")),
  ),

  sec("ton-lau", "Vật tư tồn lâu",
    kpis("ton-lau", [
      ("Tổng tồn lâu", v("kpi_tl", "tongTL"), f'{v("kpi_tl","soMH","int")} mặt hàng · {v("kpi_tl","pctTonKho","pct")} tổng tồn'),
      ("Ghi nhận năm N−2", v("kpi_tl", "n2GiaTri"), f'{v("kpi_tl","n2Nam","text")} · {v("kpi_tl","n2Lo","int")} lô'),
      ("Ghi nhận năm N−1", v("kpi_tl", "n1GiaTri"), f'{v("kpi_tl","n1Nam","text")} · {v("kpi_tl","n1Lo","int")} lô'),
      ("Ngoài tổng tồn", v("kpi_tl", "ngoaiGiaTri"), v("kpi_tl", "ngoaiTen", "text")),
    ]),
    '<div class="kv-grid2">',
    card("ton-lau-lo", "Số lượng và giá trị từng lô", f"Mỗi điểm là một lô · trục ngang là số lượng, trục dọc là {UNIT}", chart("tl_lo", "tl_lo", 290)),
    card("ton-lau-nam", "Năm ghi nhận", "Chọn năm để lọc danh sách bên dưới",
      table("tl_nam", "nam", [("nam","Năm",0),("soLo","Số lô",1),("giaTri",'<span class="kv-sorted">Tồn lâu</span>',1)], "tl_nam", 200)
      + '<p class="kv-foot2">Năm ghi nhận theo sổ kho. Chưa có ngày xuất gần nhất của từng lô.</p>'),
    "</div>",
    card("ton-lau-bang", "Danh sách tồn lâu", "Số lượng theo đơn vị riêng của từng vật tư.",
      table("tl_bang", "MaLo", [("ten","Vật tư",0),("giaTri",'<span class="kv-sorted">Tồn lâu</span>',1),("soLuong","SL",1),("dvt","ĐVT",0),("ghiNhan","Ghi nhận",0),("ghiChu","Ghi chú",0)], "tl_bang"),
      extra=loc("khoTl", "kho", "Tất cả kho", "Lọc theo kho")),
  ),
]

CSS = open(os.path.join(SRC, "kv.css")).read()

INDEX = f'''<meta name="dash-one-writer">
<meta name="dash-form" content="dashboard">
<style>{CSS}</style>
<div class="kv-shell"><div class="kv-app">
{sidebar()}
<main class="kv-main">
{"".join(PAGES)}
</main>
</div></div>
<script src="kv-calc.js"></script>
<script src="kv-draw.js"></script>
'''

if __name__ == "__main__":
    open(os.path.join(SRC, "index.html"), "w").write(INDEX)
    os.makedirs(DOCS, exist_ok=True)
    urls = json.load(open(os.path.join(HERE, "assets", "urls.json")))
    now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    meta = {
        "nhap": ("Nhập kho", "Phiếu nhập từ nhà cung cấp và hàng công trình trả về, sheet Nhập kho."),
        "xuat": ("Xuất kho", "Phiếu xuất vật tư cho công trình, kèm hạng và nhóm sử dụng trong tuần, sheet Xuất kho."),
        "tonkho": ("Tồn kho theo tuần", "Số dư đầu, phát sinh và số dư cuối theo kho, vật tư và tuần, sheet Tồn kho."),
        "dichvu": ("Dịch vụ ngoài", "Chi phí dịch vụ theo công trình, theo dõi riêng với xuất kho, sheet Dịch vụ ngoài."),
        "tonlau": ("Tồn lâu", "Số dư từng lô tồn lâu vào cuối tuần, sheet Tồn lâu."),
        "baotri": ("Bảo trì", "Phiếu bảo trì chờ định giá, sheet Bảo trì."),
        "tuan": ("Tuần", "Lịch tuần báo cáo năm 2026, sheet Tuần."),
        "kho": ("Kho", "Danh mục kho, sheet Kho."),
        "congtrinh": ("Công trình", "Danh mục công trình, sheet Công trình."),
        "ncc": ("Nhà cung cấp", "Danh mục nhà cung cấp, sheet Nhà cung cấp."),
        "vattu": ("Vật tư", "Danh mục vật tư, nhóm và đơn vị tính, sheet Vật tư."),
    }
    files = {}
    files["dash/meta"] = {"title": "Kho vật tư – Báo cáo tuần", "lang": "vi"}
    files["dash/params"] = {"tuan": None, "donvi": "trieu", "khoTk": "", "nhapTab": "ncc", "khoNk": "", "ctXk": "", "ctDv": "", "ctSd": "", "namTl": "", "khoTl": ""}
    for i, (title, desc) in meta.items():
        files[f"datasets/{i}"] = {"title": title, "description": desc,
            "source": {"kind": "file", "url": urls[i], "name": f"{i}.json", "format": "json"},
            "updated": {"at": now, "by": "Claude, từ Data_kho vat tu_gia lap.xlsx"}}
    files["files/index.html"] = {"text": INDEX}
    for js in ("kv-calc.js", "kv-draw.js"):
        files[f"files/{js}"] = {"text": open(os.path.join(SRC, js)).read()}
    for path, obj in files.items():
        fn = os.path.join(DOCS, path.replace("/", "__") + ".json")
        json.dump(obj, open(fn, "w"), ensure_ascii=False)
    for path in files:
        fn = os.path.join(DOCS, path.replace("/", "__") + ".json")
        print(f"{path:24} {os.path.getsize(fn)/1024:7.1f} KB")
