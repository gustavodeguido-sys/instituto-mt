package br.org.maistransplantes.usuarios;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.usuarios.dto.DadosUsuarioDto;
import br.org.maistransplantes.usuarios.dto.NovoUsuarioDto;
import br.org.maistransplantes.usuarios.dto.SenhaProvisoriaDto;
import br.org.maistransplantes.usuarios.dto.UsuarioDto;
import jakarta.validation.Valid;

// Só administradores chegam aqui: a regra fica no SecurityConfig ("/api/usuarios/**").
// O @AuthenticationPrincipal entrega o JWT de quem chamou; o service usa o id dele
// para impedir que o administrador desative ou rebaixe a si mesmo.
@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {
    private final UsuarioService service;
    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @GetMapping
    public List<UsuarioDto> listar() {
        return service.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioDto cadastrar(@Valid @RequestBody NovoUsuarioDto dados) {
        return service.cadastrar(dados);
    }

    @PutMapping("/{id}")
    public UsuarioDto atualizar(@PathVariable UUID id, @Valid @RequestBody DadosUsuarioDto dados,
            @AuthenticationPrincipal Jwt jwt) {
        return service.atualizar(id, dados, idDe(jwt));
    }

    // POST (e não DELETE), como no check-out de hóspedes: nada é apagado.
    @PostMapping("/{id}/desativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desativar(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        service.desativar(id, idDe(jwt));
    }

    @PostMapping("/{id}/reativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reativar(@PathVariable UUID id) {
        service.reativar(id);
    }

    @PostMapping("/{id}/redefinir-senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void redefinirSenha(@PathVariable UUID id, @Valid @RequestBody SenhaProvisoriaDto dados,
            @AuthenticationPrincipal Jwt jwt) {
        service.redefinirSenha(id, dados.senhaProvisoria(), idDe(jwt));
    }

    private static UUID idDe(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
