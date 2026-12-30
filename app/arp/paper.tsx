"use client";
export function Print() {
  return <button onClick={() => window.print()}>In / Lưu PDF</button>;
}
export function Export({
  rows,
  filename = "ColorC-Ho-so.csv",
}: {
  filename?: string;
  rows: (string | number)[][];
}) {
  function download() {
    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            let s = String(value);
            if (typeof value === "string" && /^\s*[=+@-]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return (
    <div className="export8">
      <button
        onClick={async () => {
          const { book } = await import("./excel");
          await book(rows, filename);
        }}
      >
        Xuất Excel
      </button>
      <button onClick={download}>Xuất CSV</button>
    </div>
  );
}
