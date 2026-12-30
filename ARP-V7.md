# Color C ARP V7

## Cài đặt trên V6

1. Sao lưu dữ liệu. Dùng SQL Editor trong cùng Supabase, chạy toàn bộ supabase/arp-v7.sql sau V6. Script thêm cột phiên bản, lịch sử chỉnh sửa, bảng tài liệu và bucket riêng colorc-arp-private. Kiểm tra bucket ở trạng thái Private và rà soát chính sách Storage hiện có nếu dự án có chính sách cho phép truy cập rộng. Không đặt bucket thành Public.
2. Giải nén, kéo app, supabase và ARP-V7.md vào gốc repo GitHub. Giữ đường dẫn app/arp/document/route.ts. Không cần thay đổi biến môi trường. Dùng Vercel Preview trước khi triển khai chính thức.
3. Đăng nhập với quản lý cấp cao, thử tải PDF nhỏ vào công trình mẫu, tải về rồi lưu trữ và khôi phục. Kiểm tra tài khoản nhân viên không mở được tài liệu. Chưa có kiểm thử trên Supabase sản xuất.

## Sử dụng

- Nhấp kính lúp. Hỗ trợ tìm không dấu theo khách hàng, dự án, mã báo giá, số hợp đồng, vật tư, công việc, hóa đơn và tài liệu. Nhân viên chỉ tìm công việc được giao. Không tìm nội dung bên trong tệp.
- Nhấp chuông để xem công việc còn mở đã bắt đầu hoặc bắt đầu trong ba ngày tới. Quản lý còn thấy nợ quá hạn hoặc sắp đến hạn, đơn chờ ký, ca và báo giá chờ duyệt, vật tư thấp. Cập nhật khi mở hoặc tải lại trang, chưa gửi email hoặc thông báo đẩy.
- Sửa dữ liệu chỉ dành cho quản lý cấp cao. Ghi lý do khi đổi tên, điện thoại, địa chỉ liên hệ, tên công trình, hạn thu hoặc tên và mức tồn tối thiểu của vật tư. Thay đổi dữ liệu gốc có thể làm đổi tên hiển thị trên báo cáo và bản in mới. Nội dung báo giá đã lưu và giá trị phiếu giữ nguyên. Nếu có người khác sửa trước, tải lại trang để xem phiên bản mới.
- Quản lý và cấp cao có thể thêm, xem và tải tài liệu theo công trình. Chọn file PDF, JPG hoặc PNG tối đa 4.000.000 byte hoặc nhập liên kết HTTPS. Link ngoài tuân theo quyền chia sẻ của nơi lưu. Cấp cao lưu trữ hoặc khôi phục. Lưu trữ không xóa file và không thu hồi quyền tại dịch vụ ngoài.
- Tổng hợp tài chính hiển thị sáu tháng kết thúc ở tháng chọn. Giá trị đơn gồm VAT và phụ lục, không đồng nghĩa tiền thu. Chi phí gồm xuất kho, chi trực tiếp, công duyệt, thưởng và phụ cấp ngoài ca theo V6. Công nợ hiện tại tính mọi kỳ. Đối chiếu tiền trả nhà cung cấp từ trước V6. Không dùng số lãi ước tính để kê khai thuế.
