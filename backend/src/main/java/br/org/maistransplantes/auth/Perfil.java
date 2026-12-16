package br.org.maistransplantes.auth;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

// No banco fica o nome do enum ('ADMIN'); no JSON e no token, minúsculo ('admin'),
// igual ao tipo Perfil de frontend/src/types/usuarios.ts.
public enum Perfil {
    ADMIN,
    USUARIO;

    @JsonValue
    public String valor() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static Perfil de(String valor) {
        return valueOf(valor.toUpperCase());
    }
}
