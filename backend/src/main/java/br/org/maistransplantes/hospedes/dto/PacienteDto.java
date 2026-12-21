package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.hospedes.Paciente;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;

// Paciente já cadastrado (GET /api/hospedes/pacientes): os formulários usam para sugerir
// o cadastro existente quando alguém volta à casa. Espelha PacienteCadastrado de
// frontend/src/types/hospedes.ts.
public record PacienteDto(
    UUID id,
    String nome,
    TipoTransplante tipoTransplante,
    String cidade,
    String uf,
    LocalDate dataNascimento,
    // Entrada da estadia mais recente (ajuda a reconhecer a pessoa na lista).
    LocalDate ultimaEntrada,
    // Tem hospedagem sem saída (está na casa ou com entrada agendada): não pode ganhar
    // um novo check-in.
    boolean hospedagemEmAberto
) {
    public static PacienteDto de(Paciente p, LocalDate ultimaEntrada, boolean hospedagemEmAberto) {
        return new PacienteDto(p.getId(), p.getNome(), p.getTipoTransplante(), p.getCidadeOrigem(),
            p.getUf(), p.getDataNascimento(), ultimaEntrada, hospedagemEmAberto);
    }
}
