const icons={
 picture:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.6"/><path d="m4 18 5-5 3 3 4-5 5 5"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm9 5-9 5-9-5m9 5v10"/>',
 help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.2 9a2.8 2.8 0 1 1 4.4 2.3C12 12.5 12 12.3 12 14"/><path d="M12 17h.01" stroke-width="2.5"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 edit:'<path d="M4 7h4m5 0h7M4 17h9m5 0h2"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 pin:'<path d="M12 22s7.5-7.7 7.5-13A7.5 7.5 0 0 0 4.5 9c0 5.3 7.5 13 7.5 13Z"/><circle cx="12" cy="9.5" r="2.5"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 fit:'<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="7" y="9" width="10" height="6" rx=".7"/>',
 exit:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
 home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 compare:'<path d="M12 3v18M8.5 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3.5m7-14H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3.5"/>',
 reset:'<path d="M4 10a8.4 8.4 0 1 1 1.6 8M4 4v6h6"/>',
 eye:'<path d="M1.5 12S5 5 12 5s10.5 7 10.5 7S19 19 12 19 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3"/>',
 hidden:'<path d="M3 3l18 18M9 5.5A11 11 0 0 1 12 5c7 0 10.5 7 10.5 7a20 20 0 0 1-3 3.8m-3.2 2.3A10 10 0 0 1 12 19C5 19 1.5 12 1.5 12A21 21 0 0 1 6 7m4 3a3 3 0 0 0 4 4"/>',
 upload:'<path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4M12 3v12m-5-7 5-5 5 5"/>',
 download:'<path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3M12 3v12m-5-5 5 5 5-5"/>',
 stack:'<path d="M2 7 12 2l10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
 mobile:'<rect x="6" y="2" width="12" height="20" rx="2.3"/><path d="M11 18h2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
 x:'<path d="m5 5 14 14M19 5 5 19"/>',play:'<path d="m6 4 13 8-13 8Z" fill="currentColor"/>',pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>'
}
export const icon=k=>'<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'
export const applyIcons=node=>node.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
