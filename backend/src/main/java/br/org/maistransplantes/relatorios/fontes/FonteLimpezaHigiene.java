package br.org.maistransplantes.relatorios.fontes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Component;

import br.org.maistransplantes.financeiro.LancamentoRepository;
import br.org.maistransplantes.financeiro.enums.CategoriaDespesa;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

@Component
public class FonteLimpezaHigiene implements FonteRelatorio {
    private final LancamentoRepository repository;

    public FonteLimpezaHigiene(LancamentoRepository repository) {
        this.repository = repository;
    }

    @Override
    public CategoriaRelatorio categoria() {
        return CategoriaRelatorio.LIMPEZA_HIGIENE;
    }

    @Override 
    public TabelaRelatorio montar(LocalDate inicio, LocalDate fim) {
        List<List<Object>> linhas = repository
        .findByCategoriaInAndDataBetweenOrderByDataAsc(List.of(CategoriaDespesa.LIMPEZA), inicio, fim)
        .stream().map(l -> List.<Object>of(
            l.getData(),
            l.getDescricao(),
            BigDecimal.valueOf(l.getValorCentavos(), 2),
            l.getObservacoes() != null ? l.getObservacoes() : ""
        )).toList();

        return new TabelaRelatorio("Limpeza e higiene", 
            List.of("Data", "Descrição", "Valor (R$)", "Observações"), linhas
        );
    }
}
