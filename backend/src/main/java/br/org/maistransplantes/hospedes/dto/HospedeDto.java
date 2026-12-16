package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.hospedes.Hospedagem;
import br.org.maistransplantes.hospedes.enums.SituacaoClinica;
import br.org.maistransplantes.hospedes.enums.SituacaoHospede;

public record HospedeDto( UUID id,
    String paciente,
    String tipoTransplante,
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
        return new HospedeDto(h.getId(),
        h.getPaciente().getNome(),
        h.getPaciente().getTipoTransplante(),
        h.getAcompanhante().getNome(),
        h.getAcompanhante().getParentesco(),
        h.getQuarto().getNumero(),
        h.getDataEntrada(),
        SituacaoHospede.calcular(h, hoje),
        h.getSituacaoClinica());
    }
    
}
