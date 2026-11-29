// Sites that sell or compare plane tickets. Each link opens the search for the chosen route and dates.
export type TicketSearch = { from: string; to: string; dates: { start: string; end: string } | null };

const compact = (iso: string) => iso.slice(2).split('-').join(''); // 2026-12-14 → 261214
const dayMonth = (iso: string) => iso.slice(8) + iso.slice(5, 7); // 2026-12-14 → 1412

const google = ({ from, to, dates }: TicketSearch) => {
  const when = dates ? ` on ${dates.start} through ${dates.end}` : '';
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${from} to ${to}${when}`)}`;
};

const skyscanner = ({ from, to, dates }: TicketSearch) => {
  const when = dates ? `${compact(dates.start)}/${compact(dates.end)}/` : '';
  return `https://www.skyscanner.net/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${when}`;
};

// The sites below can only search with dates; without them their flights page opens.
const aviasales = ({ from, to, dates }: TicketSearch) =>
  dates ? `https://www.aviasales.com/search/${from}${dayMonth(dates.start)}${to}${dayMonth(dates.end)}1` : 'https://www.aviasales.com/';

const kayak = ({ from, to, dates }: TicketSearch) =>
  dates ? `https://www.kayak.com/flights/${from}-${to}/${dates.start}/${dates.end}` : 'https://www.kayak.com/flights';

export const ticketSites: { name: string; url: (search: TicketSearch) => string }[] = [
  { name: 'Google Flights', url: google },
  { name: 'Skyscanner', url: skyscanner },
  { name: 'Aviasales', url: aviasales },
  { name: 'Kayak', url: kayak },
];
