// Any part of the page can open a bike. The showroom registers itself here.
export const showroom = { open: null };
let run = null; export const onSlats = f => { run = f; };
export function openBike(id, finish) { const jump = () => showroom.open?.(id, { finish, instant: true }); run ? run(jump) : jump(); }
