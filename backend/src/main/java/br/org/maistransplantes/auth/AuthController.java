package br.org.maistransplantes.auth;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.auth.dto.LoginDto;
import br.org.maistransplantes.auth.dto.TokenDto;
import br.org.maistransplantes.auth.dto.TrocaSenhaDto;
import jakarta.validation.Valid;


@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;
    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    @ResponseStatus(HttpStatus.OK)
    public TokenDto login(@Valid @RequestBody LoginDto dto) {
        return service.login(dto);
    }

    // @AuthenticationPrincipal: o Spring entrega o JWT já validado de quem chamou.
    // O id vem do "subject" do token, e não do corpo: assim ninguém troca a senha
    // de outra pessoa mandando um id diferente.
    @PostMapping("/trocar-senha")
    public TokenDto trocarSenha(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody TrocaSenhaDto dto) {
        return service.trocarSenha(UUID.fromString(jwt.getSubject()), dto);
    }
}
