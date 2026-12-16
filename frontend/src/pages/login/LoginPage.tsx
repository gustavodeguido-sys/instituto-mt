import './LoginPage.css'
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom'
import logoStrip from '../../assets/simbolo_imt.png'
import { entrar, lerSessao } from '@/services/AuthService'

export default function LoginPage() {
  const navigate = useNavigate()
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // FormData lê os campos pelo atributo name: não precisa de um useState por input.
    const dados = new FormData(event.currentTarget)

    setErro(null)
    setCarregando(true)
    try {
      await entrar({
        login: String(dados.get('userId') ?? ''),
        senha: String(dados.get('password') ?? ''),
      })
      // replace: o "voltar" do navegador não retorna para a tela de login.
      // Com senha provisória (1º acesso ou senha redefinida), vai direto trocá-la.
      navigate(lerSessao()?.trocarSenha ? '/trocar-senha' : '/resumo', { replace: true })
    } catch (e) {
      // TypeError = o fetch nem chegou ao servidor (rede caída / backend desligado).
      // Os outros erros já trazem o "detail" do backend (ex.: "Credenciais inválidas").
      setErro(
        e instanceof TypeError || !(e instanceof Error)
          ? 'Não foi possível conectar ao servidor. Tente novamente.'
          : e.message,
      )
      setCarregando(false)
    }
  }


  return (
    <main className="min-h-dvh overflow-hidden bg-linear-to-b from-[#0bb8a9] to-[#05524b]">
      <form
        className="mx-auto flex min-h-dvh w-[min(490px,calc(100%-40px))] flex-col items-center pt-[clamp(48px,15.33vh,157px)] 
        pb-12 max-[560px]:w-[min(430px,calc(100%-32px))] [@media(max-height:760px)]:justify-center 
        [@media(max-height:760px)]:pt-9 [@media(max-height:760px)]:pb-9"
        onSubmit={handleSubmit}
      >
        <div
          className="relative h-[139px] w-[151px] shrink-0 overflow-hidden [@media(max-height:760px)]:h-[120px] 
          [@media(max-height:760px)]:w-[130px] [@media(max-height:760px)]:scale-[0.86]"
          aria-label="Instituto Mais Transplantes"
        >
          <img
            className="pointer-events-none absolute top-[-0.47px] left-[-17.26px] h-[128.17px] w-auto max-w-none select-none"
            src={logoStrip}
            alt=""
          />
        </div>

        <div className="mt-[clamp(56px,8.3vh,85px)] mb-[clamp(48px,7.9vh,81px)] flex w-full flex-col gap-2 
        [@media(max-height:760px)]:mt-7 [@media(max-height:760px)]:mb-[34px]">
          <label
            className="text-2xl leading-normal font-medium text-white max-[560px]:text-xl"
            htmlFor="user-id"
          >
            Digite o seu ID
          </label>
          <input
            className="h-[45px] w-full rounded-[64px] border border-[#0bb8a9] bg-white px-4 
            text-base font-medium text-[#073f3a] outline-none transition-[border-color,box-shadow]
             duration-160 focus-visible:border-[#0984e3]
             focus-visible:shadow-[0_0_0_3px_rgb(255_255_255_/_35%)] motion-reduce:transition-none"
            id="user-id"
            name="userId"
            type="text"
            autoComplete="username"
            required
          />
        </div>

        <div className="flex w-full flex-col gap-2">
          <label
            className="text-2xl leading-normal font-medium text-white max-[560px]:text-xl"
            htmlFor="password"
          >
            Digite a sua senha
          </label>
          <input
            className="h-[45px] w-full rounded-[64px] border border-[#0bb8a9] bg-white px-4 text-base font-medium
             text-[#073f3a] outline-none transition-[border-color,box-shadow] duration-160 focus-visible:border-[#0984e3]
              focus-visible:shadow-[0_0_0_3px_rgb(255_255_255_/_35%)] motion-reduce:transition-none"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          {/* role="alert": o leitor de tela anuncia o erro assim que ele aparece. */}
          {erro && (
            <p
              className="mt-2 rounded-md bg-white/90 px-3 py-2 text-sm font-medium text-red-700"
              role="alert"
            >
              {erro}
            </p>
          )}
        </div>

        <button
          className="mt-[clamp(52px,7.7vh,79px)] min-w-[108px] cursor-pointer rounded-full bg-[#0984e3] px-8 py-[23px] 
          text-sm leading-none font-bold whitespace-nowrap text-white shadow-[0_2px_4px_rgb(136_144_194_/_20%),0_5px_15px_rgb(37_44_97_/_15%)] 
          transition-[background-color,box-shadow,transform] duration-160 hover:not-disabled:-translate-y-px hover:not-disabled:bg-[#0878cf] 
          hover:not-disabled:shadow-[0_3px_6px_rgb(37_44_97_/_24%),0_8px_18px_rgb(37_44_97_/_20%)] 
          focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white/65 active:not-disabled:translate-y-px disabled:cursor-wait disabled:opacity-78 motion-reduce:transition-none
          [@media(max-height:760px)]:mt-[38px] [@media(max-height:760px)]:py-[18px]"
          type="submit"
          disabled={carregando}
          aria-busy={carregando}
        >
          {carregando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
