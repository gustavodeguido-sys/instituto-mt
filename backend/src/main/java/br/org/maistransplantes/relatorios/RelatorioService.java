package br.org.maistransplantes.relatorios;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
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

import br.org.maistransplantes.common.RecursoNaoEncontradoException;
import br.org.maistransplantes.common.RegraNegocioException;
import br.org.maistransplantes.relatorios.dto.ArquivoRelatorioDto;
import br.org.maistransplantes.relatorios.dto.CategoriaRelatorioDto;
import br.org.maistransplantes.relatorios.dto.DownloadRelatorio;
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
    private static final DateTimeFormatter FMT_DATA = DateTimeFormatter.ofPattern("dd-MM-yyyy");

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
        
        String nomeDisco = UUID.randomUUID() + "." + dados.formato().extensao();
        Path arquivo = pasta.resolve(nomeDisco);
        String nomeArquivo = String.format("%s - %s a %s",
        dados.categoria().toKebabCase(), dados.periodoInicio().format(FMT_DATA), dados.periodoFim().format(FMT_DATA) );

        try {
            Files.createDirectories(pasta);
            Files.write(arquivo, bytes);
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível salvar o relatório ", e);
        }
        
        int tamanhoKb = (int) Math.ceil(bytes.length / 1024.0);

        ArquivoRelatorio relatorio = new ArquivoRelatorio(
            nomeArquivo,
            dados.categoria(),
            dados.formato(),
            tamanhoKb,
            dados.periodoInicio(),
            dados.periodoFim(),
            geradoPor,
            nomeDisco
        );

        try {
            ArquivoRelatorio salvo = repository.saveAndFlush(relatorio);
            return ArquivoRelatorioDto.de(salvo); 
        } catch (RuntimeException e) {
            try {
                Files.deleteIfExists(arquivo);
            } catch (IOException ignorada) {
                
            }
            throw e;
        }


    }

    // readOnly: só consulta o banco; o arquivo em si é lido do disco.
    @Transactional(readOnly = true)
    public DownloadRelatorio baixar(UUID id) {
        // findById devolve Optional: orElseThrow transforma "não achou" em 404
        // (via TratadorDeErros) sem precisar de if/null.
        ArquivoRelatorio relatorio = repository.findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Relatório não encontrado."));

        // "caminho" guarda só o nome gerado (UUID.extensão), nunca um caminho
        // vindo do usuário, então resolver dentro da pasta é seguro.
        Path arquivo = pasta.resolve(relatorio.getCaminho());

        byte[] bytes;
        try {
            bytes = Files.readAllBytes(arquivo);
        } catch (NoSuchFileException e) {
            // O registro existe no banco, mas o arquivo sumiu da pasta
            // (apagado à mão, pasta trocada…): para quem pediu, também é 404.
            throw new RecursoNaoEncontradoException("O arquivo deste relatório não está mais disponível.");
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível ler o relatório.", e);
        }

        FormatoRelatorio formato = relatorio.getFormato();
        String nomeArquivo = relatorio.getNome() + "." + formato.extensao();
        return new DownloadRelatorio(nomeArquivo, formato.tipoMime(), bytes);
    }
}
