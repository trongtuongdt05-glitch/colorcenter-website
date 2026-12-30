import JSZip from "jszip";
function col(n: number): string {
  return n >= 26
    ? col(Math.floor(n / 26) - 1) + String.fromCharCode(65 + (n % 26))
    : String.fromCharCode(65 + n);
}
const escape = (v: string) =>
  v
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export async function book(rows: (string | number)[][], filename: string) {
  const z = new JSZip(),
    ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const title = filename.replace(/\.csv$/i, "").replaceAll("-", " ");
  const xml = (path: string, body: string) =>
    z.file(
      path,
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + body,
    );
  xml(
    "[Content_Types].xml",
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      ["workbook", "styles", "worksheets/sheet1"]
        .map(
          (s, i) =>
            '<Override PartName="/xl/' +
            s +
            '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.' +
            ["sheet.main", "styles", "worksheet"][i] +
            '+xml"/>',
        )
        .join("") +
      "</Types>",
  );
  const links = (list: string[][]) =>
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    list
      .map(
        ([k, t], i) =>
          '<Relationship Id="rId' +
          (i + 1) +
          '" Type="' +
          rel +
          "/" +
          k +
          '" Target="' +
          t +
          '"/>',
      )
      .join("") +
    "</Relationships>";
  xml("_rels/.rels", links([["officeDocument", "xl/workbook.xml"]]));
  xml(
    "xl/_rels/workbook.xml.rels",
    links([
      ["worksheet", "worksheets/sheet1.xml"],
      ["styles", "styles.xml"],
    ]),
  );
  xml(
    "xl/workbook.xml",
    '<workbook xmlns="' +
      ns +
      '" xmlns:r="' +
      rel +
      '"><sheets><sheet name="Color C" sheetId="1" r:id="rId1"/></sheets></workbook>',
  );
  xml(
    "xl/styles.xml",
    '<styleSheet xmlns="' +
      ns +
      '"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.###"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/></font><font><b/><sz val="15"/><color rgb="FFFFFFFF"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF163654"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC6500C"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">' +
      [
        [0, 0, 0],
        [1, 2, 0],
        [2, 3, 0],
        [0, 0, 3],
        [0, 0, 164],
      ]
        .map(
          ([f, c, n]) =>
            '<xf fontId="' +
            f +
            '" fillId="' +
            c +
            '" numFmtId="' +
            n +
            '" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1"><alignment vertical="center"/></xf>',
        )
        .join("") +
      '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  );
  const last = col(rows[0].length - 1);
  const widths = rows[0].map((_, i) =>
    Math.min(
      52,
      rows.reduce(
        (a, r) => Math.max(a, String(r[i] ?? "").length + 5),
        i ? 12 : 23,
      ),
    ),
  );
  const data = [["COLOR C    /    " + title], ...rows]
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '" ht="' +
        (i ? 23 : 32) +
        '" customHeight="1">' +
        row
          .map((v, j) => {
            const addr = col(j) + (i + 1);
            return typeof v === "number" && Number.isFinite(v)
              ? '<c r="' +
                  addr +
                  '" s="' +
                  (Number.isInteger(v) ? 3 : 4) +
                  '"><v>' +
                  v +
                  "</v></c>"
              : '<c r="' +
                  addr +
                  '" s="' +
                  (i === 0 ? 2 : i === 1 ? 1 : 0) +
                  '" t="inlineStr"><is><t>' +
                  escape(String(v ?? "")) +
                  "</t></is></c>";
          })
          .join("") +
        "</row>",
    )
    .join("");
  xml(
    "xl/worksheets/sheet1.xml",
    '<worksheet xmlns="' +
      ns +
      '"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="2" topLeftCell="B3" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>' +
      widths
        .map(
          (w, i) =>
            '<col min="' +
            (i + 1) +
            '" max="' +
            (i + 1) +
            '" width="' +
            w +
            '" customWidth="1"/>',
        )
        .join("") +
      "</cols><sheetData>" +
      data +
      '</sheetData><autoFilter ref="A2:' +
      last +
      (rows.length + 1) +
      '"/><mergeCells count="1"><mergeCell ref="A1:' +
      last +
      '1"/></mergeCells></worksheet>',
  );
  const url = URL.createObjectURL(
    await z.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/\.csv$/i, ".xlsx");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
