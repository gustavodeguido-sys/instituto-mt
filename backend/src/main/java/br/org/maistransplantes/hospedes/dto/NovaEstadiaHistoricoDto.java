package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.hospedes.Ufs;
import br.org.maistransplantes.hospedes.enums.SituacaoClinica;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Corpo do POST /api/hospedes/historico: registra uma estadia que JÁ TERMINOU (entrada e
// saída no passado), por exemplo uma que faltou na planilha. Sem quarto: ela não ocupa
// vaga. Espelha NovaEstadiaHistorico de frontend/src/types/hospedes.ts.
public record NovaEstadiaHistoricoDto(
    // Paciente que já tem cadastro (null = paciente novo).
    UUID pacienteId,
    @NotBlank @Size(max = 150) String paciente,
    TipoTransplante tipoTransplante,
    @Size(max = 100) String cidade,
    @Pattern(regexp = Ufs.PADRAO, message = "UF inválida") String uf,
    @PastOrPresent(message = "A data de nascimento não pode estar no futuro") LocalDate dataNascimento,

    @NotBlank @Size(max = 150) String acompanhante,
    @Size(max = 40) String parentesco,

    @NotNull LocalDate dataEntrada,
    @NotNull LocalDate dataSaida,
    SituacaoClinica situacaoClinica
) {}
