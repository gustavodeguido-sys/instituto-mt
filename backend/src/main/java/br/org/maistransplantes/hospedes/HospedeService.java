package br.org.maistransplantes.hospedes;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
// @Transactional do Spring (não o do jakarta): só ele tem o atributo readOnly
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.common.RecursoNaoEncontradoException;
import br.org.maistransplantes.common.RegraNegocioException;
import br.org.maistransplantes.hospedes.dto.DadosHistoricoDto;
import br.org.maistransplantes.hospedes.dto.EstadiaHistoricoDto;
import br.org.maistransplantes.hospedes.dto.HospedeDto;
import br.org.maistransplantes.hospedes.dto.NovaEstadiaHistoricoDto;
import br.org.maistransplantes.hospedes.dto.NovoHospedeDto;
import br.org.maistransplantes.hospedes.dto.PacienteDto;
import br.org.maistransplantes.hospedes.dto.ResumoHospedesDto;
import br.org.maistransplantes.hospedes.enums.SituacaoClinica;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;

// Regras de negócio da tela de hóspedes. O controller só recebe/devolve DTOs e chama
// este service; quem fala com o banco são os repositories.
@Service
public class HospedeService {

    // Cada hospedagem ocupa 2 vagas do quarto: o paciente e o acompanhante
    // (regra da casa: nenhum paciente se hospeda sozinho).
    private static final int PESSOAS_POR_HOSPEDAGEM = 2;

    // Janela do card "saídas previstas esta semana" (mesma janela do selo "saída prevista"
    // em SituacaoHospede).
    private static final int DIAS_AVISO_SAIDA = 7;

    private final HospedagemRepository hospedagem;
    private final PacienteRepository paciente;
    private final AcompanhanteRepository acompanhante;
    private final QuartoRepository quarto;

    // Injeção por construtor: o Spring entrega os repositories prontos e os atributos
    // podem ser final (o service nunca fica "meio montado").
    public HospedeService(HospedagemRepository h, PacienteRepository p, AcompanhanteRepository a, QuartoRepository q) {
        this.hospedagem = h;
        this.paciente = p;
        this.acompanhante = a;
        this.quarto = q;
    }

    // GET /api/hospedes — quem está hospedado na data "hoje": já entrou (dataEntrada <= hoje)
    // e ainda não saiu (dataSaida nula), do mais antigo para o mais recente.
    // "hoje" vem por parâmetro (o controller passa LocalDate.now()) para a regra poder ser
    // testada com qualquer data. readOnly = true: só leitura, o Hibernate não precisa
    // vigiar alterações nas entidades.
    @Transactional(readOnly = true)
    public List<HospedeDto> listarHospedes(LocalDate hoje) {
        return hospedagem.findByDataSaidaIsNullAndDataEntradaLessThanEqualOrderByDataEntradaAsc(hoje)
            .stream().map(h -> HospedeDto.de(h, hoje)).toList();
    }

    // GET /api/hospedes/resumo — números dos cards do topo da tela.
    // Parte da mesma lista do listar() e conta em memória: a casa tem poucas dezenas de
    // vagas, então não compensa criar uma consulta de contagem para cada card.
    @Transactional(readOnly = true)
    public ResumoHospedesDto resumir(LocalDate hoje) {
        var ativas = hospedagem.findByDataSaidaIsNullAndDataEntradaLessThanEqualOrderByDataEntradaAsc(hoje);

        // Toda hospedagem tem exatamente 1 paciente e 1 acompanhante.
        long pacientes = ativas.size();
        long acompanhantes = ativas.size();
        long hospedadosAgora = pacientes + acompanhantes;

        long capacidadeTotal = quarto.somarCapacidade();

        LocalDate limiteSaida = hoje.plusDays(DIAS_AVISO_SAIDA);
        long saidasPrevistasSemana = ativas.stream()
            // dataSaidaPrevista é opcional, por isso o teste de null
            .filter(h -> h.getDataSaidaPrevista() != null && !h.getDataSaidaPrevista().isAfter(limiteSaida))
            .count();

        // A ordem dos argumentos segue a ordem dos campos do record ResumoHospedesDto.
        return new ResumoHospedesDto(
            hospedadosAgora,
            capacidadeTotal,
            pacientes,
            contarPorSituacao(ativas, SituacaoClinica.PRE_TRANSPLANTE),
            contarPorSituacao(ativas, SituacaoClinica.POS_TRANSPLANTE),
            contarPorSituacao(ativas, SituacaoClinica.INTERNADO_HC),
            acompanhantes,
            // Math.max: se o cadastro de quartos estiver incompleto, não mostra vaga negativa
            Math.max(0, capacidadeTotal - hospedadosAgora),
            saidasPrevistasSemana);
    }

