import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Check, CheckCheck, Clock3, Download, Heart, MapPin, Pencil, Plus, RotateCcw, Search, ShieldCheck, Sparkles, Trash2, Users, UserRoundCheck, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { SelectField } from '@/components/lilagala/select-field';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { categories, statuses, createDemo, filterGuests, guestsCsv, metrics, readStore, STORAGE_KEY, type EventStore, type Guest, type GalaEvent, type Status } from '@/lib/events';
import celebration from '@/assets/celebracion-brindis.jpg';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'LilaGala · Gestión de eventos e invitados' },
    { name: 'description', content: 'Tus celebraciones, en armonía. Organiza eventos, invitados, confirmaciones y mesas en un solo lugar con LilaGala.' },
    { property: 'og:title', content: 'LilaGala · Gestión de eventos e invitados' },
    { property: 'og:description', content: 'Organiza tus celebraciones, invitados y confirmaciones con LilaGala.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Index,
});

const options = (values: readonly string[]) => values.map(value => ({ value, label: value }));
const emptyGuest: Guest = { id: '', name: '', contact: '', category: 'Familia', companions: 0, table: '', status: 'Pendiente' };
const emptyEvent: GalaEvent = { id: '', name: '', date: '', location: '', guests: [] };
const statusVariant = { Confirmado: 'confirmed', Pendiente: 'pending', Cancelado: 'canceled' } as const;
const pluralStatus: Record<Status, string> = { Confirmado: 'Confirmados', Pendiente: 'Pendientes', Cancelado: 'Cancelados' };

