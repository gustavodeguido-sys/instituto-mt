package br.org.maistransplantes.captacao;

import java.time.YearMonth;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.captacao.dto.ContatoEmpresaDto;
import br.org.maistransplantes.captacao.dto.NovoContatoEmpresaDto;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/captacao")
public class CaptacaoController {
    private final CaptacaoService service;
    public CaptacaoController(CaptacaoService service) {
        this.service = service;
    }

    @GetMapping
    public List<ContatoEmpresaDto> listar(@RequestParam YearMonth mes) {
        return service.listar(mes);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContatoEmpresaDto cadastrar(@Valid @RequestBody NovoContatoEmpresaDto dto) {
        return service.cadastrar(dto);
    }
}