    // GET /api/hospedes/pacientes — todos os pacientes já cadastrados, por nome, para os
    // formulários sugerirem o cadastro existente quando alguém volta à casa.
    // A casa recebe dezenas de pacientes por ano: buscar tudo e cruzar em memória é mais
    // simples que uma consulta agregada, e continua rápido.
    @Transactional(readOnly = true)
    public List<PacienteDto> listarPacientes() {
        Map<UUID, LocalDate> ultimaEntrada = new HashMap<>();
        Set<UUID> comHospedagemEmAberto = new HashSet<>();
        for (Hospedagem h : hospedagem.findAll()) {
            // getPaciente().getId() não carrega o paciente: o id já está na hospedagem.
            UUID id = h.getPaciente().getId();
            ultimaEntrada.merge(id, h.getDataEntrada(), (a, b) -> a.isAfter(b) ? a : b);
            if (h.getDataSaida() == null) comHospedagemEmAberto.add(id);
        }
        return paciente.findAll(Sort.by("nome")).stream()
            .map(p -> PacienteDto.de(p, ultimaEntrada.get(p.getId()), comHospedagemEmAberto.contains(p.getId())))
            .toList();
    }

    // POST /api/hospedes — registra uma nova hospedagem (paciente + acompanhante + quarto).
    // @Transactional sem readOnly: são 3 gravações (paciente, acompanhante, hospedagem);
    // se qualquer uma falhar, ou uma regra lançar exceção, o banco desfaz todas (rollback).
    @Transactional
    public HospedeDto cadastrar(NovoHospedeDto dados) {
        // Paciente que volta: não pode ter duas hospedagens abertas ao mesmo tempo.
        if (dados.pacienteId() != null && hospedagem.existsByPacienteIdAndDataSaidaIsNull(dados.pacienteId()))
            throw new RegraNegocioException(
                "Este paciente já está hospedado (ou tem entrada agendada).");

        Quarto quartoEscolhido = buscarQuartoComVaga(dados.quarto());

        // A ordem importa por causa das chaves estrangeiras: o acompanhante aponta para o
        // paciente, e a hospedagem aponta para os dois.
        Paciente p = resolverPaciente(dados.pacienteId(), dados.paciente(), dados.tipoTransplante(),
            dados.cidade(), dados.uf(), dados.dataNascimento());
        Acompanhante a = resolverAcompanhante(p, dados.acompanhante(), dados.parentesco());

        // Saída prevista e saída real começam nulas: a pessoa acabou de entrar.
        var nova = hospedagem.save(new Hospedagem(p, a, quartoEscolhido,
            dados.dataEntrada(), null, null, dados.situacao()));

        // Devolve o mesmo formato da listagem, para o front poder colocar a linha na tabela.
        return HospedeDto.de(nova, LocalDate.now());
    }

