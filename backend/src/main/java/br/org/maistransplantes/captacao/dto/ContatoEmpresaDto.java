package br.org.maistransplantes.captacao.dto;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.captacao.ContatoEmpresa;
import br.org.maistransplantes.captacao.enums.RespostaEmpresa;

public record ContatoEmpresaDto(
    UUID id,
    String empresa,
    String responsavel,
    String email,
    String telefone,
    LocalDate dataContato,
    RespostaEmpresa resposta,
    String observacoes
) {
    public static ContatoEmpresaDto de(ContatoEmpresa c) {
        return new ContatoEmpresaDto(c.getId(), c.getEmpresa(),
         c.getResponsavel(), c.getEmail(), c.getTelefone(), 
         c.getDataContato(), c.getResposta(), c.getObservacoes());
    }
}
