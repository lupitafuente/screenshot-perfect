export const STORAGE_KEY = 'lilagala.events.v1';
export const statuses = ['Confirmado', 'Pendiente', 'Cancelado'] as const;
export const categories = ['Familia', 'Amigos', 'Trabajo', 'VIP'] as const;
export type Status = typeof statuses[number];
export type Category = typeof categories[number];
export type Guest = { id: string; name: string; contact: string; category: Category; companions: number; table: string; status: Status };
export type GalaEvent = { id: string; name: string; date: string; location: string; guests: Guest[] };
export type EventStore = { events: GalaEvent[]; selectedId: string };

export function createDemo(): EventStore {
  const people: [string, string, Category, number, string, Status][] = [
    ['María García López', 'maria.garcia@email.com', 'Familia', 2, '1', 'Confirmado'],
    ['Carlos Hernández', 'carlos.h@email.com', 'Amigos', 1, '3', 'Confirmado'],
    ['Ana Martínez Ruiz', 'ana.martinez@email.com', 'Familia', 3, '1', 'Pendiente'],
    ['Diego Rodríguez', '55 1234 5678', 'Trabajo', 1, '5', 'Confirmado'],
    ['Valentina Torres', 'valentina.t@email.com', 'VIP', 2, '2', 'Pendiente'],
    ['Javier Sánchez', 'javier.s@email.com', 'Amigos', 0, '3', 'Cancelado'],
    ['Lucía Fernández', 'lucia.f@email.com', 'Familia', 2, '4', 'Confirmado'],
    ['Andrés Ramírez', '55 9876 5432', 'Trabajo', 1, '5', 'Pendiente'],
    ['Isabella Mendoza', 'isabella.m@email.com', 'VIP', 1, '2', 'Confirmado'],
    ['Gabriel Moreno', 'gabriel.m@email.com', 'Amigos', 2, '6', 'Confirmado'],
    ['Camila Flores', 'camila.f@email.com', 'Familia', 1, '4', 'Pendiente'],
    ['Santiago Pérez', 'santiago.p@email.com', 'Amigos', 0, '6', 'Cancelado'],
  ];
  const names = ['Boda Sofía & Mateo', 'XV Años Valeria', 'Gala Anual 2026'];
  return { selectedId: 'event-1', events: names.map((name, i) => ({ id: `event-${i + 1}`, name, date: ['2026-12-19', '2026-12-12', '2026-12-28'][i] ?? '', location: ['Jardín Las Bugambilias', 'Salón Magnolia', 'Hotel Bellavista'][i] ?? '', guests: people.slice(0, i === 0 ? 12 : 5).map(([name, contact, category, companions, table, status], j) => ({ id: `guest-${i}-${j}`, name, contact, category, companions, table, status })) })) };
}
export function metrics(guests: Guest[]) {
  return { total: guests.length, confirmed: guests.filter(g => g.status === 'Confirmado').length, pending: guests.filter(g => g.status === 'Pendiente').length, canceled: guests.filter(g => g.status === 'Cancelado').length, companions: guests.reduce((n, g) => n + g.companions, 0) };
}
export function filterGuests(guests: Guest[], search: string, status: string, category: string) {
  const query = search.trim().toLocaleLowerCase('es');
  return guests.filter(g => (!query || g.name.toLocaleLowerCase('es').includes(query) || `mesa ${g.table}`.toLocaleLowerCase('es').includes(query)) && (status === 'Todos' || g.status === status) && (category === 'Todas' || g.category === category));
}
export function guestsCsv(guests: Guest[]) {
  const cell = (v: string | number) => `"${String(v).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
  return '\uFEFF' + [['Nombre', 'Contacto', 'Categoría', 'Acompañantes', 'Pases totales', 'Mesa', 'Estado'], ...guests.map(g => [g.name, g.contact, g.category, g.companions, g.companions + 1, g.table, g.status])].map(row => row.map(cell).join(',')).join('\r\n');
}
export function readStore(raw: string | null): EventStore {
  if (!raw) return createDemo();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || !('events' in parsed) || !Array.isArray(parsed.events) || !('selectedId' in parsed) || typeof parsed.selectedId !== 'string') return createDemo();
    const valid = parsed.events.every((e: unknown) => typeof e === 'object' && e !== null && 'id' in e && typeof e.id === 'string' && 'name' in e && typeof e.name === 'string' && 'date' in e && typeof e.date === 'string' && 'location' in e && typeof e.location === 'string' && 'guests' in e && Array.isArray(e.guests) && e.guests.every((g: unknown) => typeof g === 'object' && g !== null && 'id' in g && typeof g.id === 'string' && 'name' in g && typeof g.name === 'string' && 'contact' in g && typeof g.contact === 'string' && 'table' in g && typeof g.table === 'string' && 'category' in g && categories.some(c => c === g.category) && 'status' in g && statuses.some(s => s === g.status) && 'companions' in g && typeof g.companions === 'number' && Number.isInteger(g.companions) && g.companions >= 0));
    return valid && parsed.events.length ? parsed as EventStore : createDemo();
  } catch { return createDemo(); }
}