    // PUT /api/hospedes/{id} — corrige os dados de uma hospedagem em andamento
    // (nome digitado errado, troca de quarto, mudança de situação clínica...).
    @Transactional
    public HospedeDto atualizar(UUID id, NovoHospedeDto dados) {
        Hospedagem h = buscarEmAndamento(id);

        // Trocar de quarto exige vaga no quarto novo. Continuando no mesmo quarto, a
        // vaga já é desta hospedagem, então não há o que conferir.
        if (!h.getQuarto().getNumero().equals(dados.quarto())) {
            h.setQuarto(buscarQuartoComVaga(dados.quarto()));
        }

        // O paciente não muda na edição (dados.pacienteId() é ignorado): só os dados dele.
        preencherPaciente(h.getPaciente(), dados.paciente(), dados.tipoTransplante(),
            dados.cidade(), dados.uf(), dados.dataNascimento());

        // Acompanhante: o registro é compartilhado entre as estadias do paciente. Renomeá-lo
        // mudaria o histórico; por isso, outro nome = outro acompanhante (reaproveitado
        // se já existir). Mesmo nome = só atualiza o parentesco.
        if (chaveNome(h.getAcompanhante().getNome()).equals(chaveNome(dados.acompanhante()))) {
            h.getAcompanhante().setParentesco(vazioParaNull(dados.parentesco()));
        } else {
            h.setAcompanhante(resolverAcompanhante(h.getPaciente(), dados.acompanhante(), dados.parentesco()));
        }
        h.setDataEntrada(dados.dataEntrada());
        h.setSituacaoClinica(dados.situacao());

        // Sem save(): a entidade veio do banco dentro desta transação, então o Hibernate
        // percebe o que mudou (dirty checking) e faz os UPDATEs sozinho no commit.
        return HospedeDto.de(h, LocalDate.now());
    }

    // POST /api/hospedes/{id}/saida — encerra a hospedagem (check-out).
    // Não apaga nada: a hospedagem só ganha data de saída. Assim ela sai da lista e
    // libera a vaga, mas continua no histórico usado pelo relatório de hospedagem.
    // dataSaida null = hoje (o caso comum, e o que uma versão antiga do front envia);
    // informada = a pessoa saiu antes e a saída está sendo registrada depois.
    @Transactional
    public void registrarSaida(UUID id, LocalDate dataSaida, LocalDate hoje) {
        Hospedagem h = buscarEmAndamento(id);
        if (h.getDataEntrada().isAfter(hoje))
            throw new RegraNegocioException("Esta hospedagem ainda não começou: não há saída para registrar.");
        LocalDate saida = dataSaida != null ? dataSaida : hoje;
        validarPeriodoEncerrado(h.getDataEntrada(), saida, hoje);
        h.setDataSaida(saida);
    }

    // GET /api/hospedes/historico — estadias encerradas (aba "Histórico").
    @Transactional(readOnly = true)
    public List<EstadiaHistoricoDto> listarHistorico() {
        return hospedagem.findByDataSaidaIsNotNullOrderByDataSaidaDescDataEntradaDesc()
            .stream().map(EstadiaHistoricoDto::de).toList();
    }

    // PUT /api/hospedes/historico/{id} — completa os dados de uma estadia encerrada:
    // nascimento, origem e tipo de transplante (do paciente), a situação clínica e, se
    // vierem, as datas de entrada e saída (da estadia). As datas podem ser corrigidas
    // porque uma saída pode ter sido registrada com o dia errado.
    @Transactional
    public EstadiaHistoricoDto atualizarHistorico(UUID id, DadosHistoricoDto dados, LocalDate hoje) {
        Hospedagem h = hospedagem.findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Hospedagem não encontrada."));
        if (h.getDataSaida() == null)
            throw new RegraNegocioException(
                "Esta hospedagem está em andamento: edite pela lista de hospedados.");

        Paciente p = h.getPaciente();
        TipoTransplante tipo = dados.tipoTransplante();
        // Quem também está hospedado agora aparece na lista de hospedados, que mostra o
        // tipo de transplante e cujo formulário o exige: não pode ficar sem.
        if (tipo == null && hospedagem.existsByPacienteIdAndDataSaidaIsNull(p.getId()))
            throw new RegraNegocioException(
                "Este paciente está hospedado agora: o tipo de transplante é obrigatório.");

        // Datas: null = mantém a atual. Só confere as regras se alguma mudou, para quem
        // só está completando nascimento/tipo não esbarrar num problema antigo das datas.
        LocalDate entrada = dados.dataEntrada() != null ? dados.dataEntrada() : h.getDataEntrada();
        LocalDate saida = dados.dataSaida() != null ? dados.dataSaida() : h.getDataSaida();
        if (!entrada.equals(h.getDataEntrada()) || !saida.equals(h.getDataSaida())) {
            validarPeriodoEncerrado(entrada, saida, hoje);
            if (hospedagem.existeOutraEstadiaNoPeriodo(p.getId(), h.getId(), entrada, saida))
                throw new RegraNegocioException(
                    "Este paciente já tem outra estadia registrada nesse período.");
            h.setDataEntrada(entrada);
            h.setDataSaida(saida);
        }

        // Os dados do paciente valem para todas as estadias dele.
        preencherPaciente(p, dados.paciente(), tipo, dados.cidade(), dados.uf(), dados.dataNascimento());
        h.setSituacaoClinica(dados.situacaoClinica());

        // Sem save(): dirty checking, como no atualizar().
        return EstadiaHistoricoDto.de(h);
    }

