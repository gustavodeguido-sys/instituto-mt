package br.org.maistransplantes.relatorios.fontes;

import java.time.LocalDate;

import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

// Cada categoria de relatório tem uma "fonte" que sabe montar a sua tabela.
// Como toda implementação é um @Component, o Spring consegue injetar uma
// List<FonteRelatorio> com todas elas, e o service escolhe pela categoria().
public interface FonteRelatorio {

    CategoriaRelatorio categoria();

    TabelaRelatorio montar(LocalDate inicio, LocalDate fim);
}
