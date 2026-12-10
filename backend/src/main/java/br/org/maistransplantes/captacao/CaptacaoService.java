package br.org.maistransplantes.captacao;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.captacao.dto.ContatoEmpresaDto;



@Service
public class CaptacaoService {
    private final ContatoEmpresaRepository repository;

    public CaptacaoService(ContatoEmpresaRepository c) {
        this.repository = c;
    }

    @Transactional
    public ContatoEmpresaDto listar(YearMonth mes) {
        LocalDate inicio = mes.atDay(1);
        LocalDate fim = mes.atEndOfMonth();

        List<ContatoEmpresa> listarEmpresa = repository.findByDataContatoBetweenOrderByDataContatoAsc(inicio, fim)
        
    }
}