    // POST /api/hospedes/historico — registra uma estadia que já terminou ("Adicionar
    // hóspede" com "Já saiu da casa" marcado). Sem quarto: ela não ocupa vaga hoje.
    @Transactional
    public EstadiaHistoricoDto cadastrarHistorico(NovaEstadiaHistoricoDto dados, LocalDate hoje) {
        validarPeriodoEncerrado(dados.dataEntrada(), dados.dataSaida(), hoje);

        if (dados.pacienteId() != null) {
            if (hospedagem.existeEstadiaNoPeriodo(dados.pacienteId(), dados.dataEntrada(), dados.dataSaida()))
                throw new RegraNegocioException(
                    "Este paciente já tem uma estadia registrada nesse período.");
            // Mesma regra do atualizarHistorico: quem está hospedado agora precisa do tipo.
            if (dados.tipoTransplante() == null
                    && hospedagem.existsByPacienteIdAndDataSaidaIsNull(dados.pacienteId()))
                throw new RegraNegocioException(
                    "Este paciente está hospedado agora: o tipo de transplante é obrigatório.");
        }

        Paciente p = resolverPaciente(dados.pacienteId(), dados.paciente(), dados.tipoTransplante(),
            dados.cidade(), dados.uf(), dados.dataNascimento());
        Acompanhante a = resolverAcompanhante(p, dados.acompanhante(), dados.parentesco());
        var nova = hospedagem.save(new Hospedagem(p, a, null,
            dados.dataEntrada(), null, dados.dataSaida(), dados.situacaoClinica()));
        return EstadiaHistoricoDto.de(nova);
    }

    // DELETE /api/hospedes/historico/{id} — exclui uma estadia lançada por engano (ex.:
    // duplicada). Diferente da saída, aqui o registro some de verdade; por isso só
    // administrador (SecurityConfig) e só estadia encerrada: a em andamento tem a vaga no
    // quarto e aparece no Resumo, então primeiro se registra a saída.
    @Transactional
    public void excluirHistorico(UUID id) {
        Hospedagem h = hospedagem.findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Hospedagem não encontrada."));
        if (h.getDataSaida() == null)
            throw new RegraNegocioException(
                "Esta hospedagem está em andamento: registre a saída antes de excluir.");

        Paciente p = h.getPaciente();
        Acompanhante a = h.getAcompanhante();
        hospedagem.delete(h);
        // flush: manda o DELETE ao banco agora, para as contagens abaixo já não verem a
        // estadia excluída.
        hospedagem.flush();

        // Um lançamento errado costuma criar paciente/acompanhante novos (nome digitado
        // sem "Usar cadastro"). Sem nenhuma outra estadia, eles saem também; senão o
        // paciente duplicado continuaria aparecendo nas sugestões de "Já passou pela casa?".
        if (!hospedagem.existsByPacienteId(p.getId())) {
            acompanhante.deleteAll(acompanhante.findByPacienteId(p.getId()));
            paciente.delete(p);
        } else if (!hospedagem.existsByAcompanhanteId(a.getId())) {
            acompanhante.delete(a);
        }
    }

