package br.org.maistransplantes.relatorios.fontes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Component;

import br.org.maistransplantes.financeiro.LancamentoRepository;
import br.org.maistransplantes.financeiro.enums.CategoriaDespesa;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

@Component
public class FonteCompras implements FonteRelatorio {
    private final LancamentoRepository repository;

    public FonteCompras(LancamentoRepository repository) {
        this.repository = repository;
    }

    @Override
    public CategoriaRelatorio categoria() {
        return CategoriaRelatorio.COMPRAS;
    }

    private static final List<CategoriaDespesa> CATEGORIA_COMPRAS = 
        List.of(CategoriaDespesa.ALIMENTACAO, CategoriaDespesa.LIMPEZA, CategoriaDespesa.MANUTENCAO); 

    @Override
    public TabelaRelatorio montar(LocalDate inicio, LocalDate fim) {
        List<List<Object>> linhas = repository.findByCategoriaInAndDataBetweenOrderByDataAsc(
            CATEGORIA_COMPRAS, inicio, fim)
            .stream()
            .map(l -> List.<Object>of(
                l.getData(),
                l.getDescricao(),
                l.getCategoria().toKebabCase(),
                BigDecimal.valueOf(l.getValorCentavos(), 2),
                l.getObservacoes() != null ? l.getObservacoes() : ""
            )).toList();

            return new TabelaRelatorio("Compras da casa",
                List.of("Data", "Descrição", "Categoria", "Valor (R$)", "Observações"), linhas
            );
        
    }
}
