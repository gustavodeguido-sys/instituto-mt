package br.org.maistransplantes.hospedes;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.hospedes.dto.DadosHistoricoDto;
import br.org.maistransplantes.hospedes.dto.EstadiaHistoricoDto;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto;
import br.org.maistransplantes.hospedes.dto.HospedeDto;
import br.org.maistransplantes.hospedes.dto.NovaEstadiaHistoricoDto;
import br.org.maistransplantes.hospedes.dto.NovoHospedeDto;
import br.org.maistransplantes.hospedes.dto.PacienteDto;
import br.org.maistransplantes.hospedes.dto.RegistrarSaidaDto;
import br.org.maistransplantes.hospedes.dto.ResumoHospedesDto;
import jakarta.validation.Valid;


import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;


@RestController 
@RequestMapping("/api/hospedes")
public class HospedeController {
    private final HospedeService service;
    private final EstatisticasHospedesService estatisticas;

    public HospedeController(HospedeService service, EstatisticasHospedesService estatisticas) {
        this.service = service;
        this.estatisticas = estatisticas;
    }

    // Aba "Estatísticas". inicio/fim no formato AAAA-MM, opcionais (sem eles: da primeira
    // estadia até o mês atual). O Spring converte "2026-01" em YearMonth sozinho.
    @GetMapping("/estatisticas")
    public EstatisticasHospedesDto estatisticas(
            @RequestParam(required = false) YearMonth inicio,
            @RequestParam(required = false) YearMonth fim) {
        return estatisticas.calcular(inicio, fim, LocalDate.now());
    }

    @GetMapping 
    public List<HospedeDto> listar() {
        return service.listarHospedes(LocalDate.now());
    }

    @GetMapping("/resumo")
    public ResumoHospedesDto resumo() {
        return service.resumir(LocalDate.now());
    }

    // Aba "Histórico": estadias encerradas.
    @GetMapping("/historico")
    public List<EstadiaHistoricoDto> historico() {
        return service.listarHistorico();
    }

    // Registra uma estadia que já terminou (entrada e saída no passado).
    @PostMapping("/historico")
    @ResponseStatus(HttpStatus.CREATED)
    public EstadiaHistoricoDto cadastrarHistorico(@Valid @RequestBody NovaEstadiaHistoricoDto dados) {
        return service.cadastrarHistorico(dados, LocalDate.now());
    }

    // Pacientes já cadastrados, para os formulários sugerirem quem volta à casa.
    @GetMapping("/pacientes")
    public List<PacienteDto> pacientes() {
        return service.listarPacientes();
    }

    // Completa os dados de uma estadia encerrada (nascimento, origem, tipo, situação) e
    // corrige as datas, se vierem.
    @PutMapping("/historico/{id}")
    public EstadiaHistoricoDto atualizarHistorico(@PathVariable UUID id,
            @Valid @RequestBody DadosHistoricoDto dados) {
        return service.atualizarHistorico(id, dados, LocalDate.now());
    }

    // Exclui uma estadia encerrada lançada por engano. Só ADMIN (regra no SecurityConfig).
    @DeleteMapping("/historico/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirHistorico(@PathVariable UUID id) {
        service.excluirHistorico(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HospedeDto cadastrar(@Valid @RequestBody NovoHospedeDto dados) {
        return service.cadastrar(dados);
    }

    // Mesmo corpo do cadastro (NovoHospedeDto): o formulário de edição é o mesmo.
    @PutMapping("/{id}")
    public HospedeDto atualizar(@PathVariable UUID id, @Valid @RequestBody NovoHospedeDto dados) {
        return service.atualizar(id, dados);
    }

    // POST (e não DELETE): nada é apagado, a hospedagem só ganha data de saída e
    // continua no histórico. 204: deu certo e não há corpo para devolver.
    // Corpo opcional (required = false): sem ele, ou sem dataSaida, a saída é hoje.
    // Assim uma versão antiga do front, que manda o POST vazio, continua funcionando.
    @PostMapping("/{id}/saida")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registrarSaida(@PathVariable UUID id,
            @RequestBody(required = false) RegistrarSaidaDto dados) {
        service.registrarSaida(id, dados == null ? null : dados.dataSaida(), LocalDate.now());
    }


}
