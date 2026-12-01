package br.org.maistransplantes.relatorios.enums;

import com.fasterxml.jackson.annotation.JsonValue;

public enum TomDestaque {
    INFO,
    ALERTA,
    OK;

    @JsonValue
    public String toLowerCase() {
        return name().toLowerCase();
    } 
}
