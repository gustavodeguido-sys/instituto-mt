package br.org.maistransplantes.relatorios;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;
import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;
import br.org.maistransplantes.relatorios.exportacao.Exportador;
import br.org.maistransplantes.relatorios.fontes.FonteRelatorio;

@Service 
public class RelatorioService {
    private final ArquivoRelatorioRepository repository;
    private final Map<CategoriaRelatorio, FonteRelatorio> fontes;
    private final Map<FormatoRelatorio, Exportador> exportadores; 
    private final Path pasta;

    public RelatorioService(ArquivoRelatorioRepository repository, 
                            List<FonteRelatorio> fontes, 
                            List<Exportador> exportadores,
                            @Value("${relatorios.pasta}") String pasta
    ) {
        this.repository = repository;
        this.fontes = fontes.stream()
            .collect(Collectors.toMap(FonteRelatorio::categoria, fonte -> fonte));
            this.exportadores = exportadores.stream()
            .collect(Collectors.toMap(Exportador::formato, exportador -> exportador));
            this.pasta = Path.of(pasta);
    }

    @Transactional(readOnly = true)
    public 
    
}
