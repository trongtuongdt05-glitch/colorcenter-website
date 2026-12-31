# Color C ARP V9 — Dự án, kho và công nhân viên

## Cập nhật từ V8, V8.1 hoặc V8.2
1. Lưu nhánh Git hiện tại. Giải nén tại gốc repository Color Center và gộp thư mục app/arp, giữ nguyên [slug], lich và document. Nếu đã sửa code riêng, đối chiếu trước khi ghi đè. Không xóa lib, public, Supabase hay các phần khác của site.
2. Bản này dùng SQL V8 hiện có, tài khoản chung và các biến môi trường cũ. Không chạy lại SQL. Không thêm thư viện. Chạy npm run build và node Tests/arp-v9.mjs trên Node 22.18+ hoặc 24. Kiểm tra Vercel Preview trước khi phát hành. Muốn quay lại, khôi phục nhánh trước cập nhật.
3. Các tab có đường dẫn riêng. Gõ Ctrl K hoặc Cmd K trên máy tính để lọc menu không dấu. Điện thoại mở Danh mục. Các trang dùng dữ liệu rút gọn không hiển thị tổng nhắc việc toàn hệ thống. Xem Nhắc việc để xem danh sách.

## Tình huống kiểm tra trước khi dùng chính thức
- Kho vật tư → Thêm vật tư. Mỗi quy cách là một mã riêng. Tên và thông số được ghép thành một tên tìm kiếm chung để giữ dữ liệu cũ. Dùng cùng đơn vị cho nhập và xuất. Nhập 10 tấm tổng 2,400,000 đ từ nhà cung cấp. Kiểm tra nợ nhà cung cấp. Không nhập lại tiền mua này ở Chi trực tiếp nếu đã hạch toán qua kho.
- Dự án → chọn công trình → Chọn vật tư xuất kho → Xuất. Xuất 3 tấm thì còn 7 tấm, giá vốn dự kiến 720,000 đ. Máy chủ kiểm tra lại tồn và giá khi lưu. Mở Thẻ kho để đối chiếu lịch sử chưa hủy. Phiếu đang hỗ trợ một vật tư mỗi lần. Khi chọn từ kho độc lập cần chọn dự án nhận vật tư.
- Nhân viên đăng nhập tài khoản riêng → Lịch thi công → Chấm công của tôi hoặc chọn Chấm công tại một việc đã giao. Kiểm tra dự án và ngày. Nút cả ngày điền 08:00–17:00, nghỉ 60 phút. Hai nút nửa ngày điền 08:00–12:00 và 13:00–17:00, không nghỉ. Điều chỉnh theo thực tế. Các nút này đặt lại tăng ca về 0. Nhập 08:00–19:00, nghỉ 60 phút, tăng ca 120 phút sẽ được 8 giờ thường và 2 giờ tăng ca. Ca qua đêm dùng Tổng số giờ hoặc chia theo ngày. Không tự suy ra tăng ca.
- Quản lý cấp cao → Chấm công → Chờ duyệt → Duyệt / Hủy. Kiểm tra giá công và phụ cấp trước khi duyệt. Lương tăng ca bằng đơn giá ngày chia 8 nhân 1.5. Với đơn giá ngày 400,000 đ, ca ví dụ tính 550,000 đ chưa phụ cấp. Đối chiếu Bảng công, Bảng lương và Chi phí công trình. Ca chưa duyệt không cộng vào chi phí. Không nhập lại ca đã duyệt như khoản chi nhân công.
- Tổng chi dự án gồm chi trực tiếp, giá vốn xuất và công đã duyệt. Chênh lệch tạm tính dùng giá trị đơn và phụ lục, khác với số tiền thực thu. Các khoản điều chỉnh lương chung theo tháng chưa phân bổ riêng cho dự án.
- Dữ liệu hiển thị theo lần tải. Tải lại khi người khác vừa thay đổi dữ liệu. Thử bằng tài khoản và dữ liệu kiểm thử riêng trước khi triển khai thật.
