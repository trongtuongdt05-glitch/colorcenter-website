# Cập nhật CRM Color C

1. Chạy `supabase/crm-operations.sql` trong SQL Editor của dự án Supabase đang dùng cho CRM. Cần có bảng dự án và phiếu chi của bản CRM hiện tại.
2. Chép các tệp trong gói vào đúng đường dẫn trong repository, rồi triển khai website.
3. Vào Nhân viên để tạo hồ sơ và nhập đơn giá công. Vào Kho vật tư để tạo danh mục và nhập số lượng hiện có.
4. Trong dự án, chọn người phụ trách, thợ và vật tư dự kiến. Trong Sổ chi, chọn mã vật tư để điền tên và đơn giá.

## Chấm công và Sổ chi

- Quản lý và Quản lý cấp cao có thể ghi ca. Quyền sửa chi phí trong thời gian thi công được áp dụng khi sửa ca đã ghi.
- Công được tính trên thời gian thực làm của từng ca sau khi trừ thời gian nghỉ. Một công là 480 phút. Phần vượt 480 phút là tăng ca. Nếu giờ kết thúc sớm hơn giờ bắt đầu, hệ thống tính qua nửa đêm.
- Đơn giá công lấy từ hồ sơ nhân viên khi ghi ca. Mặc định hệ số tăng ca 1,5; có thể thay đổi trên từng ca. Phiếu đồng bộ ghi nhận chi phí nhân công trước thuế. Không ghi thêm phiếu thủ công cho cùng ca.
- Phiếu tạo từ chấm công cập nhật cùng lần lưu ca và được sửa tại mục Chấm công.
- Số lượng tồn kho do người dùng cập nhật trong danh mục. Chọn mã vật tư vào dự án hoặc phiếu chi chưa tạo giao dịch xuất kho.
