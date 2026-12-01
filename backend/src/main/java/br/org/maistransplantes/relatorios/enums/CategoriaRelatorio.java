package br.org.maistransplantes.relatorios.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum CategoriaRelatorio {
    COMPRAS,
    ESTOQUE_ALIMENTOS,
    LIMPEZA_HIGIENE,
    HOSPEDAGEM,
    CAPTACAO_EMPRESAS,
    ATIVIDADES;

    @JsonValue
    public String toKebabCase() {
        return name().toLowerCase().replace('_', '-');
    } 

    @JsonCreator
    public static CategoriaRelatorio de(String valor) {
        return valueOf(valor.toUpperCase().replace('-', '_'));
    } 

}
