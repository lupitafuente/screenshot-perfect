import { describe, expect, it } from 'vitest';
import { createDemo, filterGuests, guestsCsv, metrics, readStore } from './events';
describe('Gestión local de eventos', () => {
  it('precarga tres eventos al abrir por primera vez', () => { expect(readStore(null).events.map(e => e.name)).toEqual(['Boda Sofía & Mateo', 'XV Años Valeria', 'Gala Anual 2026']); });
  it('cuenta invitados por estado y acompañantes', () => {
    const guests = createDemo().events[0]?.guests ?? [];
    expect(metrics(guests)).toEqual({ total: 12, confirmed: 6, pending: 4, canceled: 2, companions: 16 });
    expect(metrics(guests.slice(1)).total).toBe(11);
  });
  it('combina nombre o mesa con estado y categoría', () => {
    const guests = createDemo().events[0]?.guests ?? [];
    expect(filterGuests(guests, 'mesa 1', 'Pendiente', 'Familia').map(g => g.name)).toEqual(['Ana Martínez Ruiz']);
    expect(filterGuests(guests, 'Carlos', 'Confirmado', 'Amigos')).toHaveLength(1);
  });
  it('conserva datos guardados sin reponer demostraciones', () => { const store = createDemo(); const first = store.events[0]; if (!first) throw Error('Missing demo'); first.guests = []; expect(readStore(JSON.stringify(store)).events[0]?.guests).toEqual([]); });
  it('exporta los invitados con pases y estado a CSV', () => { expect(guestsCsv(createDemo().events[0]?.guests.slice(0, 1) ?? [])).toContain('"María García López","maria.garcia@email.com","Familia","2","3","1","Confirmado"'); });
});