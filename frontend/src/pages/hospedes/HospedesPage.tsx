import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import NovoHospedeBtn from '@/components/NovoHospedeBtn'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AbaEstatisticas } from './components/AbaEstatisticas'
import { AbaHistorico } from './components/AbaHistorico'
import { AbaHospedadosAgora } from './components/AbaHospedadosAgora'
import './HospedesPage.css'

type Aba = 'agora' | 'historico' | 'estatisticas'

const abas: { valor: Aba; label: string }[] = [
  { valor: 'agora', label: 'Hospedados agora' },
  { valor: 'historico', label: 'Histórico' },
  { valor: 'estatisticas', label: 'Estatísticas' },
]

// Lê a aba da URL (?aba=historico). Qualquer outro valor cai na aba padrão.
function abaDaUrl(valor: string | null): Aba {
  return valor === 'historico' || valor === 'estatisticas' ? valor : 'agora'
}

export default function HospedesPage() {
  // A aba fica na URL, e não num useState: sobrevive a recarregar a página e dá para
  // mandar o link direto para o histórico.
  const [params, setParams] = useSearchParams()
  const aba = abaDaUrl(params.get('aba'))

  // "Versão" dos dados: muda depois de qualquer cadastro, edição ou saída, e as abas
  // buscam de novo (uma saída registrada tira a pessoa de uma aba e põe na outra).
  const [versao, setVersao] = useState(0)
  const recarregar = () => setVersao((v) => v + 1)

  function trocarAba(valor: Aba) {
    // replace: trocar de aba não empilha entradas no "voltar" do navegador.
    setParams(valor === 'agora' ? {} : { aba: valor }, { replace: true })
  }

  return (
    <div className="hospedes-page flex min-h-0 flex-1 flex-col gap-[1.6vh]">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(1.5rem,2.2vw,2.5rem)] uppercase text-slate-900">Hóspedes</h1>
          <p className="mt-1 text-[clamp(12px,0.95vw,15px)] text-gray-600">
            Pacientes e acompanhantes que estão ou já passaram pela casa
          </p>
        </div>

        <NovoHospedeBtn
          onCadastrado={recarregar}
          className="h-[4vh] min-h-8 bg-blue-600 px-3 text-[clamp(12px,0.95vw,15px)]
            text-white hover:bg-blue-700"
        />
      </header>

      <Tabs
        value={aba}
        onValueChange={(valor) => trocarAba(valor as Aba)}
        className="flex min-h-0 flex-1 flex-col gap-[1.6vh]"
      >
        {/* Cores definidas aqui: o index.css não tem as variáveis --muted/--background
            que o estilo padrão do shadcn usa. */}
        <TabsList className="h-auto gap-1 rounded-xl bg-white p-1 shadow-sm">
          {abas.map(({ valor, label }) => (
            <TabsTrigger
              key={valor}
              value={valor}
              className="h-auto rounded-lg px-[1.2vw] py-[0.6vh] text-[clamp(12px,0.95vw,15px)]
                text-slate-600 hover:text-slate-900
                data-active:bg-emerald-50 data-active:font-bold data-active:text-emerald-700
                focus-visible:outline-2 focus-visible:outline-[#3569d4]"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Cada painel só existe enquanto a aba está aberta (padrão do Base UI): ao
            voltar para uma aba, ela busca os dados de novo. */}
        <TabsContent value="agora" className="flex min-h-0 flex-1 flex-col gap-[1.6vh]">
          <AbaHospedadosAgora versao={versao} onAlterado={recarregar} />
        </TabsContent>
        <TabsContent value="historico" className="flex min-h-0 flex-1 flex-col">
          <AbaHistorico versao={versao} onAlterado={recarregar} />
        </TabsContent>
        {/* Estatísticas é mais alta que a janela: rola por dentro, e as abas ficam fixas. */}
        <TabsContent value="estatisticas" className="min-h-0 flex-1 overflow-y-auto pb-1">
          <AbaEstatisticas versao={versao} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
