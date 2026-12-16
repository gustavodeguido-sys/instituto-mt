package br.org.maistransplantes.hospedes;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.hospedes.dto.HospedeDto;
import br.org.maistransplantes.hospedes.dto.NovoHospedeDto;
import br.org.maistransplantes.hospedes.dto.ResumoHospedesDto;
import jakarta.validation.Valid;


import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;


@RestController 
@RequestMapping("/api/hospedes")
public class HospedeController {
    private final HospedeService service;
    public HospedeController(HospedeService service) {
        this.service = service;
    }

    @GetMapping 
    public List<HospedeDto> listar() {
        return service.listarHospedes(LocalDate.now());
    }

    @GetMapping("/resumo")
    public ResumoHospedesDto resumo() {
        return service.resumir(LocalDate.now());
    }

    @PostMapping 
    @ResponseStatus(HttpStatus.CREATED)
    public HospedeDto cadastrar(@Valid @RequestBody NovoHospedeDto dados) {
        return service.cadastrar(dados);
    }

    // Mesmo corpo do cadastro (NovoHospedeDto): o formulário de edição é o mesmo.
    @PutMapping("/{id}")
    public HospedeDto atualizar(@PathVariable UUID id, @Valid @RequestBody NovoHospedeDto dados) {
        return service.atualizar(id, dados);
    }

    // POST (e não DELETE): nada é apagado, a hospedagem só ganha data de saída e
    // continua no histórico. 204: deu certo e não há corpo para devolver.
    @PostMapping("/{id}/saida")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registrarSaida(@PathVariable UUID id) {
        service.registrarSaida(id, LocalDate.now());
    }


}
