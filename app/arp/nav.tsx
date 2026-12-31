"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Brand, Icon } from "./ui";
import { Smart } from "./smart";
import { pathFor, clean } from "./routes";
import { labels } from "./menu";
export function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
}
export function Menu({
  groups,
  mobile = false,
}: {
  groups: string[][];
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const filtered = groups
    .map(([name, ...tabs]) => [
      name,
      ...tabs.filter((t) => fold(labels[t]).includes(fold(q.trim()))),
    ])
    .filter((g) => g.length > 1);
  useEffect(() => {
    if (mobile) return;
    function key(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        input.current?.offsetWidth
      ) {
        e.preventDefault();
        input.current.focus();
        input.current.select();
      }
    }
    function submit(e: SubmitEvent) {
      const f = e.target;
      if (
        e.defaultPrevented ||
        !(f instanceof HTMLFormElement) ||
        f.method !== "get" ||
        f.hasAttribute("action") ||
        f.target ||
        !f.closest(".arp")
      )
        return;
      const data = new FormData(f),
        t = data.get("tab");
      if (typeof t !== "string") return;
      const params = new URLSearchParams({ tab: t });
      data.forEach((v, k) => {
        if (k !== "tab" && typeof v === "string" && v) params.append(k, v);
      });
      e.preventDefault();
      router.push(clean("?" + params));
    }
    document.addEventListener("keydown", key);
    document.addEventListener("submit", submit);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("submit", submit);
    };
  }, [mobile, router]);
  useEffect(() => {
    setQ("");
  }, [pathname]);
  return (
    <nav className="menu4">
      <Brand />
      <input
        ref={input}
        className="jump9"
        type="search"
        placeholder={mobile ? "Tìm mục…" : "Tìm mục · Ctrl K"}
        aria-label="Tìm mục"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setQ("");
          if (e.key === "Enter" && filtered.length) {
            e.preventDefault();
            input.current?.closest("dialog")?.close();
            router.push(pathFor(filtered[0][1]));
            setQ("");
          }
        }}
      />
      {!filtered.length && <p>Không tìm thấy mục</p>}
      {filtered.map(([title, ...tabs]) => (
        <div key={title}>
          <small>{title}</small>
          {tabs.map((t) => (
            <Smart
              key={t}
              href={pathFor(t)}
              className={pathFor(t) === pathname ? "on" : ""}
              onClick={(e) => {
                e.currentTarget.closest("dialog")?.close();
                setQ("");
              }}
            >
              <Icon name={t} />
              {labels[t]}
            </Smart>
          ))}
        </div>
      ))}
    </nav>
  );
}
export function Canonical({ tab }: { tab: string }) {
  useEffect(() => {
    if (tab !== "calendar" && new URLSearchParams(location.search).has("tab")) {
      const u = new URL(location.href);
      u.searchParams.delete("tab");
      history.replaceState(null, "", pathFor(tab) + u.search + u.hash);
    }
  }, [tab]);
  return null;
}
