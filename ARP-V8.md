# Color C ARP V8

## Nâng cấp từ V7

1. Sao lưu Supabase và nhánh Git hiện tại, thử trước ở môi trường kiểm thử. Chọn thời điểm không có người đang chấm hoặc duyệt công. Trong SQL Editor chạy toàn bộ supabase/arp-v8.sql trên database V7. Kiểm tra thành công trước khi triển khai. Không chạy lại SQL V3 đến V7 sau script này vì các script cũ có thể thay thế công thức V8.
2. Giải nén và kéo app, Tests, supabase và ARP-V8.md vào gốc repo V7. Kiểm tra Vercel Preview, sau khi phát hành yêu cầu người dùng tải lại trang. Không dùng giao diện duyệt công cũ sau khi đổi SQL. Nếu cần quay lại, khôi phục cả ứng dụng và database từ bản sao tương ứng.
3. Không cần thêm package. Build dùng jszip đã có trong source Color Center. Kiểm tra bằng npm run build, node Tests/arp-v8.mjs trên Node 22.18+ dòng 22. Giữ tài khoản và biến môi trường hiện tại.

## Lịch và cách chấm

- Mở /arp?tab=calendar hoặc chọn Nhân sự → Lịch chấm công. Chọn tháng, người và ngày để xem ca, dự án, ghi chú, tình trạng duyệt. Quản lý xem toàn đội. Nhân viên chỉ thấy lịch của mình. Lịch liệt kê công đã chấm, không phải lịch phân ca dự kiến. Ô trống chưa có ca, không tự quy nghỉ. Có thể mở lại Bảng công tháng theo hàng nhân viên.
- Chọn Chấm công của tôi để nhập ngày đã chọn. Nhân viên tự ghi ca. Ví dụ 08:00 đến 19:00, nghỉ 60 phút, tăng ca 120 phút. Tổng làm 10 giờ, trong đó 8 giờ thường và 2 giờ tăng ca. Nhập số phút tăng ca thực tế, không tự coi giờ thứ 9 là tăng ca. Kiểm tra thông tin trước khi lưu.
- Mỗi người một dòng mỗi dự án mỗi ngày. Các khoảng giờ trong cùng ngày không được trùng. Ca qua đêm dùng Tổng số giờ hoặc chia theo ngày. Ca cũ chỉ có tổng giờ, không tự gán thời điểm vào, ra. Tổng hợp nhiều nhân viên trên lịch là tổng giờ của nhóm.
- Ngày hiển thị dd/mm/yyyy, tháng mm/yyyy, giờ HH:mm theo giờ Việt Nam. Bấm biểu tượng lịch để chọn hoặc gõ đủ chữ số. Trình chọn gốc có thể theo ngôn ngữ thiết bị. Nhập số với dấu phẩy phân nhóm nghìn, dấu chấm thập phân. Số điện thoại và mã chứng từ giữ nguyên.

## Tiền công

- Quản lý cấp cao mở Hồ sơ nhân viên. Kiểm tra lại giá ngày công mặc định bằng đơn giá giờ cũ × 8. Script thay đơn giá tăng ca mặc định trong hồ sơ bằng đơn giá giờ × 1.5. Tiền ca đã duyệt trước V8 không tự tính lại. Ca cũ đang chờ và ca mới duyệt theo công thức V8.
- Đơn giá giờ = đơn giá ngày / 8. Đơn giá tăng ca = đơn giá ngày × 1.5 / 8. Không làm tròn đơn giá trung gian. Làm tròn tổng tiền ca đến đồng, sau đó cộng phụ cấp ca. Ví dụ 400,000 đ/ngày, 8 giờ thường và 2 giờ tăng ca = 550,000 đ trước phụ cấp.
- Kiểm tra đơn giá ngày khi duyệt ca. Áp dụng cùng một hệ số theo yêu cầu. Không tự phân biệt ngày lễ, ngày nghỉ, ca đêm. Cơ chế khóa kỳ V6 vẫn áp dụng.

## Tiến độ, kho và xuất file

- Tiến độ sản xuất cho phép quản lý chọn giai đoạn, người phụ trách, hạn và ghi chú. Hạn giai đoạn độc lập với hạn thu tiền. Lịch sử hiển thị khi chọn thẻ công trình.
- Chỉ cấp cao được sửa hoặc hủy phiếu kho mới nhất còn hiệu lực cho từng vật tư, theo thứ tự ghi nhận. Sửa số lượng, nội dung và tổng giá trị phiếu nhập. Xuất kho tự tính lại giá vốn. Không đổi mã vật tư, dự án, ngày hoặc nhà cung cấp trên phiếu đã ghi. Hệ thống chặn vượt tồn và giảm giá trị nhập thấp hơn số đã trả. Mọi thay đổi cần lý do và có nhật ký.
- Các màn hình có Xuất CSV được bổ sung Xuất Excel. Bảng tính có tiêu đề, lọc, cố định hàng và cột. Không có dữ liệu mẫu trong Patch.

## V8.1 – Đối chiếu công
Đã cài V8 thì chỉ cần cập nhật app/arp/payroll.tsx, không chạy lại SQL. Từ V7 làm theo hướng dẫn đầu tài liệu.
Trong Bảng công, chọn tên để mở phiếu lương, chọn số ca chờ để xem lịch tháng hoặc chọn ô có giờ để mở ngày tương ứng. Xuất Excel riêng cho bảng đối chiếu. Ngày có nhiều ca duyệt chỉ đếm một lần. Công quy đổi chỉ tính giờ thường đã duyệt chia 8.

## V8.2 – Tốc độ và lịch
Từ V8 hoặc V8.1, chép thư mục app/arp trong gói vào đúng vị trí, giữ các tệp khác. Không chạy lại SQL. Từ V7 thực hiện nâng cấp V8 như đầu tài liệu.
Mở /arp/lich hoặc /arp/lich?day=2026-12-10. Chọn ngày hoặc lọc nhân viên trong cùng tháng dùng dữ liệu đã tải. Tải lại để nhận thay đổi mới do người khác nhập. Khi ở lịch, các số đếm nhắc việc, báo giá và ca chờ toàn hệ thống được ẩn, các mục tương ứng vẫn mở được từ menu. Lịch vẫn hiển thị số ca chờ của tháng theo bộ lọc.
