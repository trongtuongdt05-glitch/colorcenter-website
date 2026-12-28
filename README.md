# Color C Workspace • Phase 7 • Đối soát
Nếu đã cài đầy đủ Phase 6, chỉ chép Patch/app/crm/page.tsx và toàn bộ Patch/app/crm/doi-soat vào app/crm trên nhánh thử. Không cần chạy SQL mới. Nếu chưa cài Phase 6, đọc PHASE6.md và làm theo hướng dẫn của bản đó với thư mục Patch trong gói này. Giữ bản sao repository và database.
## Sử dụng
Từ menu Đối soát hoặc /crm/doi-soat. Admin và quản lý xem, lọc, xuất Excel. Nhân viên không truy cập. Trang không ghi dữ liệu. Chọn tháng và bấm Lọc. Chọn thẻ mức độ để đổi nhanh, thao tác này bỏ bộ lọc khác. Mở hồ sơ để kiểm tra nguồn trước khi xử lý.
- Sai lệch gồm chồng ca (kể cả qua tháng), thiếu/trùng phiếu, sai ngày hoặc công trình, sai tiền, số dư ứng hoặc lương âm.
- Cần kiểm tra gồm phí thiếu nguồn, nhân công nhập tay cùng ngày có ca cho cùng nhân viên và dự án, khoản ứng không gắn hồ sơ và nợ quá hạn. Chỉ phát hiện trùng tiềm năng theo ID, không tự sửa.
- Cần theo dõi gồm ứng chưa hoàn, chi hộ chưa trả, lương còn trả hoặc khách trả trước. Ngày cuối kỳ là mốc đối chiếu số dư. Lương tính cả tháng. Sổ quỹ cá nhân mở từ liên kết hiển thị lũy kế hiện tại, có thể khác kỳ đã chọn. Một phiếu có thể có nhiều cảnh báo, không cộng dồn các dòng.
- Mỗi lần xuất truy vấn lại dữ liệu. Nếu có người chỉnh sửa cùng lúc, kết quả có thể thay đổi. Khi một nguồn không tải được, báo cáo một phần có cảnh báo và Excel bị chặn. Không thể xác nhận dữ liệu chưa từng nhập vào CRM hay giao dịch ngoài hệ thống.
## Khôi phục
Revert commit. Nếu đang dùng Phase 6, có thể chép Rollback-Phase6/app/crm/page.tsx về app/crm và xóa riêng thư mục doi-soat mới. Khi trở về các bản cũ hơn cũng cần bỏ doi-soat và xem PHASE6.md.
## Kiểm thử
Build production, kiểm tra API ba vai trò và nguồn lỗi mô phỏng, mở Excel và thử lọc trên Chromium 390px, 1366px. Tests/review-test.cjs dùng cùng cấu trúc build CommonJS như Tests/audit-test.cjs, biên dịch doi-soat/checks.ts với --strict. Chưa chạy trên database thật.
