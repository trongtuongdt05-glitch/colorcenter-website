# Color C ARP V10 — Quyết toán và hoa hồng

## Triển khai

Gói dùng cho Color Center đã chạy SQL V8, bao gồm giao diện V9. Giữ lại tài khoản, biến môi trường, lib, public và các phần còn lại của website. Không đưa dữ liệu thử vào sản phẩm.

1. Sao lưu Supabase và nhánh Git. Nếu đã sửa riêng app/arp, so sánh trước khi gộp.
2. Chạy toàn bộ supabase/arp-v10.sql trong SQL Editor của môi trường thử nghiệm trước. Không chạy lại SQL cũ. Script bổ sung bảng, view, thủ tục ghi hoa hồng, cột đánh dấu TNCN và chỉ mục. Chọn giờ ít người dùng nếu bảng giao dịch lớn.
3. Gộp app/arp vào đúng gốc repository, gồm cả thư mục [slug]. Chạy npm run build và node Tests/arp-v10.mjs với Node 22.18+ hoặc 24. Kiểm tra Vercel Preview với tài khoản cấp cao và nhân viên. Khi đã đối chiếu, cập nhật SQL trên hệ thống thật trước khi phát hành mã mới.
4. Nếu có lỗi trước khi ghi lương, quay về bản Git trước và giữ bản sao dữ liệu. Nếu đã ghi đợt, đối chiếu các khoản liên kết trước khi thay phiên bản. Không tự xóa bảng hoa hồng hoặc khôi phục dữ liệu đè lên giao dịch mới.

## Luồng vận hành

- Nhân viên vào Lịch thi công, chọn việc rồi chấm công. Nút giờ mẫu dựa trên ngày 8 giờ. Ghi số phút tăng ca thực tế nằm trong ca. Hệ số tiền công tăng ca là 1.5. Không tính lại ca đã duyệt cũ.
- Quản lý nhập vật tư từ nhà cung cấp. Khi xuất, chọn dự án để ghi nhận giá vốn. Không nhập lại khoản xuất kho hoặc tiền công vào chi trực tiếp. Chi thuê ngoài, vận chuyển và số phát sinh chưa ghi nơi khác nhập vào Chi trực tiếp, kèm nội dung.
- Quản lý cấp cao mở Nhân sự → Hồ sơ nhân viên, lưu đơn giá của người nhận. Duyệt ca, kiểm tra thu tiền, đối chiếu thẻ kho và xử lý các khoản chi còn thiếu.
- Mở Tài chính → Quyết toán & hoa hồng. Lọc công trình lỗ, nợ quá hạn, chờ duyệt công hoặc còn nguồn chia. Báo cáo lũy kế theo công trình. Chọn dự án để xem tiền công và giờ theo người.
- Giá trị đơn gồm VAT và phụ lục. Lãi trước hoa hồng = giá trị đơn trừ vật tư đã xuất, công duyệt gồm phụ cấp ca và chi trực tiếp. Lãi sau hoa hồng trừ thêm tổng hoa hồng gộp đã ghi. Thuế khấu trừ là một phần hoa hồng, không trừ vào lãi thêm lần nữa. Chưa phân bổ chi phí chung, thuế doanh nghiệp hoặc các điều chỉnh lương ngoài dự án. Đây là báo cáo quản trị tạm tính.
- Nguồn chia = phần dương của số nhỏ hơn giữa giá trị đơn và tiền đã thu, trừ chi phí dự án, hoa hồng đã ghi và tiền giữ lại đợt này. Khoản giữ lại không tạo bút toán và cần nhập lại khi tính đợt sau. Đây là giới hạn tính theo dự án, không kiểm tra số dư ngân hàng.
- Nhập % quỹ và % quỹ của quản lý. Bấm Chia theo giờ duyệt. Phần thợ tính theo tỷ trọng tổng số giờ thường và tăng ca đã duyệt của người có hồ sơ, loại quản lý đã chọn. Kiểm tra hồ sơ thiếu. Một giờ tăng ca có trọng số một giờ khi chia thưởng, hệ số 1.5 áp dụng riêng cho tiền lương. Nếu đổi tỷ lệ, bấm tính lại. Cho phép sửa số tiền thủ công trong nguồn chia. Không có tỷ lệ hoa hồng cố định.
- Mỗi người mỗi đợt chọn không trừ, theo tỷ lệ hoặc số tiền do kế toán xác nhận. Các lựa chọn chỉ áp dụng cho đợt đó. Tại Bảng lương → Điều chỉnh lương, nhập riêng số TNCN tiền lương nếu có, tối đa một khoản còn hiệu lực cho mỗi người mỗi tháng. Không nhập lại phần đã trừ trên hoa hồng. Không tự xác định thuế suất, khai hoặc nộp thuế.
- Xác nhận ghi vào lương sẽ ghi toàn bộ đợt theo ngày đã chọn, không thực hiện chuyển tiền. Kiểm tra lịch sử và phiếu lương. Muốn sửa cần hủy cả đợt kèm lý do trong kỳ mở, rồi lập lại. Chỉ khóa kỳ sau khi đối chiếu. Khi có phát sinh mới sau phân bổ, lãi sẽ thay đổi, không tự thu hồi hoa hồng cũ. Khi mạng lỗi, kiểm tra lịch sử trước khi gửi lại.
- Bảng lương và Excel tách thưởng, hoa hồng, TNCN hoa hồng, TNCN tiền lương và khấu trừ khác. Sổ lãi lỗ cũ hiển thị trước hoa hồng. Xem số sau hoa hồng ở Quyết toán. Nhân viên chỉ xem lương cá nhân, không mở được báo cáo phân bổ.

## Ví dụ giả lập

Đơn 50,000,000 đ, thu 42,000,000 đ, chi phí 28,000,000 đ, giữ lại 2,000,000 đ. Nguồn chia 12,000,000 đ. Quỹ minh họa 20% là 2,400,000 đ. Quản lý nhận 40% quỹ là 960,000 đ. Hai thợ làm 36 và 24 giờ nhận 864,000 đ và 576,000 đ trước khấu trừ. Lãi quản trị sau hoa hồng còn 19,600,000 đ. Các tỷ lệ và khoản trừ trong ảnh chỉ là dữ liệu thử.
