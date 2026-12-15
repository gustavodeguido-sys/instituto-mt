package br.org.maistransplantes.auth;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.auth.dto.LoginDto;
import br.org.maistransplantes.auth.dto.TokenDto;
import br.org.maistransplantes.common.CredenciaisInvalidasException;


@Service
public class AuthService {
    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final long horasDeValidade;

    public AuthService(UsuarioRepository repository, PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder, @Value("${jwt.validade-horas:8}") long horasDeValidade) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.horasDeValidade = horasDeValidade;
    }

    @Transactional(readOnly = true)
    public TokenDto login(LoginDto dto) {
        var loginValido = dto.login().toLowerCase(Locale.ROOT).strip();
        Usuario usuario = repository.findByLogin(loginValido)
                .orElseThrow(() -> new CredenciaisInvalidasException("Credenciais inválidas"));

        if (!usuario.isAtivo()) {
            throw new CredenciaisInvalidasException("Credenciais inválidas");
        }

        if (!passwordEncoder.matches(dto.senha(), usuario.getSenhaHash())) {
            throw new CredenciaisInvalidasException("Credenciais inválidas");
        }

        return gerarToken(usuario);

    }

    private TokenDto gerarToken(Usuario usuario) {
        Instant agora = Instant.now();
        Instant expiraEm = agora.plus(horasDeValidade, ChronoUnit.HOURS);

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("instituto-mais-transplantes")
                .issuedAt(agora)
                .expiresAt(expiraEm)
                .subject(usuario.getId().toString())
                .claim("nome", usuario.getNome())
                .build();

        JwsHeader cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();

        String token = jwtEncoder.encode(JwtEncoderParameters.from(cabecalho, claims)).getTokenValue();

        return new TokenDto(token, expiraEm);

    }

}
