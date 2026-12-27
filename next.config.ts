import type { NextConfig } from "next";

const crmTabs = {
  "tong-quan": "overview", "du-an": "orders", "so-chi": "expenses",
  "khach-hang": "customers", "nhan-vien": "employees",
  "lich-thi-cong": "calendar", "cham-cong": "attendance",
  "kho": "materials", "tai-khoan": "accounts", "so-quy": "fund",
};

const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        ...Object.entries(crmTabs).map(([slug, tab]) => ({
          source: "/crm/" + slug,
          destination: "/crm?tab=" + tab,
        })),
        {
          source: "/crm/cham-cong/:day([0-9]{4}-[0-9]{2}-[0-9]{2})",
          destination: "/crm?tab=attendance&day=:day",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
