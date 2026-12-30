# Color C ARP · bản 1

Source đầy đủ. Khi ghép vào nhánh mới hơn, chỉ cần app/arp/, supabase/arp.sql, Tests/arp.mjs và thay đổi area=arp trong app/api/admin-session/route.ts. So sánh route trước khi ghép. Không cần thay đổi next.config.ts hay package.json.

1. Dùng dự án Supabase hiện có của CRM. Cần CRM hoạt động với crm_orders, crm_payments, crm_expenses và crm_expense_sheets. Trong SQL Editor chạy supabase/arp.sql một lần. Script tạo bảng báo giá riêng, không nhập dữ liệu mẫu.
2. Giữ SUPABASE_URL, SUPABASE_SECRET_KEY (chỉ máy chủ), SUPABASE_PUBLISHABLE_KEY, ADMIN_EMAIL như CRM. Không đưa khóa vào Git.
3. Dùng Node 22.18+ dòng 22, npm ci, npm run check, node Tests/arp.mjs, npm run build. Đẩy nhánh lên GitHub, kiểm tra Vercel Preview trước khi phát hành /arp. Đăng nhập và đăng xuất dùng chung phiên CRM.
4. Thử với quản lý tạo báo giá, nhập 5000 × 1200 mm, 1 tấm tính theo m², đơn giá 1,000,000. Kết quả trước thuế 6,000,000. Lưu nháp, xem cảnh báo in, gửi duyệt. Quản lý cấp cao duyệt hoặc trả lại. Dùng Nhân bản khi cần chỉnh nội dung. In qua trình duyệt và chọn Lưu PDF. Nhân viên chỉ có lối vào công việc, chấm công và sổ quỹ CRM.
5. So sánh công nợ theo từng dự án với phiếu thu đến ngày hiện tại. Lãi dự kiến dùng công thức CRM, không phải báo cáo thuế. Dashboard chỉ riêng thẻ đã thu theo tháng, các số khác tổng hợp toàn bộ dự án. Báo giá lưu độc lập, chưa tự chuyển đơn hoặc ghi nhận doanh thu. Các liên kết CRM mở giao diện hiện có. Chưa có quản lý phụ lục, hồ sơ hóa đơn, nhà cung cấp riêng trong ARP.

Nếu không dùng ARP nữa, hoàn nguyên các file ứng dụng trong Git. Giữ bảng arp_quotes để bảo toàn báo giá.
