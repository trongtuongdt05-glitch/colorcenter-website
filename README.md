# Color C Workspace • Phase 5
Gói tích hợp cho source (5) đã cài Phase 4B Export, dùng được cả khi đã cài 4B Payroll. Không ghi đè thay đổi riêng sau phiên bản này nếu chưa so sánh. Không cần đưa cả ZIP lên GitHub.

## Cài trên môi trường thử trước
1. Sao lưu Supabase và tạo nhánh Git. Đọc LUONG.md để kiểm tra view crm_daily_shifts. Nếu thiếu view, cần lấy định nghĩa từ database đang chạy. ZIP gốc không chứa định nghĩa này.
2. Trên SQL Editor chạy SQL/colorc-pay.sql nếu chưa cài Payroll, sau đó SQL/colorc-finance.sql. Phải có bảng sổ quỹ, phiếu chi, khoản chi lịch sử và các cột CRM của bản gốc. Không chạy lại toàn bộ SQL cũ.
3. Chép thư mục app nằm trong Patch vào gốc repository. Giữ nguyên thư mục app khác. Preview dùng database thử riêng. Thử tài khoản ADMIN_EMAIL, quản lý, nhân viên. Chỉ triển khai chính thức sau khi đối chiếu với sổ thật.
4. Vào /crm/tai-chinh từ Tổng quan. /crm/luong nằm trong Chấm công. ADMIN_EMAIL ghi sổ và đảo chứng từ, quản lý xem và tải Excel, nhân viên không truy cập hai trang. Tên thợ nhập tay không cấp quyền. Chọn hồ sơ từ danh sách thợ hoặc người phụ trách và liên kết tài khoản. Nhân viên chỉ xem công trình được gán, không đổi tiến độ. Quyền quản lý vẫn trên toàn công ty.
5. Nếu cần dự phòng nội bộ, cấu hình CRM_PLANNING_TAX_PCT từ 0 đến 100 trên Vercel rồi deploy lại. Không đặt thì dự phòng và sau dự phòng để trống. Không mặc định thuế suất.

## Đối chiếu trước khi dùng
- Báo cáo mới là ước tính quản trị theo giá trị chốt và chi phí phát sinh. Lãi kỳ bằng biến động lãi dự án sau hoa hồng dự kiến trừ chi vận hành, thưởng và phụ cấp kỳ lương. Không ghi hoa hồng hai lần. Không tự xác định ngày ghi nhận doanh thu kế toán hay chi phí được trừ.
- VAT đầu ra nhập phần thuế trên hóa đơn ngoài giá chốt. Chỉ nhập VAT đầu vào khi đã được duyệt. Không nhập lại VAT đã bao gồm trong giá chốt. VAT chênh lệch trong kỳ chưa gồm số chuyển kỳ. Dự án cũ vẫn dùng giá trước thuế, đối chiếu công nợ gồm VAT tại trang tài chính.
- Đầu kỳ lấy các phát sinh trước kỳ, cộng số dư gốc khai đúng ngày đầu theo dõi. Chỉ nhập số dư gốc một lần, không lặp lại hàng tháng. Nếu đã có lịch sử, chỉ bù phần thiếu. Quỹ là tổng toàn công ty, không tách tài khoản ngân hàng. Thu khác, chi khác, nộp thuế chỉ đổi tiền quỹ. Đảo phiếu đổi lại báo cáo ngày gốc.
- Ứng vật tư làm giảm tiền quỹ tại ngày ứng. Chi từ số đã ứng không trừ lần nữa. Chi hộ chỉ giảm quỹ khi hoàn trả. Sổ nhân viên cũ vẫn hiển thị chi hộ lũy kế, số còn hoàn tại tab Chi hộ của Tài chính. Khoản trả lương và ứng lương tính quỹ theo thời điểm ghi giao dịch tại Việt Nam. Ca làm đã tính chi phí dự án, không ghi thêm phiếu chi lương trùng.
- Phiếu ghi nguồn công ty được coi là đã trả đủ. Khoản thiếu nguồn chưa trừ tiền quỹ. Không tự suy ra thanh toán lịch sử. TNCN lấy từ kỳ lương đã nhập. Báo cáo không thay thế sổ kế toán pháp định.
- Mã chứng từ duy nhất theo loại, kể cả sau đảo. Dùng mã mới khi nhập lại. Chứng từ liên kết giữ phiếu gốc không bị xóa. Muốn chỉnh phiếu chi, đảo toàn bộ bút toán liên kết còn hiệu lực trước. Không có chức năng xóa lịch sử. Kiểm tra số dư và số chứng từ sau mỗi lần điều chỉnh.
- Trước khi dùng thật hãy thử ứng 5 triệu, mua 3,5 triệu từ ứng, trả lại 1,5 triệu. Kiểm tra quỹ giảm 3,5 triệu và dự án chỉ ghi chi phí một lần. Kiểm tra tổng doanh số, khoản thu và đối chiếu từng phiếu trước khi khóa lương.

## Khôi phục
Ưu tiên revert commit. Nếu đã cài Payroll trước Phase 5, chỉ chép 5 file trong Rollback/app/crm trừ attendance-desk.tsx, bỏ tai-chinh và assignments.ts mới. Nếu nền là Export thì khôi phục cả attendance-desk.tsx và bỏ cả luong. Giữ nguyên DB để bảo toàn lịch sử và các chốt kiểm soát. Mở khóa kỳ hoặc đảo chứng từ cần điều chỉnh trước khi gỡ UI. Không tự xóa bảng.
## Kiểm thử
Trong thư mục gói cài npm install @electric-sql/pglite rồi chạy node Tests/test.mjs và node Tests/finance.mjs trên DB trong bộ nhớ. Tests/verify.cjs chạy cạnh module đã biên dịch CommonJS trong app/crm của thư mục build tạm. Dữ liệu giả.
