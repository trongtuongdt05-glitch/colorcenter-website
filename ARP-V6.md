# Color C ARP V6

## Cài trên V5

1. Sao lưu Supabase, dùng bản thử nếu có. Trong SQL Editor chạy toàn bộ supabase/arp-v6.sql một lần trên cùng dự án đã chạy SQL V3. Script cần các bảng ARP hiện có, bổ sung bốn bảng và trigger, không xóa ca cũ. Có thể chạy lại. Không dùng SQL V6 độc lập trên database trống.
2. Giải nén Patch. Kéo app, supabase, Tests và ARP-V6.md vào gốc repository, commit rồi kiểm tra Vercel Preview. Giữ nguyên biến môi trường. Dùng Node 22.18+ dòng 22, npm ci, node Tests/arp-v6.mjs, npm run build.
3. Kiểm tra /arp bằng tài khoản quản lý cấp cao và nhân viên trước khi đưa vào hoạt động. Không cần khôi phục app/crm. Thay đổi hồ sơ không sửa thông tin đăng nhập.

## Nhân sự

- Quản lý cấp cao vào Hồ sơ nhân viên, mở tên tài khoản, nhập họ tên, bộ phận, đơn giá giờ thường và tăng ca thực trả, phụ cấp mỗi ca. Chỉ tài khoản có vai trò Color C hoặc chủ sở hữu được liệt kê. Đây là mô hình trả theo giờ, không tự quy đổi lương tháng.
- Nhân viên tự chấm giờ theo công trình. Bảng công tháng hiển thị giờ thường + giờ tăng ca. Dấu * chỉ ngày còn ca chờ duyệt. Chỉ ca đã duyệt tính vào tiền công. Trong Chấm công, cấp cao kiểm tra đơn giá trước khi duyệt. Mỗi dòng ca tính một khoản phụ cấp. Đổi đơn giá hồ sơ không tính lại ca cũ.
- Bảng lương → chọn tháng → Xem kỳ. Các khoản ngoài ca chỉ nhập cho nhân viên đã có hồ sơ. Còn trả = tiền công duyệt gồm phụ cấp ca + thưởng + phụ cấp bổ sung − tạm ứng − khấu trừ. Không nhập lại phụ cấp ca vào phụ cấp bổ sung. Chưa tự tính thuế, bảo hiểm, lương cơ bản cố định hay chuyển tiền. Số âm cần đối chiếu riêng.
- Chọn tên để in phiếu PDF. Bảng công và lương hỗ trợ CSV. Quản lý xem bảng tổng hợp, nhân viên chỉ xem cá nhân. Cấp cao cập nhật, hủy khoản điều chỉnh hoặc khoản trả nhà cung cấp kèm lý do.
- Chốt kỳ sau khi duyệt hoặc hủy mọi ca chờ. Khóa ngăn thêm, duyệt, hủy công và ghi hoặc hủy điều chỉnh. Cấp cao mở lại có xác nhận và lý do. Lịch sử cuối bảng lương. Khóa bảo vệ số liệu công và điều chỉnh, không khóa nghiệp vụ kho và thu chi. Phiếu kỳ đã chốt dùng tên lưu theo ca hoặc khoản điều chỉnh. Không lưu bản PDF trên máy chủ.

## Nhà cung cấp và báo cáo

- Công nợ lũy kế = toàn bộ giá trị nhập kho theo nhà cung cấp − khoản trả chưa hủy. Trước khi trả thêm, đối chiếu sao kê và ghi các khoản đã trả trước khi cài V6 theo đúng ngày. Không tự lấy phiếu chi trực tiếp làm thanh toán. Nếu có hàng mua ngoài kho hoặc dư nợ đầu kỳ, đối chiếu riêng. Không ghi lại một lần nữa vào chi phí công trình.
- Chọn tháng tại Nợ nhà cung cấp để xem lịch sử thanh toán và nhập giao dịch thuộc tháng đó. Số dư phía trên luôn là lũy kế toàn bộ. Trả tiền ở đây chỉ tạo bản ghi, không chuyển khoản ngân hàng.
- Kết quả năm lấy năm theo tháng chọn. Đơn và phụ lục ghi theo ngày phát sinh, gồm VAT. Trừ chi trực tiếp, xuất kho, tiền công duyệt, thưởng và phụ cấp bổ sung. Tạm ứng và khấu trừ chỉ tác động số còn trả, không thay đổi số chi phí ước tính. Báo cáo không tự phân bổ thưởng và phụ cấp ngoài ca cho từng dự án. Đây là số quản trị tạm tính, không phải lợi nhuận sau thuế.
