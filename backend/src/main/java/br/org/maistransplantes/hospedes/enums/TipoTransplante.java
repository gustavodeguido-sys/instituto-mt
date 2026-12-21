package br.org.maistransplantes.hospedes.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

// Órgãos atendidos pela casa de apoio (divisão de transplantes dos órgãos do aparelho
// digestivo, mais rim). No banco fica o nome da constante (FIGADO), com CHECK na V8; no
// JSON, minúsculo e sem acento ('figado'), igual ao TipoTransplante de
// frontend/src/types/hospedes.ts. Novo órgão = nova constante + nova migration no CHECK.
public enum TipoTransplante {
    FIGADO,
    RIM,
    INTESTINO,
    PANCREAS,
    // Mais de um órgão (ex.: fígado + rim, multivisceral).
    MULTIPLO;

    @JsonValue
    public String valor() {
        return name().toLowerCase();
    }

    // Valor fora da lista: o Jackson recusa o corpo e a API responde 400.
    @JsonCreator
    public static TipoTransplante de(String valor) {
        return valueOf(valor.toUpperCase());
    }
}
