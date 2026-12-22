package br.org.maistransplantes.common;



import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import br.org.maistransplantes.auth.AuthService;
import br.org.maistransplantes.auth.Perfil;

@Configuration
public class SecurityConfig {

    private final SecretKey chave;

    public SecurityConfig(@Value("${jwt.segredo}") String segredo) {
        this.chave = new SecretKeySpec(segredo.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Bean
    public SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        // A ordem importa: vale a primeira regra que bater com a URL.
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
            .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**" ).permitAll()
            .requestMatchers("/error").permitAll()
            // Trocar a própria senha: basta estar logado, mesmo com senha provisória.
            .requestMatchers("/api/auth/**").authenticated()
            .requestMatchers("/api/usuarios/**").hasRole("ADMIN")
            // Excluir estadia apaga dado de verdade (a saída só encerra): só administrador.
            .requestMatchers(HttpMethod.DELETE, "/api/hospedes/historico/**").hasRole("ADMIN")
            // O resto exige um perfil. Token de senha provisória não tem nenhum
            // (ver autoridades abaixo), então recebe 403 até a pessoa trocar a senha.
            .anyRequest().hasAnyRole("ADMIN", "USUARIO"))
            .oauth2ResourceServer(o -> o.jwt(jwt -> jwt.jwtAuthenticationConverter(conversorDeToken())));
        return http.build();
    }

    // Diz ao Spring quais "autoridades" (permissões) cada token carrega, lendo os
    // claims que o AuthService grava. hasRole("ADMIN") procura por "ROLE_ADMIN".
    private JwtAuthenticationConverter conversorDeToken() {
        var conversor = new JwtAuthenticationConverter();
        conversor.setJwtGrantedAuthoritiesConverter(SecurityConfig::autoridades);
        return conversor;
    }

    private static Collection<GrantedAuthority> autoridades(Jwt jwt) {
        String perfil = jwt.getClaimAsString(AuthService.CLAIM_PERFIL);
        // Token antigo (de antes dos perfis) ou senha provisória: nenhuma permissão.
        if (perfil == null || Boolean.TRUE.equals(jwt.getClaimAsBoolean(AuthService.CLAIM_TROCAR_SENHA))) {
            return List.of();
        }
        return List.of(new SimpleGrantedAuthority("ROLE_" + Perfil.de(perfil).name()));
    }

    @Bean
    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(chave));
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        return NimbusJwtDecoder.withSecretKey(chave).macAlgorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}

