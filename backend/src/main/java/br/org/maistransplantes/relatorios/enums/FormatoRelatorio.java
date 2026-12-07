package br.org.maistransplantes.relatorios.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum FormatoRelatorio {
    // Cada formato guarda seu tipo MIME: é ele que diz ao navegador que tipo
    // de arquivo está chegando no download (Content-Type).
    PDF("application/pdf"),
    XLSX("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final String tipoMime;

    FormatoRelatorio(String tipoMime) {
        this.tipoMime = tipoMime;
    }

    public String tipoMime() {
        return tipoMime;
    }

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
