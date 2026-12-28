# Color C Workspace • Phase 6
Gói tích hợp dành cho source (5) + Export 4B, Payroll 4B hoặc Phase 5. Chỉ chép Patch/app vào thư mục gốc dự án. Không chép SQL, Tests, Rollback vào app. Đọc PHASE5.md và LUONG.md để xem quy tắc nghiệp vụ. Dùng thứ tự SQL bên dưới thay cho hướng dẫn cũ.

## Cài đặt
Sao lưu dữ liệu, dùng bản sao Supabase và Vercel Preview riêng trước. Trong Supabase SQL Editor chạy từng tệp theo thứ tự. Dừng nếu có lỗi.
1. SQL/00-check.sql chỉ đọc. Nếu kết quả có Missing prerequisite, cần bổ sung đúng bảng/view của bản gốc trước.
2. SQL/phase6-shifts.sql. Nếu đã có crm_daily_shifts, script giữ view và trigger hiện hữu rồi kiểm tra cột, không ép thay công thức. Nếu thiếu, script tạo view, bổ sung giờ tan ca và tăng ca, thay trigger đồng bộ ca mặc định. Cần crm_attendance theo schema crm-operations.sql gốc. Không tự tính lại dữ liệu lịch sử hàng loạt. Khi thêm, sửa hoặc xóa ca, cơ chế mới tính lại những ca liên quan của cùng nhân viên và ngày, có thể làm đổi chi phí ngày đó. Ngày làm là ngày bắt đầu ca. Đủ 480 phút thường, phần vượt tính tăng ca. Khung tăng ca riêng tính tăng ca ngay. Kiểm tra chồng ca trên toàn khoảng từ vào ca đến hết tăng ca, gồm cả giờ nghỉ.
3. SQL/colorc-pay.sql kể cả khi đã cài bản 4B để có mã lỗi khóa kỳ mới. SQL/colorc-finance.sql nếu chưa cài Phase 5.
4. SQL/phase6-wallet.sql. Chặn thao tác dẫn tới số dư ứng âm, kể cả sửa hoặc xóa phiếu ứng. Ví âm từ trước phải được đối soát và bù đủ. Kiểm tra số dư tổng, không kiểm tra âm tại từng mốc lịch sử.
5. SQL/05-verify.sql chỉ đọc. Đối chiếu mọi dòng có số lượng khác 0. Xem thêm Quyết toán lương → Đối soát nhân công theo tháng. Không tự xóa ca, chỉnh phiếu sai hoặc mở khóa.
6. Deploy Patch/app. Kiểm tra ba vai trò, thử hai ca 5 giờ cùng ngày, một ca qua đêm, thanh toán hai đợt, thử khóa/mở và hoàn ứng. Kiểm tra Excel và số cuối kỳ trước khi triển khai chính thức.

## Lưu ý
Chốt lương trên ứng dụng kiểm tra ca và phiếu tự động trước khi gửi lệnh. Đây là hai bước, nên không thay đổi dữ liệu trong lúc đối soát. Chốt SQL vẫn kiểm tra số dư theo nhân viên. Chưa nhận diện dòng nhân công nhập thủ công trùng ca. Không dùng TNDN dự phòng để kê khai. Không có kết nối chuyển tiền hay xuất hóa đơn điện tử.
## Khôi phục
Ưu tiên revert commit cài đặt. Từ Phase 5 có thể chép Rollback-Phase5/app và bỏ riêng app/crm/luong/audit.ts. Từ Export hoặc Payroll đọc PHASE5.md và khôi phục thêm expense-sheet-actions.ts từ Rollback. Khôi phục code không gỡ trigger SQL. Giữ các chốt DB và lịch sử. Nếu cần hoàn tác schema, dùng bản sao trước cài đặt đã đối chiếu các giao dịch phát sinh, tránh ghi đè giao dịch mới.
## Kiểm thử
Tests/integration.mjs chạy từ gốc source đã ghép, sau khi chép sáu tệp SQL vào supabase và cài @electric-sql/pglite. Tests/audit-test.cjs chạy cùng vị trí với verify.cjs sau khi biên dịch cả luong/audit.ts. Các bài thử dùng dữ liệu giả.
