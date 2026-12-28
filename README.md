# Color C • Quyết toán lương
Dành cho source (5) đã cài Phase 4B Export. Chỉ tải thư mục app bên trong Patch lên gốc GitHub. Không đưa Rollback lên cùng.
1. Sao lưu và chạy trên Supabase thử nghiệm trước. Kiểm tra bằng SELECT work_day,employee_id,regular_minutes,work_minutes,daily_rate,overtime_factor FROM public.crm_daily_shifts LIMIT 1;
Nếu thiếu view hoặc cột, dừng cài và lấy định nghĩa view đang dùng cho chấm công. Source ZIP không kèm định nghĩa này.
2. Chạy SQL/colorc-pay.sql trong SQL Editor. Migration dùng giao dịch, thêm bảng, view và trigger, không xóa lịch sử. Preview cần trỏ tới database thử nghiệm.
3. Deploy Patch qua nhánh Preview. Vào Chấm công → Quyết toán và thanh toán lương. Admin xác định bằng ADMIN_EMAIL, quản lý xem và xuất, nhân viên không vào trang quyết toán.
4. Chọn tháng. Kiểm tra ca chính và tăng ca. Ghi từng khoản kèm mã chứng từ riêng. Số dư bằng lương ca cộng thưởng và phụ cấp trừ TNCN nhập tay, khấu trừ, ứng lương và các đợt đã trả. Ứng bị giới hạn bởi số dư hiện có. Hệ thống không tự nhập thanh toán cũ. Không ghi cùng giao dịch hai lần với hai phiếu khác nhau. Không sửa/xóa bút toán đã ghi trên giao diện.
5. Chọn tên và in bằng Ctrl+P. Kiểm tra Excel. Đối soát hết trước khi khóa. Khóa theo tháng của ngày bắt đầu ca, áp dụng toàn công ty. Nếu sửa ca khi đã khóa, trang chấm công cũ có thể báo lỗi lưu chung. Admin mở lại từ trang quyết toán có ghi lý do. Tránh thao tác đồng thời khi chốt.
6. Sau khi thử đạt, lặp lại SQL trên production rồi merge. Không phát sinh phiếu chi dự án khi trả lương. Các khoản bổ sung không tự phân bổ về dự án. Số liệu dựa trên view ca hiện hành, không phải ảnh chụp bất biến khi thay đổi định nghĩa view.
## Khôi phục
Revert commit hoặc khôi phục attendance-desk.tsx từ Rollback và xóa riêng thư mục app/crm/luong mới. Giữ SQL và lịch sử để bảo toàn khóa kỳ. Nếu cần mở khóa, dùng Admin trước khi gỡ giao diện.
## Kiểm thử
Tại gốc gói đã giải nén, cài npm install @electric-sql/pglite và chạy node Tests/test.mjs. Test chạy trong bộ nhớ với dữ liệu giả, không cần tài khoản Supabase.
