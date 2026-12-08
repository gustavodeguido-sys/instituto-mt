package br.org.maistransplantes.relatorios;

import jakarta.validation.Valid;

import java.nio.charset.StandardCharsets;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.relatorios.dto.ArquivoRelatorioDto;
import br.org.maistransplantes.relatorios.dto.CategoriaRelatorioDto;
import br.org.maistransplantes.relatorios.dto.DownloadRelatorio;
import br.org.maistransplantes.relatorios.dto.NovoRelatorioDto;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

@RestController 
@RequestMapping("/api/relatorios")
public class RelatorioController {
    private static final String USUARIO_PROVISORIO = "Sistema";
    private final RelatorioService service;
    public RelatorioController(RelatorioService service) {
        this.service = service;
    }

    @GetMapping("/categorias") 
    public List<CategoriaRelatorioDto> resumoCategorias(@RequestParam YearMonth mes) {
         return service.resumoCategorias(mes);
    }

    @GetMapping(params = "limite")
    public List<ArquivoRelatorioDto> recentes(@RequestParam int limite) {
        return service.recentes(limite);
    }

    @GetMapping(params = "mes")
    public List<ArquivoRelatorioDto> listar(@RequestParam YearMonth mes, 
        @RequestParam(required = false) CategoriaRelatorio categoria
    ) {
        return service.listar(mes, categoria);
    }

    @PostMapping 
    @ResponseStatus(HttpStatus.CREATED)
    public ArquivoRelatorioDto gerar(@Valid @RequestBody NovoRelatorioDto dados) {
        return service.gerar(dados, USUARIO_PROVISORIO);
    }

    // A rota precisa ter o {id} para o @PathVariable achar o valor, e bater com a
    // url que o ArquivoRelatorioDto monta ("/api/relatorios/{id}/download").
    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> baixar(@PathVariable UUID id) {
        DownloadRelatorio download = service.baixar(id);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(download.tipoMime()));

        headers.setContentDisposition(ContentDisposition.attachment()
        .filename(download.nomeArquivo(), StandardCharsets.UTF_8).build());

        return ResponseEntity.ok().headers(headers).body(download.bytes());
    } 

}
