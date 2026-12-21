package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import br.org.maistransplantes.hospedes.Hospedagem;
import br.org.maistransplantes.hospedes.enums.SituacaoClinica;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;

// Uma linha da aba "Histórico": estadia já encerrada, com os dados do paciente que as
// estatísticas usam (origem, nascimento, tipo de transplante). Espelha EstadiaHistorico
// de frontend/src/types/hospedes.ts.
// Vários campos podem vir null: o histórico importado da planilha não tinha essas
// informações, e elas são completadas aos poucos pela própria tela.
public record EstadiaHistoricoDto(
    UUID id,
    // Os dados do paciente valem para todas as estadias dele: o front usa o id para
    // avisar isso e para contar pacientes distintos.
    UUID pacienteId,
    String paciente,
    TipoTransplante tipoTransplante,
    String cidade,
    String uf,
    LocalDate dataNascimento,
    String acompanhante,
    String quarto,
    LocalDate dataEntrada,
    LocalDate dataSaida,
    // Dias entre entrada e saída (mesma conta da coluna "Nº dias" da planilha).
    long dias,
    SituacaoClinica situacaoClinica
) {
    public static EstadiaHistoricoDto de(Hospedagem h) {
        var p = h.getPaciente();
        return new EstadiaHistoricoDto(
            h.getId(),
            p.getId(),
            p.getNome(),
            p.getTipoTransplante(),
            p.getCidadeOrigem(),
            p.getUf(),
            p.getDataNascimento(),
            h.getAcompanhante().getNome(),
            // Estadias importadas da planilha não têm quarto.
            h.getQuarto() != null ? h.getQuarto().getNumero() : null,
            h.getDataEntrada(),
            h.getDataSaida(),
            ChronoUnit.DAYS.between(h.getDataEntrada(), h.getDataSaida()),
            h.getSituacaoClinica());
    }
}
