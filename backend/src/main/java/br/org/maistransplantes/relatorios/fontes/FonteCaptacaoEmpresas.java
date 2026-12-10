package br.org.maistransplantes.relatorios.fontes;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Component;

import br.org.maistransplantes.captacao.ContatoEmpresaRepository;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

@Component
public class FonteCaptacaoEmpresas implements FonteRelatorio {
    private final ContatoEmpresaRepository repository;

    public FonteCaptacaoEmpresas(ContatoEmpresaRepository repository) {
        this.repository = repository;
    }

    @Override
    public CategoriaRelatorio categoria() {
        return CategoriaRelatorio.CAPTACAO_EMPRESAS;
    }

    @Override
    public TabelaRelatorio montar(LocalDate inicio, LocalDate fim) {
        List<List<Object>> linhas = repository.findByDataContatoBetweenOrderByDataContatoAsc(inicio, fim)
        .stream().map(c -> List.<Object>of(
            c.getDataContato(),
            c.getEmpresa(),
            c.getResponsavel() != null ? c.getResponsavel() : "",
            c.getEmail() != null ? c.getEmail() : "",
            c.getTelefone() != null ? c.getTelefone() : "",
            c.getResposta().toKebabCase(),
            c.getObservacoes() != null ? c.getObservacoes() : ""
        )).toList();

        return new TabelaRelatorio("Captação de empresas",
            List.of("Data de contato", "Empresa", "Responsável", "Email", "Telefone", "Resposta", "Observações"), linhas
        );
    }
    
}
