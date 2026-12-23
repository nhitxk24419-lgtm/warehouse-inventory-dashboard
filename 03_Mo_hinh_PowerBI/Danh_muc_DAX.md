# Danh mục 50 độ đo DAX

Đơn vị tiền: triệu đồng. Nhóm theo bảng dữ liệu chứa độ đo.


## F_TonKho

| Độ đo | Công thức |
|---|---|
| Tồn đầu | `DIVIDE(SUM(F_TonKho[TonDau]), 1e6)` |
| Tồn cuối | `DIVIDE(SUM(F_TonKho[TonCuoi]), 1e6)` |
| Tồn cuối tuần trước | `VAR t = SELECTEDVALUE(DM_Tuan[Tuan]) RETURN CALCULATE([Tồn cuối], REMOVEFILTERS(DM_Tuan), DM_Tuan[Tuan] = t - 1)` |
| % Tồn cuối so tuần trước | `DIVIDE([Tồn cuối] - [Tồn cuối tuần trước], [Tồn cuối tuần trước])` |
| Tỷ trọng tồn | `DIVIDE([Tồn cuối], CALCULATE([Tồn cuối], ALLSELECTED(DM_VatTu), ALLSELECTED(F_TonKho[NhomTop7]), ALLSELECTED(DM_Kho)))` |
| Số mặt hàng tồn | `DISTINCTCOUNT(F_TonKho[MaVT])` |
| Số kho | `DISTINCTCOUNT(F_TonKho[MaKho])` |
| Chưa phân nhóm | `CALCULATE([Tồn cuối], DM_VatTu[NhomVT] = "Chưa phân nhóm")` |
| % Chưa phân nhóm | `DIVIDE([Chưa phân nhóm], [Tồn cuối])` |

## F_Nhap

| Độ đo | Công thức |
|---|---|
| Tổng nhập | `DIVIDE(SUM(F_Nhap[ThanhTien]), 1e6)` |
| Nhập NCC | `CALCULATE([Tổng nhập], F_Nhap[NguonNhap] = "Mua NCC")` |
| Trả về | `CALCULATE([Tổng nhập], F_Nhap[NguonNhap] = "Trả về")` |
| Số NCC | `CALCULATE(DISTINCTCOUNT(F_Nhap[MaNCC]), F_Nhap[NguonNhap] = "Mua NCC")` |
| Số CT trả về | `CALCULATE(DISTINCTCOUNT(F_Nhap[MaCT]), F_Nhap[NguonNhap] = "Trả về")` |
| Tỷ trọng top 3 NCC | `DIVIDE(SUMX(TOPN(3, VALUES(DM_NCC[MaNCC]), [Nhập NCC]), [Nhập NCC]), [Nhập NCC])` |
| Lũy kế NCC % | `VAR cur = [Nhập NCC] VAR t = CALCULATETABLE(ADDCOLUMNS(VALUES(DM_NCC[MaNCC]), "@v", [Nhập NCC]), ALLSELECTED(DM_NCC)) VAR tong = SUMX(t, [@v]) VAR cum = SUMX(FILTER(t, [@v] >= cur), [@v]) RETURN IF(NOT ISBLANK(cur), DIVIDE(cum, tong))` |
| Tỷ trọng nhập | `DIVIDE([Tổng nhập], CALCULATE([Tổng nhập], ALLSELECTED(DM_NCC), ALLSELECTED(DM_CongTrinh), ALLSELECTED(DM_VatTu), ALLSELECTED(F_Nhap[NguonNhap])))` |
| Nhập tuần trước | `VAR t = SELECTEDVALUE(DM_Tuan[Tuan]) RETURN CALCULATE([Tổng nhập], REMOVEFILTERS(DM_Tuan), DM_Tuan[Tuan] = t - 1)` |
| % Nhập so tuần trước | `DIVIDE([Tổng nhập] - [Nhập tuần trước], [Nhập tuần trước])` |
| Số lượng nhập | `SUM(F_Nhap[SoLuong])` |

## F_Xuat

