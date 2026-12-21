export interface ItemRanking {
  chave: string
  label: string
  valor: number
}

/**
 * Card com uma barra horizontal por item (origem, faixa etária, tipo de transplante).
 * Uma série só, então uma cor só; o número fica escrito ao lado de cada barra (é a
 * "tabela" do gráfico: nenhum valor depende de passar o mouse).
 * As barras são proporcionais ao MAIOR valor da lista, para comparar os itens entre si.
 */
export function ListaRanking({
  id,
  titulo,
  itens,
  unidade = 'pacientes',
  maximoItens,
  rodape,
  vazio,
}: {
  id: string
  titulo: string
  itens: ItemRanking[]
  unidade?: string
  // Mostra só os primeiros e resume o resto numa linha ("+ 5 outras").
  maximoItens?: number
  // Observação embaixo (ex.: quantos pacientes estão sem a informação).
  rodape?: string
  // Texto quando não há nenhum item.
  vazio: string
}) {
  const visiveis = maximoItens ? itens.slice(0, maximoItens) : itens
  const restantes = itens.length - visiveis.length
  const maior = Math.max(1, ...itens.map((i) => i.valor))

  return (
    <section
      className="flex flex-col rounded-[1.2vw] bg-white p-[1.4vw] shadow-sm"
      aria-labelledby={id}
    >
      <h2 id={id} className="mb-[1.4vh] text-[clamp(14px,1.15vw,20px)] text-slate-900">
        {titulo}
      </h2>

      {itens.length === 0 ? (
        <p className="py-[2vh] text-center text-[clamp(11px,0.9vw,14px)] text-slate-500">{vazio}</p>
      ) : (
        <ul className="flex flex-col gap-[1.2vh] text-[clamp(11px,0.9vw,14px)]">
          {visiveis.map(({ chave, label, valor }) => (
            <li key={chave} className="flex flex-col gap-[0.5vh]">
              <div className="flex items-center justify-between gap-2 text-slate-700">
                <span className="truncate">{label}</span>
                <span className="shrink-0 text-slate-500">
                  <strong className="font-bold text-slate-800">{valor}</strong>{' '}
                  {valor === 1 ? unidade.replace(/s$/, '') : unidade}
                </span>
              </div>
              {/* Trilho claro + barra esmeralda (emerald-600: contraste suficiente
                  com o branco para uma marca gráfica). */}
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="presentation">
                <span
                  className="block h-full rounded-full bg-emerald-600 transition-[width]"
                  style={{ width: `${(valor / maior) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {(restantes > 0 || rodape) && (
        <p className="mt-auto pt-[1.4vh] text-[clamp(10px,0.76vw,12px)] text-slate-500">
          {restantes > 0 &&
            `+ ${restantes} ${restantes === 1 ? 'outro item' : 'outros itens'} com menos ${unidade}. `}
          {rodape}
        </p>
      )}
    </section>
  )
}
