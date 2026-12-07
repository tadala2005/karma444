// Quoted cells and formula-injection protection for spreadsheet imports.
export function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? "" : String(value);
  if (typeof value === "string" && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
export function csvRows(rows: (string | number | null | undefined)[][]): string {
  return rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
