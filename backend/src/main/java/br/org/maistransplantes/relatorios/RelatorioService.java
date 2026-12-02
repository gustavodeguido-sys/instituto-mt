package br.org.maistransplantes.relatorios;

import java.nio.file.Path;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collector;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.relatorios.dto.CategoriaRelatorioDto;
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
    public List<CategoriaRelatorioDto> resumoCategorias(YearMonth mes) {
        LocalDate inicio = mes.atDay(1);
        LocalDate fim = mes.atEndOfMonth();
        List<ArquivoRelatorio> resumoMes = repository.buscarDoPeriodo(inicio, fim);
        var totaisCategoria = resumoMes.stream()
                        .collect(Collectors.groupingBy(ArquivoRelatorio::getCategoria));

        return Arrays.stream(CategoriaRelatorio.values())
                .map()

        
    }
    
}
