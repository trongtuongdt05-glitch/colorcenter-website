# Cập nhật CRM Color C

1. Giải nén vào thư mục gốc của repository Color Center để gộp các tệp theo đúng đường dẫn.
2. Với cơ sở dữ liệu CRM hiện có, chạy `supabase/crm-v2.sql` trong Supabase SQL Editor trước khi triển khai mã nguồn. Cơ sở dữ liệu mới cần chạy theo thứ tự trong CRM-SETUP.md, sau đó chạy `crm-v2.sql`.
3. Triển khai lại website. Mở `/crm`, đăng nhập bằng tài khoản `ADMIN_EMAIL` hiện có và vào **Tài khoản** để tạo người dùng CRM.

| Cấp quyền | Tính năng |
| --- | --- |
| Quản lý cấp cao | Dự án, sổ chi, tài chính, lịch, khách hàng, xuất Excel và quản lý tài khoản CRM |
| Quản lý | Dự án, sổ chi, tài chính, lịch, khách hàng và xuất Excel |
| Nhân viên | Xem thông tin triển khai chung và cập nhật tiến độ công việc |

**Cách tính**

- Tổng tiền dòng chi = đơn giá × số lượng.
- Thuế = tổng tiền × tỷ lệ thuế, làm tròn đến đồng.
- Thực chi = tổng tiền − nhân công − thuế. Tổng đã chi của dự án lấy từ các dòng cùng mã đơn.
- Doanh thu thực tế = giá trị hợp đồng − thực chi. Hoa hồng tính trên phần dương của doanh thu thực tế. Phần doanh nghiệp = doanh thu thực tế − hoa hồng.
- Còn lại sau tạm ứng = giá trị hợp đồng − tạm ứng, tối thiểu bằng 0. Bảng công nợ dùng các khoản tiền thực nhận đã ghi trong **Các khoản đã thu**.
