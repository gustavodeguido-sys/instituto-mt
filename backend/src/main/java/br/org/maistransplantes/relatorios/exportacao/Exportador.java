package br.org.maistransplantes.relatorios.exportacao;

import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;
import br.org.maistransplantes.relatorios.fontes.TabelaRelatorio;

public interface Exportador {
    FormatoRelatorio formato();
    byte[] exportar(TabelaRelatorio tabela);
    
}
