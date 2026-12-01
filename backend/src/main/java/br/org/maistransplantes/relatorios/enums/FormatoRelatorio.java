package br.org.maistransplantes.relatorios.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum FormatoRelatorio {
    PDF,
    XLSX;

    @JsonValue 
    public String toLowerCase() {
        return name().toLowerCase();
    }

    @JsonCreator 
    public static FormatoRelatorio de(String valor) {
        return valueOf(valor.toUpperCase());
    }

    public String extensao() {
        return name().toLowerCase();
    }
}
