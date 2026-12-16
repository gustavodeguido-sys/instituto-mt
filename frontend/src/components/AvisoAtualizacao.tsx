import { useEffect } from 'react'
import { toast } from 'sonner'
import { useRegisterSW } from 'virtual:pwa-register/react'

// De quanto em quanto tempo perguntar ao servidor se há versão nova. O sistema
// costuma ficar aberto o dia todo no computador, então só a checagem ao abrir não basta.
const INTERVALO_CHECAGEM_MS = 60 * 60 * 1000 // 1 hora

const ID_TOAST = 'nova-versao'

/**
 * Registra o service worker do PWA e avisa quando sai uma versão nova do sistema
 * (depois de um deploy). Não recarrega sozinho: a pessoa pode estar no meio de um
 * cadastro; ela clica em "Atualizar" quando puder.
 * Não desenha nada: o aviso aparece pelo <Toaster /> do App.
 */
export function AvisoAtualizacao() {
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({
    // Chamado quando o service worker é registrado: agenda a checagem periódica.
    onRegisteredSW(_url, registro) {
      if (!registro) return
      setInterval(() => {
        // Sem internet, a checagem falharia: espera a próxima.
        if (navigator.onLine) registro.update()
      }, INTERVALO_CHECAGEM_MS)
    },
  })

  // useEffect: mostrar o toast é um efeito "externo" ao React. Roda quando o
  // service worker avisa que a versão nova já foi baixada e está esperando.
  useEffect(() => {
    if (!temVersaoNova) return
    toast('Nova versão do sistema disponível', {
      id: ID_TOAST, // o mesmo id evita empilhar avisos repetidos
      description: 'Salve o que estiver fazendo e clique em Atualizar.',
      duration: Infinity, // fica na tela até a pessoa decidir
      action: {
        label: 'Atualizar',
        // true: ativa a versão nova e recarrega a página.
        onClick: () => updateServiceWorker(true),
      },
    })
  }, [temVersaoNova, updateServiceWorker])

  return null
}
