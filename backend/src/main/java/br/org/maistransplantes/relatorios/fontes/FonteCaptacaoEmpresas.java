package br.org.maistransplantes.relatorios.fontes;

import java.time.LocalDate;

import br.org.maistransplantes.financeiro.LancamentoRepository;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

public class FonteCaptacaoEmpresas implements FonteRelatorio {
    private final LancamentoRepository repository;

    public FonteCaptacaoEmpresas(LancamentoRepository repository) {
        this.repository = repository;
    }

    @Override
    public CategoriaRelatorio categoria() {
        return CategoriaRelatorio.CAPTACAO_EMPRESAS;
    }

    @Override
    public TabelaRelatorio montar(LocalDate inicio, LocalDate fim)
    
}
