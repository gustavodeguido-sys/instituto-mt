package br.org.maistransplantes.relatorios;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

public interface ArquivoRelatorioRepository extends JpaRepository<ArquivoRelatorio, UUID> {

    List<ArquivoRelatorio> findByOrderByCriadoEmDesc(Limit limite);

    @Query("""
            SELECT a FROM ArquivoRelatorio a
            WHERE a.periodoInicio <= :fim
             AND  a.periodoFim >= :inicio
             ORDER BY a.criadoEm DESC
             """)
    List<ArquivoRelatorio> buscarDoPeriodo(@Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);

    @Query("""
            SELECT a FROM ArquivoRelatorio a 
            WHERE a.periodoInicio <= :fim
            AND a.periodoFim >= :inicio
            AND a.categoria = :categoria
            ORDER BY a.criadoEm DESC
            """)
    List<ArquivoRelatorio> buscarDoPeriodo(@Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim, @Param("categoria") CategoriaRelatorio categoria);

    

    
}
