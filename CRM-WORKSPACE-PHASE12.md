# COLOR C WORKSPACE — bản cập nhật nền tảng bước đầu

## Cài đặt
Sao lưu repository, tạo branch thử nghiệm. Giải nén gói patch vào thư mục gốc repository (giữ cấu trúc app/crm), commit và deploy Preview trên Vercel. Không cần chạy SQL cho bản này. Không xóa dữ liệu. Nếu cần hoàn tác, revert commit.

## Thay đổi
- Sidebar desktop thu gọn, menu ngang mobile, giữ route rewrite hiện hữu. Không cam kết chuyển module tức thì: Next.js vẫn tải dữ liệu server.
- Dự phòng thuế nội bộ: tùy chọn biến môi trường CRM_PLANNING_TAX_PCT (0–100). Không đặt biến nếu chưa được kế toán xác nhận; giao diện và Excel không tính sau thuế khi thiếu cấu hình. Đây không phải thuế suất pháp định.
- Đổi nhãn chênh lệch thu/chi phí để tránh gọi là dòng tiền thực tế.
- Giữ nguyên dữ liệu và nghiệp vụ hiện tại.

## Rà soát và việc chưa hoàn thành
- lib/supabase.ts dùng khóa bí mật cho records; RLS không đủ bảo vệ các truy vấn này. Cần kiểm tra từng server action và export, quyền theo dự án, phạm vi staff. TeamWork hiện đọc mọi dự án; attendance cũng tải danh mục dự án. Chưa xử lý phân quyền chi tiết trong patch này. Không coi bản này là bản nâng cấp bảo mật.
- Các SQL cũ nằm trong supabase/. Chưa có schema live, chưa viết migration thay thế hoặc chạy SQL. Cần đối soát dữ liệu thực tế và kiểm tra quyền trước khi chuyển hệ thống.
- Chưa có ledger dòng tiền tách biệt, VAT đầu vào/ra, doanh thu ghi nhận, khóa kỳ và lịch sử lương hoàn chỉnh. Công thức hiện tại vẫn là ước tính trên giá trị hợp đồng và chi phí ghi nhận.
- Chưa kiểm tra production build, trình duyệt, mobile hoặc Supabase live. Kiểm tra 9 assertion cho hàm projection và cấu hình thuế bằng Node 22 đã đạt.
- Trước khi đưa vào vận hành: chạy npm ci, npm run check, npm run build; kiểm tra đăng nhập 3 cấp, từng menu, thu gọn, mobile, tạo/sửa dự án, xuất Excel và PNG, dữ liệu cũ. Chỉ merge khi đạt.
