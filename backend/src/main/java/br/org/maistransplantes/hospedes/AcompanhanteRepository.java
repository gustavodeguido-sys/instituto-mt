package br.org.maistransplantes.hospedes;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AcompanhanteRepository extends JpaRepository<Acompanhante, UUID>{

    // Acompanhantes já registrados de um paciente: quem volta à casa costuma vir com a
    // mesma pessoa, e o cadastro reaproveita o registro em vez de duplicar.
    List<Acompanhante> findByPacienteId(UUID pacienteId);
}
