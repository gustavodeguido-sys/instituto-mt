package br.org.maistransplantes.relatorios.enums;

import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

// O @JsonCreator do enum só vale para o corpo JSON (Jackson). Parâmetros de URL
// (?categoria=estoque-alimentos) passam pela conversão do Spring, que por padrão usa
// Enum.valueOf("estoque-alimentos") e falha com 400. Este Converter ensina o Spring
// a aceitar o formato kebab-case; por ser @Component, o Spring Boot o registra sozinho.
@Component
public class CategoriaRelatorioConverter implements Converter<String, CategoriaRelatorio> {

    @Override
    public CategoriaRelatorio convert(String valor) {
        return CategoriaRelatorio.de(valor);
    }
}
