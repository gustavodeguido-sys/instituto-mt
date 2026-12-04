package br.org.maistransplantes.relatorios;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.common.RegraNegocioException;
import br.org.maistransplantes.relatorios.dto.ArquivoRelatorioDto;
import br.org.maistransplantes.relatorios.dto.CategoriaRelatorioDto;
import br.org.maistransplantes.relatorios.dto.NovoRelatorioDto;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;
import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;
import br.org.maistransplantes.relatorios.exportacao.Exportador;
import br.org.maistransplantes.relatorios.fontes.FonteRelatorio;
import br.org.maistransplantes.relatorios.fontes.TabelaRelatorio;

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
        Map<CategoriaRelatorio, List<ArquivoRelatorio>> porCategoria = resumoMes.stream()
                        .collect(Collectors.groupingBy(ArquivoRelatorio::getCategoria));

        return Arrays.stream(CategoriaRelatorio.values())
                .map(categoria -> {
                    List<ArquivoRelatorio> arquivos = porCategoria.getOrDefault(categoria, List.of());
                    LocalDate atualizadoEm = arquivos.stream()
                                .map(ArquivoRelatorio::getCriadoEm)
                                .max(Comparator.naturalOrder())
                                .map(LocalDateTime::toLocalDate)
                                .orElse(null);

                    return new CategoriaRelatorioDto(categoria, arquivos.size(), atualizadoEm, null);
                }
                ).toList();        
    }

    @Transactional(readOnly = true)
    public List<ArquivoRelatorioDto> recentes(int limite) {
        List<ArquivoRelatorio> buscarRecentes = repository.findByOrderByCriadoEmDesc(Limit.of(limite));
        return buscarRecentes.stream().map(ArquivoRelatorioDto::de).toList();
    }

    @Transactional(readOnly = true)
    public List<ArquivoRelatorioDto> listar(YearMonth mes, CategoriaRelatorio categoria) {
        LocalDate inicio = mes.atDay(1);
        LocalDate fim = mes.atEndOfMonth();

        List<ArquivoRelatorio> arquivos;
        
        if(categoria == null) {
           arquivos = repository.buscarDoPeriodo(inicio, fim);
        } else {
           arquivos = repository.buscarDoPeriodo(inicio, fim, categoria);
        }
        return arquivos.stream().map(ArquivoRelatorioDto::de).toList();
    }
    
    @Transactional 
    public ArquivoRelatorioDto gerar(NovoRelatorioDto dados, String geradoPor) {
        var periodoValido = !dados.periodoFim().isBefore(dados.periodoInicio());

        if(!periodoValido) {
            throw new RegraNegocioException("A data de fim não pode vir antes da data de início.");
        }

        var fonteEscolhida = fontes.get(dados.categoria());
        var exportador = exportadores.get(dados.formato());

        if(exportador == null) {
            throw new RegraNegocioException("Formato " + dados.formato() + " ainda não disponível.");
        }
        
        if(fonteEscolhida == null) {
            throw new RegraNegocioException("Categoria sem fonte disponível.");
        }

        TabelaRelatorio tabela = fonteEscolhida.montar(dados.periodoInicio(), dados.periodoFim());
        byte[] bytes = exportador.exportar(tabela);

        DateTimeFormatter fmtData = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        DateTimeFormatter fmtTimeStamp = DateTimeFormatter.ofPattern("ddMMyyyy_HHmmss");
        String timeStamp = LocalDateTime.now().format(fmtTimeStamp);
        
        String nomeDisco = UUID.randomUUID() + "." + dados.formato().extensao();

        String nomeArquivo = String.format(dados.categoria().toString(), dados.periodoInicio(), dados.periodoFim(),
                                            timeStamp);

        try {
            Files.createDirectories(pasta);
            Files.write(arquivo, bytes);
        }


    }
}
