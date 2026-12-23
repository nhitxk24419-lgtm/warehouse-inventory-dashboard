# Dashboard Kho vật tư – Báo cáo tuần (Power BI)

Báo cáo Power BI 7 trang theo dõi nhập, xuất và tồn kho vật tư theo tuần cho một doanh nghiệp xây lắp, trên dữ liệu giả lập 12 tuần (01/06 – 23/08/2026).

**Xem báo cáo:** [bản PDF](Portfolio_Dashboard_Kho_Vat_Tu.pdf) · [ảnh 7 trang](#ảnh-7-trang-báo-cáo) · [file Power BI](Warehouse_Inventory_Dashboard.pbix) (mở bằng Power BI Desktop)

![Trang Tổng quan](01_Anh_chup/01_Tong_quan.png)

## Bài toán

Mỗi tuần, quản lý kho cần trả lời nhanh các câu hỏi sau:

- Tồn kho cuối tuần là bao nhiêu, tăng hay giảm so với tuần trước?
- Hàng nhập từ nhà cung cấp nào, có phụ thuộc vào vài nhà cung cấp lớn không?
- Công trình nào lấy nhiều vật tư nhất, xu hướng 12 tuần ra sao?
- Chi phí thuê dịch vụ ngoài bao nhiêu, cho công trình nào?
- Nhóm vật tư nào dùng nhiều, lô hàng nào tồn lâu cần điều phối?

## Nội dung 7 trang

| Trang | Câu hỏi trả lời | Biểu đồ chính |
|---|---|---|
| Tổng quan | Cân đối nhập, xuất và tồn của tuần | 4 thẻ KPI so tuần trước, cột nhóm 12 tuần, **thác nước** từ tồn đầu đến tồn cuối, bảng cân đối theo tuần |
| Tồn kho | Tiền đang nằm ở nhóm hàng nào, kho nào | Treemap theo nhóm, cột chồng theo kho, ma trận nhóm → mặt hàng có thanh tỷ trọng |
| Nhập kho | Mức tập trung nhà cung cấp | **Biểu đồ Pareto** (cột + đường lũy kế %), hàng trả về theo công trình, ma trận nguồn → NCC → vật tư |
| Xuất kho | Công trình nào lấy nhiều hàng | **Bảng nhiệt** công trình × 12 tuần, bảng đối chiếu, phiếu bảo trì chưa định giá |
| Dịch vụ ngoài | Chi phí thuê ngoài | Cột chồng theo loại dịch vụ, thanh ngang theo công trình |
| Sử dụng nhiều | Nhóm vật tư dùng nhiều | Thanh thay đổi so tuần trước, biểu đồ vành khuyên, ma trận có thanh tăng/giảm |
| Tồn lâu | Lô hàng cần điều phối | Biểu đồ phân tán số lượng × giá trị theo lô, bảng theo năm và danh sách lô |

Mọi trang dùng chung một ô chọn tuần (đồng bộ giữa các trang) và có thanh điều hướng bên trái.

## Ảnh 7 trang báo cáo

**Tổng quan**

![Trang Tổng quan](01_Anh_chup/01_Tong_quan.png)

**Tồn kho**

![Trang Tồn kho](01_Anh_chup/02_Ton_kho.png)

**Nhập kho**

![Trang Nhập kho](01_Anh_chup/03_Nhap_kho.png)

**Xuất kho**

![Trang Xuất kho](01_Anh_chup/04_Xuat_kho.png)

**Dịch vụ ngoài**

![Trang Dịch vụ ngoài](01_Anh_chup/05_Dich_vu_ngoai.png)

**Sử dụng nhiều**

![Trang Sử dụng nhiều](01_Anh_chup/06_Su_dung_nhieu.png)

**Tồn lâu**

![Trang Tồn lâu](01_Anh_chup/07_Ton_lau.png)

## Mô hình dữ liệu

Mô hình hình sao gồm 6 bảng sự kiện, 5 bảng danh mục, 20 quan hệ và 50 độ đo DAX.

```
                DM_Tuan (12 tuần)        (sơ đồ rút gọn)
                      │
 DM_NCC ── F_Nhap ────┼──── F_Xuat ── DM_CongTrinh
                      │
 DM_Kho ── F_TonKho ──┼──── F_DichVu
                      │
 DM_VatTu ─ F_TonLau ─┴──── F_BaoTri
```

| Bảng | Số dòng | Nội dung |
|---|---:|---|
| F_Nhap | 1.366 | Phiếu nhập: mua NCC và hàng công trình trả về |
| F_Xuat | 1.879 | Phiếu xuất cho công trình |
| F_TonKho | 1.200 | Tồn đầu / cuối theo tuần × kho × vật tư |
| F_TonLau | 252 | Lô hàng tồn lâu |
| F_DichVu | 49 | Phiếu dịch vụ thuê ngoài |
| F_BaoTri | 12 | Phiếu bảo trì |
| DM_Tuan, DM_Kho, DM_CongTrinh, DM_NCC, DM_VatTu | 12 / 2 / 10 / 12 / 51 | Danh mục |

## Kỹ thuật DAX đáng chú ý

Toàn bộ công thức xem ở [Danh_muc_DAX.md](03_Mo_hinh_PowerBI/Danh_muc_DAX.md).

- **So với tuần trước khi đang lọc một tuần:** dùng `REMOVEFILTERS(DM_Tuan)` rồi lọc lại `Tuan = t - 1`. Nếu không gỡ bộ lọc, kết quả trả về trống.
  ```DAX
  Tồn cuối tuần trước =
  VAR t = SELECTEDVALUE(DM_Tuan[Tuan])
  RETURN CALCULATE([Tồn cuối], REMOVEFILTERS(DM_Tuan), DM_Tuan[Tuan] = t - 1)
  ```
- **Lũy kế Pareto theo nhà cung cấp:** xếp hạng động trong ngữ cảnh `ALLSELECTED`.
  ```DAX
  Lũy kế NCC % =
  VAR cur = [Nhập NCC]
  VAR t = CALCULATETABLE(ADDCOLUMNS(VALUES(DM_NCC[MaNCC]), "@v", [Nhập NCC]), ALLSELECTED(DM_NCC))
  RETURN IF(NOT ISBLANK(cur), DIVIDE(SUMX(FILTER(t, [@v] >= cur), [@v]), SUMX(t, [@v])))
  ```
- **Biểu đồ thác nước:** bảng tính toán `DATATABLE` 4 bước (Tồn đầu, Nhập NCC, Trả về, Xuất kho), kết hợp `SWITCH` để biểu đồ ra đúng 3.224,5 + 588,9 + 3,3 − 636,1 = 3.180,6.
- **Tỷ trọng đúng khi người dùng lọc:** chia cho `CALCULATE(..., ALLSELECTED(...))` thay cho `ALL`.

## Thiết kế

- Tông xanh dương chủ đạo, với thẻ KPI đầu tiên tô nổi bật. Mỗi thẻ và mỗi biểu đồ có icon riêng.
- Bảng nhiệt dùng thang màu xanh. Thanh dữ liệu trong bảng: xanh khi tăng, cam khi giảm.
- Khung trang (thanh điều hướng, tiêu đề, icon) là ảnh nền vẽ bằng HTML/SVG rồi xuất PNG. Biểu đồ Power BI đặt lên trên nên vẫn tương tác được.
- Báo cáo ở định dạng PBIR, được sinh tự động từ mã ([report-gen.js](04_Ma_nguon/powerbi/report-gen.js)) và đẩy lên qua Fabric REST API, nên dựng lại hay đổi giao diện chỉ cần chạy lại.

## Cấu trúc thư mục

```
01_Anh_chup/            Ảnh chụp 7 trang báo cáo (tuần 34)
02_Du_lieu/             Dữ liệu gốc + dữ liệu đã chuẩn hóa thành 11 bảng
03_Mo_hinh_PowerBI/     Quan hệ, 50 độ đo DAX (TMDL), bảng thác nước, danh mục DAX
04_Ma_nguon/powerbi/    Bộ sinh báo cáo PBIR và bộ vẽ ảnh nền trang
04_Ma_nguon/web_dashboard/  Bản dashboard web dựng trước khi làm Power BI (chạy trong Claude)
Portfolio_Dashboard_Kho_Vat_Tu.pdf   Bản tóm tắt để đính kèm CV
```

## Công cụ

Power BI Service (TMDL view, DAX, PBIR), Fabric REST API, Excel, JavaScript/Node.js, HTML/SVG.

> Dữ liệu là giả lập, không phải số liệu của doanh nghiệp thật.
