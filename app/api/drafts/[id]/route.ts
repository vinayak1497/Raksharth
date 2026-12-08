import { context } from "@/lib/server";
const escapeCal = (v: string) =>
  v
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
function calendarLine(s: string) {
  let line = "";
  const lines = [];
  for (const char of s) {
    if (Buffer.byteLength(line + char) > 74) {
      lines.push(line);
      line = " ";
    }
    line += char;
  }
  return [...lines, line].join("\r\n");
}
const stamp = (time: Date) =>
  time
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { w } = await context();
  const { id } = await params;
  const e = w.events.find((e) => e.id === id);
  if (!e) return new Response(null, { status: 404 });
  const o = w.opportunities.find((o) => o.id === e.opportunity);
  const title = o?.name || "Business follow-up";
  let body: string, ext: string, mime: string;
  if (
    e.kind === "followup" &&
    /^Meeting \d{2}:\d{2} IST$/.test(String(e.detail.mode))
  ) {
    const time = new Date(
      String(e.detail.date) +
        "T" +
        String(e.detail.mode).slice(8, 13) +
        ":00+05:30",
    );
    if (!Number.isFinite(time.valueOf()))
      return new Response("Invalid meeting time", { status: 400 });
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Raksharth//Owner meetings//EN",
      "BEGIN:VEVENT",
      "UID:" + id + "@raksharth.local",
      "DTSTAMP:" + stamp(new Date(e.created_at)),
      "DTSTART:" + stamp(time),
      "DTEND:" + stamp(new Date(+time + 1800000)),
      "SUMMARY:" + escapeCal(title),
      "DESCRIPTION:" + escapeCal(String(e.detail.text || "")),
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    body = lines.map(calendarLine).join("\r\n") + "\r\n";
    ext = "ics";
    mime = "text/calendar";
  } else if (e.kind === "proposal") {
    const bytes =
      Buffer.from(String(e.detail.text || ""))
        .toString("base64")
        .match(/.{1,76}/g) || [];
    body = [
      "X-Unsent: 1",
      "Subject: =?UTF-8?B?" + Buffer.from(title).toString("base64") + "?=",
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      ...bytes,
      "",
    ].join("\r\n");
    ext = "eml";
    mime = "message/rfc822";
  } else return new Response(null, { status: 404 });
  return new Response(body, {
    headers: {
      "content-type": mime,
      "cache-control": "private, no-store",
      "content-disposition":
        'attachment; filename="raksharth-draft.' + ext + '"',
      "x-content-type-options": "nosniff",
    },
  });
}
