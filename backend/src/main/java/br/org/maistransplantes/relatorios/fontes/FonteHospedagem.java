package br.org.maistransplantes.relatorios.fontes;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Component;

import br.org.maistransplantes.hospedes.HospedagemRepository;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

@Component
public class FonteHospedagem implements FonteRelatorio {
    private final HospedagemRepository repository;

    // Injeção por construtor: sem ele o atributo final nunca seria inicializado
    // (erro de compilação) e o Spring não teria como entregar o repository.
    public FonteHospedagem(HospedagemRepository repository) {
        this.repository = repository;
    }

    @Override
    public CategoriaRelatorio categoria() {
        return CategoriaRelatorio.HOSPEDAGEM;
    }

    @Override
    public TabelaRelatorio montar(LocalDate inicio, LocalDate fim) {
        List<List<Object>> linhas = repository.buscarEstadiasDoPeriodo(inicio, fim).stream()
                .map(h -> List.<Object>of(
                        h.getPaciente().getNome(),
                        h.getAcompanhante().getNome(),
                        // Estadias antigas (importadas da planilha) não têm quarto.
                        h.getQuarto() != null ? h.getQuarto().getNumero() : "não informado",
                        // Datas vão como LocalDate (não String): cada exportador decide como
                        // formatar — no XLSX viram datas de verdade, ordenáveis no Excel.
                        h.getDataEntrada(),
                        // List.of não aceita null: estadia ainda aberta vira "em andamento".
                        h.getDataSaida() != null ? h.getDataSaida() : "em andamento"))
                .toList();

        return new TabelaRelatorio("Hospedagem",
                List.of("Paciente", "Acompanhante", "Quarto", "Entrada", "Saída"), linhas);
    }
}
