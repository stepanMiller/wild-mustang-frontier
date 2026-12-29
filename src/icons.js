const shapes={
 brand:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M7 28c3-2 3.6-4.4 3.7-7.8-2.3 2.9-4.9 3.5-7.8 3.4 3-1.1 5.2-3.3 6-5.9-2.2 1.4-4.1 1.3-6.2.8 3.4-.8 5.3-2.1 7.1-4.9-1.7.7-4.1.9-6 .3 3.6-.6 4.6-2.7 6.7-4.6 2.7-2.4 5.3-2.8 7.6-2.5l2-4.8 1.5 4.3 3.2-2.8-1.1 5c.9 1.3 1.3 2.1 1.6 3.7l4.6 5.9c.7 1.1-.7 4-2 4.1l-1.6-.3-1-1.4-4.4-.8-2.7-2.2c.4 3 1.2 6.4 4.1 9.2-3.7.9-7.2 2-9.9 3.9l1.5-5.1L7 28zm14-15.6c.4 1.5 1.4 1.9 2.4.9-.5-.7-1.4-1-2.4-.9zM28 18l-.9.8.4.7.8-.7z"/>',
 pause:'<path fill="currentColor" d="M10 7h3v18h-3zM19 7h3v18h-3z"/>',
 play:'<path fill="currentColor" d="M10 6l15 10-15 10z"/>',
 map:'M3 8l8-4 10 4 8-4v20l-8 4-10-4-8 4zM11 5v18m10 4V9',
 journal:'M16 8C12 5 7 4 3 5v21c4-1 8 0 13 2 5-2 9-3 13-2V5c-4-1-9 0-13 3v20M7 12l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1',
 compass:'<circle cx="16" cy="16" r="12"/><path d="M21 9l-2.8 9-7.2 5 2.8-9z" fill="currentColor"/><path d="M16 1v5m0 20v5M1 16h5m20 0h5"/>',
 fast:'M3 10h12M3 16h8M5 22h7M16 6l9 10-9 10M23 9l6 7-6 7',
 jump:'M3 24C9 7 19 4 27 12m-7 0 8 2V6M13 27v-7h6v7M9 27h15',
 call:'M5 11c3-4 8-5 13-3l3-4 .3 5 6 8-2 3-8-3-3-3c1.4 5-.2 10-4 13M4 18q5-1 6-6M18 22q4 0 6 3m-7 1q3 .3 4.8 3',
 bow:'M4 19C6 10 7 6 14 6s10 6 10 12l4 2-.4 6-4.7.5-5-5-2-6-7 5m11-11 1-4m-1 12h1',
 gate:'M3 5v22m26 0V5M3 8h26M3 16h26M3 24h26M6 9l20 14M26 9L6 23',
 water:'M16 3c-3 5-9 11-9 16a9 9 0 0 0 18 0c0-5-6-11-9-16zM11 19q0 4 4 5',
 town:'M3 27h26M6 27V13l10-8 10 8v14M3 14L16 3l13 11M13 26v-9h6v9',
 apple:'M16 10C3 5 3 19 9 26c3 3 4 1 7 1s4 2 7-1c6-7 6-21-7-16zm0-1q0-6-4-7m5 6q0-5 7-5-2 6-7 5',
 needle:'<path d="M16 2 26 27 16 21 6 27Z" fill="currentColor"/><path d="M16 9v10" stroke="#573617"/>',
 photo:'M3 10h6l3-4h8l3 4h6v16H3zM16 12a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm10 1v.5',
 camera:'M3 9h17v14H3zM20 14l9-5v14l-9-5z',
 heart:'M16 27C9 21 3 17 3 11c0-7 9-10 13-3 4-7 13-4 13 3 0 6-6 10-13 16z',
 ring:'M16 9a9 9 0 1 0 .1 0m-10-5h20m-10 0v8',
 bell:'M5 24h22c-5-4-2-7-4-13-2-7-12-7-14 0-2 6 1 9-4 13zm9 3q2 3 4 0M16 3v2M4 9l-1 5m25-5 1 5',
 next:'M4 8l10 8L4 24zm11 0 10 8-10 8zm13-1v18',
 sound:'M3 13h6l7-7v20l-7-7H3zM21 11q4 5 0 10m3-14q8 9 0 18',
 mute:'M3 13h6l7-7v20l-7-7H3zM22 12l7 8m0-8-7 8',
 settings:'M4 8h10m4 0h10M4 16h16m4 0h4M4 24h3m4 0h17M14 5v6h4V5zm6 8v6h4v-6zm-13 8v6h4v-6z',
 back:'M4 16h24M15 5 4 16l11 11',
 close:'M7 7l18 18M7 25 25 7',
 repeat:'M6 16a10 10 0 1 1 3 7M4 9l2 8 7-4m1-1v9l6-4.5z',
 help:'M16 3a13 13 0 1 0 .1 0M11.5 12a4.5 4.5 0 1 1 6.6 4c-1.9 1-2.1 1.9-2.1 3.3m0 4v.4',
 check:'M5 16l7 8L27 8',
 sun:'M16 9a7 7 0 1 0 .1 0M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M26 6l-2 2M8 24l-2 2',
 voice:'M11 14V9a5 5 0 0 1 10 0v5a5 5 0 0 1-10 0ZM6 14a10 10 0 0 0 20 0M16 24v5m-5 0h10'
}
export function icon(name){
 const v=shapes[name]||shapes.brand
 return '<svg viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1">'+(v[0]==='<'?v:'<path d="'+v+'"/>')+'</svg>'
}
export function decorate(){for(const e of document.querySelectorAll('[data-icon]'))e.innerHTML=icon(e.dataset.icon)}
