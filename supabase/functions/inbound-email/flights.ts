// Turns what Claude read in a forwarded ticket email into checked rows. The email is untrusted:
// nothing here is stored unless it has exactly the expected shape.
export type Flight = {
  flight_number: string; from_iata: string; to_iata: string; dest_iso2: string;
  departs_at: string; arrives_at: string; departs_on: string; is_return: boolean;
};

const text = (description: string) => ({ type: 'string', description });

export const FLIGHT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['flights'],
  properties: {
    flights: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['flight_number', 'from_iata', 'to_iata', 'to_country_iso2', 'departs_local', 'departs_timezone', 'arrives_local', 'arrives_timezone', 'is_return'],
        properties: {
          flight_number: text('Airline code and number, such as J2 8'),
          from_iata: text('Departure airport, three letters'),
          to_iata: text('Arrival airport, three letters'),
          to_country_iso2: text('ISO 3166-1 alpha-2 country of the arrival airport'),
          departs_local: text('YYYY-MM-DDTHH:MM, local time at the departure airport'),
          departs_timezone: text('IANA time zone of the departure airport'),
          arrives_local: text('YYYY-MM-DDTHH:MM, local time at the arrival airport'),
          arrives_timezone: text('IANA time zone of the arrival airport'),
          is_return: { type: 'boolean', description: 'True for flights on the way home' },
        },
      },
    },
  },
};

const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Minutes the zone is ahead of UTC at that moment. */
function offsetMinutes(zone: string, at: number): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(at).map((p) => [p.type, p.value]));
  const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return Math.round((shown - Math.floor(at / 60_000) * 60_000) / 60_000);
}

/** The moment a wall-clock time happens in a zone, or null if either is not valid. */
export function toInstant(local: string, zone: string): Date | null {
  if (!LOCAL.test(local)) return null;
  const asUtc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(asUtc) || new Date(asUtc).toISOString().slice(0, 16) !== local) return null; // 31 February
  try {
    const guess = asUtc - offsetMinutes(zone, asUtc) * 60_000;
    return new Date(asUtc - offsetMinutes(zone, guess) * 60_000); // again: the clocks may change in between
  } catch {
    return null; // unknown zone
  }
}

const DAY = 86_400_000;

/** Valid future flights, earliest first. */
export function checkFlights(answer: unknown, now = Date.now()): Flight[] {
  const list = (answer as { flights?: unknown } | null)?.flights;
  if (!Array.isArray(list)) return [];
  const out = new Map<string, Flight>(); // one row per flight and day, also when the email repeats it
  for (const raw of list.slice(0, 12)) {
    const f = raw as Record<string, unknown> | null;
    const str = (k: string) => { const v = f?.[k]; return typeof v === 'string' ? v.trim() : ''; };
    const number = str('flight_number').replace(/\s+/g, '').toUpperCase();
    const from = str('from_iata').toUpperCase();
    const to = str('to_iata').toUpperCase();
    const country = str('to_country_iso2').toUpperCase();
    const departs = toInstant(str('departs_local'), str('departs_timezone'));
    const arrives = toInstant(str('arrives_local'), str('arrives_timezone'));
    if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(number) || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || from === to || !/^[A-Z]{2}$/.test(country)) continue;
    if (!departs || !arrives) continue;
    const length = arrives.getTime() - departs.getTime();
    if (length <= 0 || length > DAY) continue;
    if (departs.getTime() < now - DAY || departs.getTime() > now + 400 * DAY) continue;
    const departs_on = str('departs_local').slice(0, 10);
    out.set(`${number}:${departs_on}`, {
      flight_number: number, from_iata: from, to_iata: to, dest_iso2: country,
      departs_at: departs.toISOString(), arrives_at: arrives.toISOString(), departs_on, is_return: f?.is_return === true,
    });
  }
  return [...out.values()].sort((a, b) => a.departs_at.localeCompare(b.departs_at));
}

const plusDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The trip the flights describe. With connections, the trip goes where the last outbound flight lands. */
export function tripFrom(flights: Flight[]): { dest_iso2: string; trip_start: string; trip_end: string; arrival: Flight } | null {
  const outbound = flights.filter((f) => !f.is_return);
  if (!outbound.length) return null;
  const arrival = outbound[outbound.length - 1];
  const back = flights.find((f) => f.is_return && f.departs_at > arrival.arrives_at);
  const trip_start = outbound[0].departs_on;
  const trip_end = back && back.departs_on >= trip_start ? back.departs_on : plusDays(trip_start, 7);
  return { dest_iso2: arrival.dest_iso2, trip_start, trip_end, arrival };
}

const decode = (s: string) => s
  .replace(/&nbsp;/gi, ' ').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/g, "'").replace(/&amp;/gi, '&');

/** Recipient token and readable text from a webhook: our own {to, subject, text, html} or Postmark's fields. */
export function readEmail(body: unknown): { token: string; text: string } | null {
  const b = body as Record<string, unknown> | null;
  const field = (...names: string[]) => names.map((n) => b?.[n]).find((v): v is string => typeof v === 'string' && v.length > 0) ?? '';
  const token = /([0-9a-f]{32})@/i.exec(field('to', 'OriginalRecipient', 'To'))?.[1]?.toLowerCase();
  if (!token) return null;
  const html = field('html', 'HtmlBody');
  const plain = field('text', 'TextBody')
    || decode(html.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ');
  const full = `${field('subject', 'Subject')}\n\n${plain}`.trim().slice(0, 40_000);
  return full ? { token, text: full } : null;
}

/** Whether the mail provider should send the email again. Not when the same email would fail the same way:
 * Claude's answer was not JSON, or Claude refused the request itself (400, 413, 422). Database, network,
 * rate-limit, server and key errors are worth retrying: a retry can work once they are fixed. */
export function worthRetrying(err: unknown): boolean {
  if (err instanceof SyntaxError) return false;
  const status = (err as { status?: unknown } | null)?.status;
  return status !== 400 && status !== 413 && status !== 422;
}