| Độ đo | Công thức |
|---|---|
| Tổng xuất | `DIVIDE(SUM(F_Xuat[ThanhTien]), 1e6)` |
| Xuất tuần trước | `VAR t = SELECTEDVALUE(DM_Tuan[Tuan]) RETURN CALCULATE([Tổng xuất], REMOVEFILTERS(DM_Tuan), DM_Tuan[Tuan] = t - 1)` |
| % Xuất so tuần trước | `DIVIDE([Tổng xuất] - [Xuất tuần trước], [Xuất tuần trước])` |
| Thay đổi xuất | `IF(NOT ISBLANK([Xuất tuần trước]) \|\| NOT ISBLANK([Tổng xuất]), [Tổng xuất] - [Xuất tuần trước])` |
| Số công trình xuất | `DISTINCTCOUNT(F_Xuat[MaCT])` |
| Xuất CT lớn nhất | `MAXX(VALUES(DM_CongTrinh[MaCT]), [Tổng xuất])` |
| CT xuất nhiều nhất | `CONCATENATEX(TOPN(1, VALUES(DM_CongTrinh[CongTrinh]), [Tổng xuất]), DM_CongTrinh[CongTrinh], ", ")` |
| Tỷ trọng xuất | `DIVIDE([Tổng xuất], CALCULATE([Tổng xuất], ALLSELECTED(DM_CongTrinh), ALLSELECTED(DM_VatTu)))` |
| Dùng nhiều | `CALCULATE([Tổng xuất], F_Xuat[NhomSuDung] = "Dùng nhiều")` |
| Số VT dùng nhiều | `CALCULATE(DISTINCTCOUNT(F_Xuat[MaVT]), F_Xuat[NhomSuDung] = "Dùng nhiều")` |
| % Dùng nhiều | `DIVIDE([Dùng nhiều], [Tổng xuất])` |
| Phần còn lại | `[Tổng xuất] - [Dùng nhiều]` |
| VT đứng đầu | `CONCATENATEX(TOPN(1, VALUES(DM_VatTu[TenVatTu]), [Dùng nhiều]), DM_VatTu[TenVatTu], ", ")` |
| Giá trị VT đứng đầu | `MAXX(VALUES(DM_VatTu[MaVT]), [Dùng nhiều])` |
| Số lượng xuất | `SUM(F_Xuat[SoLuong])` |

## F_DichVu

| Độ đo | Công thức |
|---|---|
| Dịch vụ ngoài | `DIVIDE(SUM(F_DichVu[ChiPhi]), 1e6)` |
| Số CT dịch vụ | `DISTINCTCOUNT(F_DichVu[MaCT])` |
| Số dòng dịch vụ | `COUNTROWS(F_DichVu)` |
| Số loại dịch vụ | `DISTINCTCOUNT(F_DichVu[LoaiDV])` |
| Chi phí DV lớn nhất | `MAXX(VALUES(DM_CongTrinh[MaCT]), [Dịch vụ ngoài])` |
| CT dịch vụ lớn nhất | `CONCATENATEX(TOPN(1, VALUES(DM_CongTrinh[CongTrinh]), [Dịch vụ ngoài]), DM_CongTrinh[CongTrinh], ", ")` |
| Tỷ trọng dịch vụ | `DIVIDE([Dịch vụ ngoài], CALCULATE([Dịch vụ ngoài], ALLSELECTED(DM_CongTrinh), ALLSELECTED(F_DichVu[LoaiDV]), ALLSELECTED(F_DichVu[SoPhieu])))` |

## F_TonLau

| Độ đo | Công thức |
|---|---|
| Tồn lâu | `DIVIDE(CALCULATE(SUM(F_TonLau[GiaTri]), F_TonLau[PhamVi] = "Trong tồn"), 1e6)` |
| Số lô tồn lâu | `CALCULATE(COUNTROWS(F_TonLau), F_TonLau[PhamVi] = "Trong tồn")` |
| Số MH tồn lâu | `CALCULATE(DISTINCTCOUNT(F_TonLau[MaVT]), F_TonLau[PhamVi] = "Trong tồn")` |
| % Tồn lâu trong tồn kho | `DIVIDE([Tồn lâu], [Tồn cuối])` |
| Ngoài tổng tồn | `DIVIDE(CALCULATE(SUM(F_TonLau[GiaTri]), F_TonLau[PhamVi] <> "Trong tồn"), 1e6)` |
| Tồn lâu tuần trước | `VAR t = SELECTEDVALUE(DM_Tuan[Tuan]) RETURN CALCULATE([Tồn lâu], REMOVEFILTERS(DM_Tuan), DM_Tuan[Tuan] = t - 1)` |
| % Tồn lâu so tuần trước | `DIVIDE([Tồn lâu] - [Tồn lâu tuần trước], [Tồn lâu tuần trước])` |
| Số lượng tồn lâu | `CALCULATE(SUM(F_TonLau[SoLuong]), F_TonLau[PhamVi] = "Trong tồn")` |
