package br.org.maistransplantes.captacao;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ContatoEmpresaRepository extends JpaRepository<ContatoEmpresa, UUID> {
    List<ContatoEmpresa> findByDataContatoBetweenOrderByDataContatoAsc(LocalDate inicio, LocalDate fim);
    
}
