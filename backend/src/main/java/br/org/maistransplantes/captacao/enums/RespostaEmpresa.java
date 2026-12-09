package br.org.maistransplantes.captacao.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum RespostaEmpresa {
    AGUARDANDO,
    ACEITOU,
    RECUSOU,
    SEM_RESPOSTA;

    @JsonValue
    public String toKebabCase() {
        return name().toLowerCase().replace('_', '-');
    }

    @JsonCreator
    public static RespostaEmpresa de(String valor) {
        return valueOf(valor.toUpperCase().replace('-', '_'));
    }
}
