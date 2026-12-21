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

// Corpo do POST /api/hospedes (cadastro) e do PUT /api/hospedes/{id} (edição).
// Espelha NovoHospede de frontend/src/types/hospedes.ts.
public record NovoHospedeDto(
    // Paciente que já passou pela casa: reaproveita o cadastro dele (e os dados abaixo
    // o atualizam). null = paciente novo. Ignorado na edição (o paciente não muda).
    UUID pacienteId,

    @Size(max = 150)
    @NotBlank String paciente,

    // Obrigatório para quem está na casa (a lista de hospedados mostra o tipo).
    @NotNull TipoTransplante tipoTransplante,

    // Origem e nascimento: opcionais, mas alimentam as estatísticas.
    @Size(max = 100) String cidade,
    @Pattern(regexp = Ufs.PADRAO, message = "UF inválida") String uf,
    @PastOrPresent(message = "A data de nascimento não pode estar no futuro") LocalDate dataNascimento,

    @Size(max = 150)
    @NotBlank String acompanhante,

    @Size(max = 40)
    String parentesco,

    @Size(max = 10)
    @NotBlank String quarto,
    @NotNull LocalDate dataEntrada,
    @NotNull SituacaoClinica situacao
) {}