function Logo() {
  return <div className="logo"><svg className="logo-icon" viewBox="0 0 40 40" fill="none" aria-hidden="true"><defs><linearGradient id="logo-gradient" x1="0" y1="0" x2="40" y2="40"><stop className="logo-gradient-start" /><stop offset="1" className="logo-gradient-end" /></linearGradient></defs><rect width="40" height="40" rx="11" fill="url(#logo-gradient)" /><path className="logo-spark" d="M19 9l2.8 7.2L29 19l-7.2 2.8L19 29l-2.8-7.2L9 19l7.2-2.8L19 9zM30 6v7m-3.5-3.5h7M10 27v7m-3.5-3.5h7" strokeWidth="1.8" strokeLinejoin="round" /></svg>LilaGala</div>;
}
function formatDate(date: string) { return date ? new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00`)) : 'Fecha por definir'; }

function Index() {
  const [store, setStore] = useState<EventStore>(createDemo);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [view, setView] = useState<'guests' | 'events'>('guests');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('Todos');
  const [category, setCategory] = useState('Todas');
  const [page, setPage] = useState(1);
  const [guestDraft, setGuestDraft] = useState<Guest | null>(null);
  const [eventDraft, setEventDraft] = useState<GalaEvent | null>(null);
  const [confirmation, setConfirmation] = useState<{ type: 'guest' | 'reset'; id?: string; name?: string } | null>(null);
  useEffect(() => {
    try { setStore(readStore(localStorage.getItem(STORAGE_KEY))); } catch { setStorageError(true); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); setStorageError(false); } catch { setStorageError(true); }
  }, [store, ready]);
  const event = store.events.find(e => e.id === store.selectedId) ?? store.events[0];
  if (!event) return null;
  const counts = metrics(event.guests);
  const filtered = filterGuests(event.guests, search, status, category);
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 8, currentPage * 8);
  function selectEvent(id: string) { setStore(s => ({ ...s, selectedId: id })); setSearch(''); setCategory('Todas'); setStatus('Todos'); setPage(1); }
  function updateGuests(update: (guests: Guest[]) => Guest[]) {
    setStore(s => ({ ...s, events: s.events.map(e => e.id === event?.id ? { ...e, guests: update(e.guests) } : e) }));
  }
  function saveGuest(e: FormEvent) {
    e.preventDefault();
    if (!guestDraft || !guestDraft.name.trim()) return;
    const guest = { ...guestDraft, name: guestDraft.name.trim(), contact: guestDraft.contact.trim(), table: guestDraft.table.trim(), id: guestDraft.id || crypto.randomUUID() };
    updateGuests(gs => guestDraft.id ? gs.map(g => g.id === guest.id ? guest : g) : [...gs, guest]);
    toast.success(guestDraft.id ? 'Invitado actualizado' : 'Invitado agregado'); setGuestDraft(null);
  }
  function saveEvent(e: FormEvent) {
    e.preventDefault(); if (!eventDraft || !eventDraft.name.trim()) return;
    const saved = { ...eventDraft, name: eventDraft.name.trim(), id: eventDraft.id || crypto.randomUUID() };
    setStore(s => ({ selectedId: saved.id, events: eventDraft.id ? s.events.map(e => e.id === saved.id ? saved : e) : [...s.events, saved] }));
    setEventDraft(null); setView('guests'); setSearch(''); setStatus('Todos'); setCategory('Todas'); setPage(1); toast.success('Evento guardado');
  }
  function exportCsv() {
    if (!event) return;
    const blob = new Blob([guestsCsv(event.guests)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `LilaGala-${event.name.replace(/[^a-zA-ZáéíóúñÁÉÍÓÚÑ0-9]+/g, '-')}.csv`; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); toast.success('Lista de invitados exportada');
  }
  function confirmAction() {
    if (confirmation?.type === 'reset') { setStore(createDemo()); setPage(1); setSearch(''); setCategory('Todas'); setStatus('Todos'); toast.success('Datos de demostración restablecidos'); }
    else if (confirmation) { updateGuests(gs => gs.filter(g => g.id !== confirmation.id)); toast.success('Invitado eliminado'); }
    setConfirmation(null);
  }
  return <><Toaster position="bottom-right" /><header className="app-header"><div className="header-inner"><Logo /><SelectField className="event-select" label="Seleccionar evento" value={event.id} onChange={selectEvent} options={store.events.map(e => ({ value: e.id, label: e.name }))} /><nav className="header-nav" aria-label="Navegación principal"><Button variant={view === 'guests' ? 'tab' : 'ghost'} onClick={() => setView('guests')}>Invitados</Button><Button variant={view === 'events' ? 'tab' : 'ghost'} onClick={() => setView('events')}>Mis eventos</Button></nav><Button className="header-create" disabled={!ready} onClick={() => setEventDraft({ ...emptyEvent })}><Plus />Nuevo evento</Button></div></header>
    <main className="workspace">
      {view === 'guests' ? <>
        <section className="event-overview"><div><div className="eyebrow"><Sparkles size={14} />CADA DETALLE CUENTA</div><h1>{event.name}</h1><div className="event-meta"><span><CalendarDays size={15} />{formatDate(event.date)}</span><span><MapPin size={15} />{event.location || 'Lugar por definir'}</span><Button variant="ghost" size="icon" title="Editar evento" aria-label="Editar evento" onClick={() => setEventDraft({ ...event })}><Pencil size={14} /></Button></div></div><img className="event-photo" src={celebration} alt="Invitados brindando en una celebración" width={1280} height={1024} /></section>
        <section className="metrics-grid" aria-label="Resumen de invitados">{[
          { label: 'Total de invitados', value: counts.total, icon: Users, detail: `${counts.companions} acompañantes · ${counts.total + counts.companions} pases totales`, tone: '' },
          { label: 'Confirmados', value: counts.confirmed, icon: UserRoundCheck, detail: `${counts.total ? Math.round(counts.confirmed / counts.total * 100) : 0}% de tus invitados`, tone: 'metric-success' },
          { label: 'Pendientes', value: counts.pending, icon: Clock3, detail: 'Por confirmar su asistencia', tone: 'metric-warning' },
          { label: 'Cancelados', value: counts.canceled, icon: X, detail: 'No podrán acompañarte', tone: 'metric-danger' },
        ].map(m => <article className={`metric ${m.tone}`} key={m.label}><div className="metric-top"><span className="metric-label">{m.label}</span><span className="metric-icon"><m.icon size={18} /></span></div><div className="metric-number">{m.value}</div><p className="metric-detail">{m.detail}</p></article>)}</section>
        <section className="guest-section"><div className="section-heading"><div><h2>Tu lista de invitados</h2><p>Las personas que harán este día especial.</p></div><div className="section-actions"><Button variant="outline" onClick={exportCsv}><Download />Exportar CSV</Button><Button disabled={!ready} onClick={() => setGuestDraft({ ...emptyGuest })}><Plus />Agregar invitado</Button></div></div>
          <div className="filters"><div className="search-input"><Search /><Input aria-label="Buscar por nombre o mesa" placeholder="Buscar por nombre o mesa..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></div><div className="status-tabs" role="group" aria-label="Filtrar por estado">{['Todos', ...statuses].map(s => <Button key={s} variant={status === s ? 'tab' : 'ghost'} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }}>{s === 'Todos' ? 'Todos' : pluralStatus[s as Status]} <span className="text-muted-foreground">{s === 'Todos' ? counts.total : event.guests.filter(g => g.status === s).length}</span></Button>)}</div><SelectField className="category-filter" label="Filtrar por categoría" value={category} onChange={v => { setCategory(v); setPage(1); }} options={[{ value: 'Todas', label: 'Todas las categorías' }, ...options(categories)]} /></div>
          <div className="table-frame"><div className="table-scroll"><table className="guest-table"><thead><tr><th>INVITADO</th><th>CATEGORÍA</th><th>ACOMPAÑANTES</th><th>MESA</th><th>ESTADO</th><th>ACCIONES</th></tr></thead><tbody>{visible.map(g => <tr key={g.id}><td><div className="guest-person"><span className="avatar">{g.name.split(' ').slice(0, 2).map(p => p[0]).join('')}</span><div><div className="guest-name">{g.name}</div><div className="guest-contact">{g.contact || 'Sin contacto'}</div></div></div></td><td><span className={`category-chip category-${g.category}`}>{g.category === 'VIP' && <Sparkles size={10} className="mr-1" />}{g.category}</span></td><td><span className="inline-flex items-center gap-2"><Users size={14} className="text-muted-foreground" />{g.companions}</span></td><td>{g.table ? `Mesa ${g.table}` : 'Sin asignar'}</td><td><Button className="status-chip" variant={statusVariant[g.status]} title="Cambiar estado" aria-label={`Cambiar estado de ${g.name}: ${g.status}`} onClick={() => { const next = statuses[(statuses.indexOf(g.status) + 1) % statuses.length] ?? 'Pendiente'; updateGuests(gs => gs.map(item => item.id === g.id ? { ...item, status: next } : item)); }} >{g.status}</Button></td><td><div className="row-actions"><Button variant="ghost" size="icon" title="Editar invitado" aria-label={`Editar ${g.name}`} onClick={() => setGuestDraft({ ...g })}><Pencil className="text-muted-foreground" /></Button><Button variant="ghost" size="icon" title="Eliminar invitado" aria-label={`Eliminar ${g.name}`} onClick={() => setConfirmation({ type: 'guest', id: g.id, name: g.name })}><Trash2 className="text-muted-foreground" /></Button></div></td></tr>)}</tbody></table></div>{!filtered.length && <div className="empty-state"><Users size={30} /><p>{event.guests.length ? 'No encontramos invitados con estos filtros.' : 'Tu próxima celebración comienza con el primer invitado.'}</p><Button variant="link" onClick={() => { if (event.guests.length) { setSearch(''); setCategory('Todas'); setStatus('Todos'); } else setGuestDraft({ ...emptyGuest }); }}>{event.guests.length ? 'Limpiar filtros' : 'Agregar invitado'}</Button></div>}<div className="table-footer"><span>{filtered.length ? `Mostrando ${(currentPage - 1) * 8 + 1}–${Math.min(currentPage * 8, filtered.length)} de ${filtered.length} invitados` : '0 invitados'}</span><div className="flex items-center gap-2"><Button variant="ghost" size="icon" aria-label="Página anterior" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button><span>{currentPage} / {pages}</span><Button variant="ghost" size="icon" aria-label="Página siguiente" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></div></div></div>
        </section>
      </> : <section><div className="section-heading mt-6"><div><div className="eyebrow"><Heart size={14} />MOMENTOS PARA CELEBRAR</div><h1 className="text-3xl font-semibold mt-3">Mis eventos</h1></div></div><div className="event-tile-grid">{store.events.map(e => <article className="event-tile" key={e.id}><CalendarDays className="text-primary" size={28} /><h2>{e.name}</h2><p>{formatDate(e.date)}</p><p>{e.location || 'Lugar por definir'}</p><p>{e.guests.length} invitados · {metrics(e.guests).confirmed} confirmados</p><div className="event-tile-actions"><Button onClick={() => { selectEvent(e.id); setView('guests'); }}>Ver invitados</Button><Button variant="outline" size="icon" aria-label={`Editar evento ${e.name}`} onClick={() => setEventDraft({ ...e })}><Pencil /></Button></div></article>)}</div></section>}
      <footer className="app-footer"><span className="saved-label"><ShieldCheck size={14} className={storageError ? 'text-destructive' : 'text-success'} />{storageError ? 'No se pudo guardar. Revisa el espacio del navegador.' : ready ? 'Cambios guardados en este navegador' : 'Cargando tus eventos…'}</span><Button variant="ghost" size="sm" onClick={() => setConfirmation({ type: 'reset' })}><RotateCcw size={13} />Restablecer demostración</Button></footer>
    </main>
    <Dialog open={guestDraft !== null} onOpenChange={open => { if (!open) setGuestDraft(null); }}><DialogContent className="gala-dialog"><DialogHeader><div className="eyebrow mb-2"><Users size={16} />LISTA DE INVITADOS</div><DialogTitle>{guestDraft?.id ? 'Editar invitado' : 'Agregar invitado'}</DialogTitle><DialogDescription>{event.name}</DialogDescription></DialogHeader>{guestDraft && <form onSubmit={saveGuest}><div className="form-grid"><label className="form-field full">Nombre completo<Input autoFocus required maxLength={120} value={guestDraft.name} onChange={e => setGuestDraft({ ...guestDraft, name: e.target.value })} placeholder="Nombre y apellidos" /></label><label className="form-field full">Correo o teléfono<Input maxLength={150} value={guestDraft.contact} onChange={e => setGuestDraft({ ...guestDraft, contact: e.target.value })} placeholder="correo@ejemplo.com o teléfono" /></label><div className="form-field">Categoría / grupo<SelectField label="Categoría del invitado" value={guestDraft.category} onChange={v => { const c = categories.find(c => c === v); if (c) setGuestDraft({ ...guestDraft, category: c }); }} options={options(categories)} /></div><label className="form-field">Acompañantes<Input type="number" min={0} step={1} required value={guestDraft.companions} onChange={e => setGuestDraft({ ...guestDraft, companions: Math.max(0, Number(e.target.value)) })} /></label><label className="form-field">Mesa asignada<Input maxLength={40} value={guestDraft.table} onChange={e => setGuestDraft({ ...guestDraft, table: e.target.value })} placeholder="Ej. 1 o Principal" /></label><div className="form-field">Estado de confirmación<SelectField label="Estado de confirmación" value={guestDraft.status} onChange={v => { const s = statuses.find(s => s === v); if (s) setGuestDraft({ ...guestDraft, status: s }); }} options={options(statuses)} /></div><p className="text-xs text-muted-foreground col-span-2">{guestDraft.companions + 1} {guestDraft.companions + 1 === 1 ? 'pase asignado' : 'pases asignados'} en total</p></div><DialogFooter className="mt-4 gap-2"><Button type="button" variant="outline" onClick={() => setGuestDraft(null)}>Cancelar</Button><Button type="submit"><Check />Guardar invitado</Button></DialogFooter></form>}</DialogContent></Dialog>
    <Dialog open={eventDraft !== null} onOpenChange={open => { if (!open) setEventDraft(null); }}><DialogContent className="gala-dialog"><DialogHeader><div className="eyebrow mb-2"><Sparkles size={16} />UNA NUEVA CELEBRACIÓN</div><DialogTitle>{eventDraft?.id ? 'Editar evento' : 'Crear evento'}</DialogTitle><DialogDescription>Los detalles de tu próximo gran momento.</DialogDescription></DialogHeader>{eventDraft && <form onSubmit={saveEvent}><div className="form-grid"><label className="form-field full">Nombre del evento<Input required maxLength={100} value={eventDraft.name} onChange={e => setEventDraft({ ...eventDraft, name: e.target.value })} placeholder="Ej. Boda Sofía & Mateo" /></label><label className="form-field full">Fecha del evento<Input type="date" value={eventDraft.date} onChange={e => setEventDraft({ ...eventDraft, date: e.target.value })} /></label><label className="form-field full">Lugar<Input maxLength={150} value={eventDraft.location} onChange={e => setEventDraft({ ...eventDraft, location: e.target.value })} placeholder="Nombre del salón o jardín" /></label></div><DialogFooter className="mt-4 gap-2"><Button type="button" variant="outline" onClick={() => setEventDraft(null)}>Cancelar</Button><Button type="submit"><CheckCheck />Guardar evento</Button></DialogFooter></form>}</DialogContent></Dialog>
    <Dialog open={confirmation !== null} onOpenChange={open => { if (!open) setConfirmation(null); }}><DialogContent className="gala-dialog"><DialogHeader><DialogTitle>{confirmation?.type === 'reset' ? '¿Restablecer la demostración?' : '¿Eliminar invitado?'}</DialogTitle><DialogDescription>{confirmation?.type === 'reset' ? 'Se eliminarán todos tus eventos y cambios guardados, y se recuperarán los tres eventos de ejemplo. Esta acción no se puede deshacer.' : `Se eliminará a ${confirmation?.name ?? ''} de la lista de invitados. Esta acción no se puede deshacer.`}</DialogDescription></DialogHeader><DialogFooter className="gap-2"><Button variant="outline" onClick={() => setConfirmation(null)}>Cancelar</Button><Button variant="destructive" onClick={confirmAction}><Trash2 />{confirmation?.type === 'reset' ? 'Restablecer datos' : 'Eliminar invitado'}</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
