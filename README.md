# Color C Workspace • Phase 8
## Nếu đã cài Phase 7
Không chạy SQL. Chép bảy file sau từ Patch/app/crm vào app/crm trên branch Preview, giữ nguyên cấu trúc thư mục.

- page.tsx
- luong/page.tsx
- doi-soat/page.tsx
- tai-chinh/page.tsx
- workspace8.tsx
- workspace8.css
- trend8.tsx

Không có thay đổi cơ sở dữ liệu, phân quyền hay công thức tài chính ở bước này. Nếu có tùy chỉnh sau Phase 7, so sánh trước khi ghi đè.
## Nếu đang ở Phase 6
Chép cả Patch/app vào gốc source đã cài đủ Phase 6. Nếu ở bản 4B Export, Payroll hoặc Phase 5 thì xem PHASE6.md về cài SQL trước. Không upload các thư mục Rollback, Preview, Tests hay SQL lên app.
## Sử dụng
Dùng Ctrl+K hoặc Command+K để tìm chức năng. Có thể gõ không dấu rồi Enter mở mục đầu tiên. Trên điện thoại bấm Menu. Trạng thái thu gọn được nhớ trên thiết bị. Biểu đồ theo ngày ở tuần và tháng, theo tháng ở năm. Chế độ hôm nay chỉ dùng số tổng. Dữ liệu chốt lấy theo ngày chốt, thực thu theo ngày thu. Chọn cột hoặc mở bảng bên dưới để xem chính xác. Ảnh trong Preview dùng dữ liệu giả lập.
## Khôi phục
Ưu tiên revert commit. Nếu từ Phase 7, chép Rollback-Phase7/app vào gốc, sau đó xóa riêng workspace8.tsx, workspace8.css và trend8.tsx. Không xóa thư mục CRM. Nếu từ phiên bản cũ hơn hãy revert commit cài gói này để tránh trộn phiên bản.
