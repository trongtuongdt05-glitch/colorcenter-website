import { cache } from "react";
import { currentCrmUser } from "../../lib/crm-auth";
import { groups } from "./menu";
export const viewer = cache(currentCrmUser);
export function groupsFor(u: NonNullable<Awaited<ReturnType<typeof viewer>>>) {
  const staff = u.role === "staff";
  return staff
    ? [
        [
          "CÁ NHÂN",
          "calendar",
          "search",
          "alerts",
          "tasks",
          "shift",
          "times",
          "pay",
        ],
      ]
    : groups
        .map(([title, ...tabs]) => [
          title,
          ...tabs.filter((t) =>
            t === "accounts"
              ? u.owner
              : t === "settle" || t === "edit" || t === "audit" || t === "team"
                ? u.role === "senior"
                : true,
          ),
        ])
        .filter((g) => g.length > 1);
}
