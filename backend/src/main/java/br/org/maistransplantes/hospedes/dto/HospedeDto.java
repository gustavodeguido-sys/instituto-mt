package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.hospedes.Hospedagem;
import br.org.maistransplantes.hospedes.enums.SituacaoClinica;
import br.org.maistransplantes.hospedes.enums.SituacaoHospede;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;

public record HospedeDto( UUID id,
    UUID pacienteId,
    String paciente,
    TipoTransplante tipoTransplante,
    // Origem e nascimento do paciente: o formulário de edição mostra e permite corrigir.
    String cidade,
    String uf,
    LocalDate dataNascimento,
    String acompanhante,
    String parentesco,
    String quarto,
    LocalDate dataEntrada,
    // Selo calculado para a tabela (pode ser "chegou-hoje" ou "saida-prevista")...
    SituacaoHospede situacao,
    // ...e a situação clínica gravada no banco, que o formulário de edição precisa
    // mostrar mesmo quando o selo está em "chegou hoje".
    SituacaoClinica situacaoClinica
) {
    public static HospedeDto de(Hospedagem h, LocalDate hoje) {
        var p = h.getPaciente();
        return new HospedeDto(h.getId(),
        p.getId(),
        p.getNome(),
        p.getTipoTransplante(),
        p.getCidadeOrigem(),
        p.getUf(),
        p.getDataNascimento(),
        h.getAcompanhante().getNome(),
        h.getAcompanhante().getParentesco(),
        h.getQuarto().getNumero(),
        h.getDataEntrada(),
        SituacaoHospede.calcular(h, hoje),
        h.getSituacaoClinica());
    }
    
}
