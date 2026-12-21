package br.org.maistransplantes.hospedes.dto;

import java.time.YearMonth;
import java.util.List;

import br.org.maistransplantes.hospedes.enums.TipoTransplante;

// Resposta do GET /api/hospedes/estatisticas (aba "Estatísticas"). Espelha
// EstatisticasHospedes de frontend/src/types/hospedes.ts.
// Contagens de origem, idade e tipo são de PACIENTES distintos (quem voltou várias vezes
// conta uma vez); tempo de hospedagem e entradas são de ESTADIAS.
public record EstatisticasHospedesDto(
    // Período efetivamente usado (o pedido, ou da primeira estadia até o mês atual).
    YearMonth inicio,
    YearMonth fim,

    long estadias,
    long estadiasEncerradas,
    long estadiasEmAndamento,
    long pacientes,

    // Tempo de hospedagem, em dias, só das estadias encerradas (as em andamento ainda
    // não têm duração). null = nenhuma estadia encerrada no período.
    Double mediaDias,
    Double medianaDias,

    // Idade na entrada da estadia mais recente do período. null = ninguém com nascimento.
    Double idadeMedia,
    long pacientesComIdade,

    List<PorMes> porMes,
    List<PorUf> porUf,
    List<PorCidade> porCidade,
    long pacientesSemOrigem,
    List<PorFaixa> porFaixaEtaria,
    List<PorTipo> porTipoTransplante,
    long pacientesSemTipo
) {
    // pacientes = hospedados em algum dia do mês; entradas = estadias que começaram nele.
    public record PorMes(YearMonth mes, long pacientes, long entradas) {}
    public record PorUf(String uf, long pacientes) {}
    public record PorCidade(String cidade, String uf, long pacientes) {}
    public record PorFaixa(String faixa, long pacientes) {}
    public record PorTipo(TipoTransplante tipo, long pacientes) {}
}
