Phase 3B.2 — Kiểm soát hoàn ứng
Ghi đè 3 file app/crm sau Phase 3B.1. Không cần SQL mới nếu view crm_employee_wallet_balances hiện có hoạt động.
Kiểm thử thủ công: ứng 5 triệu, chi 3.5 triệu, hoàn 1.6 triệu phải bị từ chối; hoàn 1.5 triệu phải thành công; nhân viên không có quyền ghi hoàn ứng.
Giới hạn: kiểm tra số dư trước khi ghi chưa atomic, không đảm bảo khi nhiều quản lý hoàn ứng đồng thời. Chưa có nghiệp vụ thanh toán chi hộ. Chưa build production hoặc kiểm thử Supabase. Kiểm tra trên preview trước khi deploy.
