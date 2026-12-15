package br.org.maistransplantes.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.org.maistransplantes.auth.dto.LoginDto;
import br.org.maistransplantes.auth.dto.TokenDto;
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
}
