# Color C ARP V3

## Cài đặt

1. Sao lưu dữ liệu, thử trên Supabase và Vercel Preview trước. Dùng cùng dự án Supabase Auth, giữ ADMIN_EMAIL, SUPABASE_URL, SUPABASE_SECRET_KEY (chỉ dùng máy chủ), SUPABASE_PUBLISHABLE_KEY. Không đưa khóa lên GitHub.
2. Dừng nhập liệu trong khi nâng cấp. Chạy toàn bộ supabase/arp.sql V3 trong SQL Editor trước khi phát hành mã. Không chạy lại SQL V2 sau nâng cấp. V2 không lọc phiếu hủy. Không quay lại giao diện cũ để nhập liệu.
3. Giải nén, kéo nội dung bên trong vào thư mục gốc repo Color Center (8), V1 hoặc V2, giữ nguyên đường dẫn. Kiểm tra thay đổi nếu đã tùy biến app/api/admin-session/route.ts. Commit và chờ Vercel build. Mở /arp. Không cần app/crm. Patch không xóa trang cũ. Giữ lib/crm-auth.ts, lib/admin-auth.ts, lib/supabase.ts, lib/colorcenter-server.ts và route phiên đăng nhập. Dùng Node 22.18+ dòng 22. Lệnh kiểm tra npm ci, node Tests/arp.mjs và npm run build.
4. Kiểm tra dự án, phiếu thu, kho và báo giá V2 trước khi tiếp tục. Không tự nhập dữ liệu từ CRM. Nếu nâng từ V1, nhân bản báo giá cũ để gắn với dự án ARP rồi duyệt lại.

## Vận hành

- Chủ sở hữu (ADMIN_EMAIL) đổi cấp tài khoản hiện có trong mục Phân quyền. Thay đổi dùng chung với CRM nếu còn sử dụng. Chưa thêm mới, xóa tài khoản hay đặt lại mật khẩu.
- Quản lý và cấp cao giao việc bằng đúng email đăng nhập. Lịch tháng hiển thị từ ngày bắt đầu đến ngày kết thúc. Nhân viên chỉ thấy việc giao cho email của mình, chấm giờ và xem công cá nhân. Danh sách chọn dự án khi chấm giờ gồm mã và tên tất cả dự án. Không gửi email tự động.
- Nhập giờ thường riêng với tăng ca. Tối đa một dòng mỗi dự án, người và ngày. Các ca V2 được giữ nguyên số giờ và chờ duyệt. Tài khoản cấp cao mở Chấm công → Duyệt / Hủy, nhập đơn giá theo giờ, đơn giá tăng ca thực trả và phụ cấp của ca. Tiền công = làm tròn tổng tiền giờ thường và tăng ca + phụ cấp. Kiểm tra chi phí nhân công từng nhập thủ công để tránh ghi trùng khi duyệt. Bảng lương cộng các ca duyệt theo tháng, chưa tính bảo hiểm, thuế, thưởng hoặc tạm ứng và chưa khóa kỳ.
- Tại Thu tiền và Chi trực tiếp, cấp cao sửa số tiền, nội dung hoặc hủy kèm lý do. Hủy chấm công để nhập lại khi sai. Số tiền về công trình thay đổi ngay cả với kỳ trước. Mục Nhật ký phiếu giữ lịch sử sửa, hủy và duyệt công. Không hỗ trợ hủy ngược kho, đơn hàng hoặc hợp đồng.
- Hóa đơn ghi số, đối tác, giá trị trước thuế, số tiền VAT và liên kết HTTPS tới chứng từ. Không phát hành hóa đơn điện tử, không tự tạo phiếu thu chi. Báo cáo tháng theo ngày nghiệp vụ. Lãi lỗ lũy kế lấy đơn gồm VAT và phụ lục trừ chi trực tiếp, giá vốn xuất kho và tiền công duyệt. Đây là ước tính nội bộ.
