import { useCallback, useEffect, useState } from "react";
import type { ReuniaoPassada, Reuniao } from "@/types/reunioes";
import  NovaReuniaoBtn  from './components/NovaReuniaoBtn'
import { buscarReunioes, buscarReunioesPassadas } from "@/services/ReuniaoService";
import './ReunioesPage.css'
import { ProximaReuniaoCard } from "./components/ProximaReuniaoCard";
import { ReuniaoPassadaItem } from "./components/ReuniaoPassadaItem";
import { ReuniaoAgendadaItem } from "./components/ReuniaoAgendadaItem";
import { DetalhesReuniaoDialog } from "./components/DetalhesReuniaoDialog";
import { EditarReuniaoDialog } from "./components/EditarReuniaoDialog";

export default function ReunioesPage() {

    const [recentes, setRecentes] = useState<ReuniaoPassada[]>([])
    const [carregandoRecentes, setCarregandoRecentes] = useState(true)
    const [erroRecentes, setErroRecentes] = useState<string | null>(null)
    const [proximas, setProximas] = useState<Reuniao[]>([])
    const [carregandoProximas, setCarregandoProximas] = useState(true)
    const [erroProximas, setErroProximas] = useState<string | null>(null)

    // Reunião aberta em cada modal (null = modal fechado). Ficam na página, e não nos
    // cards, porque tanto o card grande quanto as linhas da lista abrem os mesmos modais.
    const [detalhada, setDetalhada] = useState<Reuniao | null>(null)
    const [editada, setEditada] = useState<Reuniao | null>(null)

    const carregarRecentes = useCallback(async () => {
        setErroRecentes(null)
        try { setRecentes(await buscarReunioesPassadas()) }
        catch { setErroRecentes('Não foi possível carregar as reuniões recentes') }
        finally { setCarregandoRecentes(false) }
    }, [])

    const carregarProximas = useCallback(async () => {
        setErroProximas(null)
        try { setProximas(await buscarReunioes()) }
        catch { setErroProximas('Não foi possível carregar as próximas reuniões') }
        finally { setCarregandoProximas(false) }
    }, [])

    useEffect(() => {
        carregarProximas()
        carregarRecentes()
    }, [carregarProximas, carregarRecentes])

    // Depois de editar, a reunião pode ter mudado de data (inclusive para o passado),
    // então recarrega as duas listas.
    const recarregarTudo = useCallback(() => {
        carregarProximas()
        carregarRecentes()
    }, [carregarProximas, carregarRecentes])

    // Do modal de detalhes direto para o de edição.
    function abrirEdicao(reuniao: Reuniao) {
        setDetalhada(null)
        setEditada(reuniao)
    }

    // O backend devolve as reuniões ordenadas por data e hora: a primeira ganha o card
    // grande e as demais aparecem na lista "Outras reuniões agendadas".
    const proximaReuniao: Reuniao | undefined = proximas[0]
    const demaisAgendadas = proximas.slice(1)

    return (
      <div className="resumo-page flex min-h-0 flex-1 flex-col gap-[1.6vh]">
    <div className="flex items-start justify-between gap-[0.6vw]">
      <div className="flex flex-col gap-[0.6vw]">
        <header className="header-reunioes font-heading flex flex-col justify-between gap-4">
          REUNIÕES
        </header>
        <p className="mt-1 flex flex-col text-gray-600">
          Reunião entre os gestores da casa
        </p>
      </div>
      <NovaReuniaoBtn
      onAgendada={carregarProximas}
        className="h-[4vh] min-h-8 bg-blue-600 px-3 text-[clamp(12px,0.95vw,15px)]
          text-white hover:bg-blue-700"
      />
    </div>
       <div className="flex min-h-0 flex-1 flex-col gap-[2vh] overflow-y-auto pr-1">
        <section aria-label="Próxima reunião">
  {carregandoProximas ? (
    <p className="text-sm text-slate-500">Carregando…</p>
  ) : erroProximas ? (
    <p role="alert" className="text-sm text-red-600">{erroProximas}</p>
  ) : proximaReuniao ? (
    <ProximaReuniaoCard
      reuniao={proximaReuniao}
      onVerDetalhes={() => setDetalhada(proximaReuniao)}
      onEditar={() => setEditada(proximaReuniao)}
    />
  ) : (
    <p className="rounded-[1.2vw] bg-white p-[1.2vw] text-sm text-slate-500">
      Nenhuma reunião agendada. Use "Nova reunião" para marcar a próxima.
    </p>
  )}
</section>

{/* Só aparece quando há mais de uma reunião futura: antes, as seguintes ficavam
    escondidas, porque a página mostrava apenas a primeira da lista. */}
{demaisAgendadas.length > 0 && (
  <section aria-labelledby="titulo-agendadas">
    <div className="mb-[1vh] flex items-center justify-between">
      <h2 id="titulo-agendadas" className="text-[clamp(14px,1.15vw,20px)] font-bold text-slate-800">
        Outras reuniões agendadas
      </h2>
      <span className="text-[clamp(10px,0.82vw,13px)] text-slate-600">
        {demaisAgendadas.length} {demaisAgendadas.length === 1 ? 'reunião' : 'reuniões'}
      </span>
    </div>
    <ul className="flex flex-col gap-[1vh]">
      {demaisAgendadas.map((r) => (
        <ReuniaoAgendadaItem
          key={r.id}
          reuniao={r}
          onVerDetalhes={setDetalhada}
          onEditar={setEditada}
        />
      ))}
    </ul>
  </section>
)}

<section aria-labelledby="titulo-passadas">
  <div className="mb-[1vh] flex items-center justify-between">
    <h2 id="titulo-passadas" className="text-[clamp(14px,1.15vw,20px)] font-bold text-slate-800">
      Reuniões passadas
    </h2>
    <span className="text-[clamp(10px,0.82vw,13px)] text-slate-600">Últimos 3 meses</span>
  </div>

  {carregandoRecentes ? (
    <p className="text-sm text-slate-500">Carregando…</p>
  ) : erroRecentes ? (
    <p role="alert" className="text-sm text-red-600">{erroRecentes}</p>
  ) : recentes.length === 0 ? (
    <p className="text-sm text-slate-500">Nenhuma reunião nos últimos 3 meses.</p>
  ) : (
    <ul className="flex flex-col gap-[1vh]">
      {recentes.map((r) => (
        <ReuniaoPassadaItem key={r.id} reuniao={r} onAbrirAta={(x) => console.log('ata', x.id)} />
      ))}
    </ul>
  )}
</section>

      </div>

      <DetalhesReuniaoDialog
        reuniao={detalhada}
        onFechar={() => setDetalhada(null)}
        onEditar={abrirEdicao}
      />
      <EditarReuniaoDialog
        reuniao={editada}
        onFechar={() => setEditada(null)}
        onSalva={recarregarTudo}
      />
    </div>
    )
}
