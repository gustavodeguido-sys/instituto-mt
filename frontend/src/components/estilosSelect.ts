// Classes dos Selects dos formulários. O index.css não define --popover/--accent do
// shadcn, então a lista aberta e o item em foco recebem fundo e cores explícitos.
// Usar com <SelectContent alignItemWithTrigger={false}> (lista abaixo do campo).
export const classeListaSelect = 'bg-white p-1 text-slate-800 shadow-lg ring-slate-200'
export const classeItemSelect =
  'py-1.5 focus:bg-emerald-50 focus:text-emerald-800 data-selected:font-bold data-selected:text-emerald-700'
