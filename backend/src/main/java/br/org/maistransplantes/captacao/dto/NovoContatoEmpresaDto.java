package br.org.maistransplantes.captacao.dto;

import java.time.LocalDate;

import br.org.maistransplantes.captacao.enums.RespostaEmpresa;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record NovoContatoEmpresaDto(
    @Size(max = 150)
    @NotBlank String empresa,

    @Size(max = 150)
    String responsavel,

    @Size(max = 150)
    @Email String email,

    @Pattern(regexp = "\\d{10,11}", message = "deve ter 10 ou 11 dígitos, só números")
    String telefone,

    @NotNull
    LocalDate dataContato,

    @NotNull
    RespostaEmpresa resposta,

    String observacoes
    
) {
    
}
