package br.org.maistransplantes.hospedes;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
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

    // Aba "Histórico": estadias encerradas, da saída mais recente para a mais antiga.
    // O quarto é opcional nelas (histórico da planilha): com o @ManyToOne opcional, o
    // EntityGraph usa LEFT JOIN e as estadias sem quarto também vêm.
    @EntityGraph(attributePaths = {"paciente", "acompanhante", "quarto"})
    List<Hospedagem> findByDataSaidaIsNotNullOrderByDataSaidaDescDataEntradaDesc();

    // Primeira estadia registrada: início do período "desde o começo" das estatísticas.
    Optional<Hospedagem> findFirstByOrderByDataEntradaAsc();

    boolean existsByPacienteIdAndDataSaidaIsNull(UUID pacienteId);

    // Usados ao excluir uma estadia: o paciente/acompanhante ainda aparece em outra?
    boolean existsByPacienteId(UUID pacienteId);
    boolean existsByAcompanhanteId(UUID acompanhanteId);

    // O paciente já tem alguma estadia que encosta no período [inicio, fim]? Evita
    // registrar a mesma estadia duas vezes no histórico. Estadia sem saída conta como
    // aberta até hoje e além.
    @Query("""
        SELECT count(h) > 0 FROM Hospedagem h
        WHERE h.paciente.id = :pacienteId
          AND h.dataEntrada <= :fim
          AND (h.dataSaida IS NULL OR h.dataSaida >= :inicio)
        """)
    boolean existeEstadiaNoPeriodo(@Param("pacienteId") UUID pacienteId,
            @Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);

    // Mesma conta, sem olhar a própria estadia: usada ao corrigir as datas dela.
    @Query("""
        SELECT count(h) > 0 FROM Hospedagem h
        WHERE h.paciente.id = :pacienteId
          AND h.id <> :ignorar
          AND h.dataEntrada <= :fim
          AND (h.dataSaida IS NULL OR h.dataSaida >= :inicio)
        """)
    boolean existeOutraEstadiaNoPeriodo(@Param("pacienteId") UUID pacienteId,
            @Param("ignorar") UUID ignorar,
            @Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);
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
