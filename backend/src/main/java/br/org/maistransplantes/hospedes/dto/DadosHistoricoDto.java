package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;

import br.org.maistransplantes.hospedes.Ufs;
import br.org.maistransplantes.hospedes.enums.SituacaoClinica;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Corpo do PUT /api/hospedes/historico/{id}: completa ou corrige os dados de uma
// estadia encerrada. Espelha DadosHistorico de frontend/src/types/hospedes.ts.
// Só o nome é obrigatório; o resto pode continuar "não informado" (null).
public record DadosHistoricoDto(
    @NotBlank @Size(max = 150) String paciente,
    // Opcional: null = "não informado".
    TipoTransplante tipoTransplante,
    @Size(max = 100) String cidade,

    @Pattern(regexp = Ufs.PADRAO, message = "UF inválida")
    String uf,

    @PastOrPresent(message = "A data de nascimento não pode estar no futuro")
    LocalDate dataNascimento,

    // Situação clínica DESTA estadia (os campos acima são do paciente).
    SituacaoClinica situacaoClinica,

    // Correção das datas desta estadia (ex.: saída registrada com a data errada).
    // null = mantém a data atual; assim uma versão antiga do front, que não envia estes
    // campos, continua funcionando sem apagar nada.
    LocalDate dataEntrada,
    LocalDate dataSaida
) {}
