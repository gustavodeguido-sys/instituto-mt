package br.org.maistransplantes.hospedes;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HospedagemRepository extends JpaRepository<Hospedagem, UUID> {
    @EntityGraph(attributePaths = {"paciente", "acompanhante", "quarto"}) 
    List<Hospedagem> findByDataSaidaIsNullAndDataEntradaLessThanEqualOrderByDataEntradaAsc(LocalDate hoje);

    @EntityGraph(attributePaths = {"paciente", "quarto"})
    List<Hospedagem> findByDataSaidaIsNullAndDataEntradaAfterOrderByDataEntradaAsc(LocalDate hoje);

    boolean existsByPacienteIdAndDataSaidaIsNull(UUID pacienteId);
    long countByQuartoIdAndDataSaidaIsNull(Long quartoId);

    @EntityGraph(attributePaths = {"paciente", "acompanhante", "quarto"})
    @Query("""
        SELECT h FROM Hospedagem h
        WHERE h.dataEntrada <= :fim
          AND (h.dataSaida IS NULL OR h.dataSaida >= :inicio)
        ORDER BY h.dataEntrada
        """)
    // Os nomes do @Param precisam bater com os :parametros da query (:inicio e :fim).
    List<Hospedagem> buscarEstadiasDoPeriodo(@Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);

}