    // Paciente existente (pacienteId) com os dados atualizados, ou um paciente novo.
    private Paciente resolverPaciente(UUID pacienteId, String nome, TipoTransplante tipo, String cidade,
            String uf, LocalDate nascimento) {
        Paciente p = pacienteId == null
            ? new Paciente(nome, tipo, null, null)
            : paciente.findById(pacienteId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Paciente não encontrado."));
        preencherPaciente(p, nome, tipo, cidade, uf, nascimento);
        return paciente.save(p);
    }

    private static void preencherPaciente(Paciente p, String nome, TipoTransplante tipo, String cidade,
            String uf, LocalDate nascimento) {
        p.setNome(nome.trim());
        p.setTipoTransplante(tipo);
        p.setCidadeOrigem(vazioParaNull(cidade));
        p.setUf(vazioParaNull(uf));
        p.setDataNascimento(nascimento);
    }

    // Quem volta à casa costuma vir com a mesma pessoa: se o paciente já tem um
    // acompanhante com esse nome (ignorando acentos e maiúsculas), reaproveita o registro.
    private Acompanhante resolverAcompanhante(Paciente p, String nome, String parentesco) {
        String chave = chaveNome(nome);
        for (Acompanhante a : acompanhante.findByPacienteId(p.getId())) {
            if (chaveNome(a.getNome()).equals(chave)) {
                // Só sobrescreve o parentesco se veio preenchido: não apaga o que já havia.
                if (vazioParaNull(parentesco) != null) a.setParentesco(parentesco.trim());
                return a;
            }
        }
        return acompanhante.save(new Acompanhante(nome.trim(), vazioParaNull(parentesco), p));
    }

    // Regras de uma estadia encerrada, usadas no check-out, no cadastro de estadia que já
    // terminou e na correção de datas do histórico: saída entre a entrada e hoje.
    // (O banco também recusa saída antes da entrada, pelo CHECK da V7.)
    private static void validarPeriodoEncerrado(LocalDate entrada, LocalDate saida, LocalDate hoje) {
        if (saida.isBefore(entrada))
            throw new RegraNegocioException("A saída não pode ser antes da entrada.");
        if (saida.isAfter(hoje))
            throw new RegraNegocioException("A data de saída não pode estar no futuro. Para quem "
                + "ainda está na casa, deixe \"Já saiu da casa\" desmarcado.");
    }

    private static String chaveNome(String nome) {
        return Nomes.chave(nome);
    }

    // Campo de texto opcional: em branco é o mesmo que não informado (null no banco),
    // senão as estatísticas contariam "" como uma cidade.
    private static String vazioParaNull(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    // Busca a hospedagem pelo id e garante que ela ainda está aberta (sem data de saída).
    // Não existe → 404; já encerrada → 422 (editar uma estadia antiga mudaria relatórios).
    private Hospedagem buscarEmAndamento(UUID id) {
        Hospedagem h = hospedagem.findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Hospedagem não encontrada."));
        if (h.getDataSaida() != null)
            throw new RegraNegocioException("Esta hospedagem já foi encerrada.");
        return h;
    }

    // Usado no cadastro e na troca de quarto: o quarto precisa existir e ter vaga
    // para mais uma hospedagem (paciente + acompanhante).
    private Quarto buscarQuartoComVaga(String numero) {
        // findByNumero devolve Optional<Quarto>: orElseThrow tira o Quarto de dentro ou
        // lança o erro de regra (vira 422 no TratadorDeErros) quando o número não existe.
        Quarto escolhido = quarto.findByNumero(numero)
            .orElseThrow(() -> new RegraNegocioException("Quarto " + numero + " não encontrado."));

        // Vagas já comprometidas no quarto: toda hospedagem sem data de saída, inclusive
        // as com entrada futura (a vaga já está reservada).
        long vagasOcupadas = hospedagem.countByQuartoIdAndDataSaidaIsNull(escolhido.getId())
            * PESSOAS_POR_HOSPEDAGEM;
        if (vagasOcupadas + PESSOAS_POR_HOSPEDAGEM > escolhido.getCapacidade())
            throw new RegraNegocioException("O quarto " + escolhido.getNumero() + " não tem vagas livres.");
        return escolhido;
    }

    // Quantas hospedagens da lista estão em uma dada situação clínica (pré, pós, internado).
    private long contarPorSituacao(List<Hospedagem> hospedagens, SituacaoClinica situacao) {
        return hospedagens.stream().filter(h -> h.getSituacaoClinica() == situacao).count();
    }
}
