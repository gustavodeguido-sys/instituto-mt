package br.org.maistransplantes.hospedes;

import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.common.RegraNegocioException;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto.PorCidade;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto.PorFaixa;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto.PorMes;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto.PorTipo;
import br.org.maistransplantes.hospedes.dto.EstatisticasHospedesDto.PorUf;
import br.org.maistransplantes.hospedes.enums.TipoTransplante;

// Números da aba "Estatísticas" de hóspedes. Busca as estadias do período uma vez e
// calcula tudo em memória: a casa tem dezenas de estadias por ano, então isso é rápido
// e bem mais legível do que uma consulta SQL para cada número.
@Service
public class EstatisticasHospedesService {

    // Faixas etárias: [idade mínima, idade máxima, rótulo]. Ordem = ordem do gráfico.
    private record Faixa(int de, int ate, String rotulo) {}
    private static final List<Faixa> FAIXAS = List.of(
        new Faixa(0, 17, "0 a 17"),
        new Faixa(18, 29, "18 a 29"),
        new Faixa(30, 44, "30 a 44"),
        new Faixa(45, 59, "45 a 59"),
        new Faixa(60, 200, "60 ou mais"));

    private final HospedagemRepository hospedagem;

    public EstatisticasHospedesService(HospedagemRepository hospedagem) {
        this.hospedagem = hospedagem;
    }

    // inicio/fim opcionais: sem eles, vai da primeira estadia registrada até o mês atual.
    // Entram as estadias que tocam o período (entraram antes do fim e saíram depois do
    // início, ou ainda estão abertas). Reservas futuras (entrada depois de hoje) não entram.
    @Transactional(readOnly = true)
    public EstatisticasHospedesDto calcular(YearMonth inicio, YearMonth fim, LocalDate hoje) {
        YearMonth mesAtual = YearMonth.from(hoje);
        YearMonth ate = fim == null || fim.isAfter(mesAtual) ? mesAtual : fim;
        YearMonth de = inicio != null ? inicio
            : hospedagem.findFirstByOrderByDataEntradaAsc()
                .map(h -> YearMonth.from(h.getDataEntrada()))
                .orElse(mesAtual);
        if (de.isAfter(ate))
            throw new RegraNegocioException("O início do período precisa ser antes do fim.");

        LocalDate primeiroDia = de.atDay(1);
        // Até o fim do último mês, mas nunca depois de hoje (reservas não contam).
        LocalDate ultimoDia = ate.atEndOfMonth().isAfter(hoje) ? hoje : ate.atEndOfMonth();
        List<Hospedagem> estadias = hospedagem.buscarEstadiasDoPeriodo(primeiroDia, ultimoDia);

        // Pacientes distintos: a estadia mais recente de cada um no período (é dela que
        // sai a idade "na entrada"). LinkedHashMap mantém a ordem de chegada.
        Map<UUID, Hospedagem> maisRecentePorPaciente = new LinkedHashMap<>();
        for (Hospedagem h : estadias) {
            maisRecentePorPaciente.merge(h.getPaciente().getId(), h,
                (a, b) -> b.getDataEntrada().isAfter(a.getDataEntrada()) ? b : a);
        }
        List<Hospedagem> umaPorPaciente = new ArrayList<>(maisRecentePorPaciente.values());

        // Tempo de hospedagem: só estadias encerradas.
        List<Long> dias = estadias.stream()
            .filter(h -> h.getDataSaida() != null)
            .map(h -> ChronoUnit.DAYS.between(h.getDataEntrada(), h.getDataSaida()))
            .sorted()
            .toList();

        // Idades (na entrada da estadia mais recente), só de quem tem nascimento.
        List<Integer> idades = umaPorPaciente.stream()
            .filter(h -> h.getPaciente().getDataNascimento() != null)
            .map(h -> Period.between(h.getPaciente().getDataNascimento(), h.getDataEntrada()).getYears())
            .toList();

        return new EstatisticasHospedesDto(
            de, ate,
            estadias.size(),
            dias.size(),
            estadias.stream().filter(h -> h.getDataSaida() == null).count(),
            umaPorPaciente.size(),
            media(dias.stream().map(Long::doubleValue).toList()),
            mediana(dias),
            media(idades.stream().map(Integer::doubleValue).toList()),
            idades.size(),
            porMes(estadias, de, ate, ultimoDia),
            porUf(umaPorPaciente),
            porCidade(umaPorPaciente),
            umaPorPaciente.stream().filter(h -> h.getPaciente().getUf() == null).count(),
            porFaixa(idades),
            porTipo(umaPorPaciente),
            umaPorPaciente.stream().filter(h -> h.getPaciente().getTipoTransplante() == null).count());
    }

    // Um item por mês do período, inclusive os vazios (o gráfico não pula meses).
    private List<PorMes> porMes(List<Hospedagem> estadias, YearMonth de, YearMonth ate, LocalDate ultimoDia) {
        List<PorMes> meses = new ArrayList<>();
        for (YearMonth mes = de; !mes.isAfter(ate); mes = mes.plusMonths(1)) {
            LocalDate inicioMes = mes.atDay(1);
            LocalDate fimMes = mes.atEndOfMonth().isAfter(ultimoDia) ? ultimoDia : mes.atEndOfMonth();
            YearMonth m = mes; // variável "efetivamente final" para usar dentro do lambda
            long pacientes = estadias.stream()
                .filter(h -> !h.getDataEntrada().isAfter(fimMes)
                    && (h.getDataSaida() == null || !h.getDataSaida().isBefore(inicioMes)))
                .map(h -> h.getPaciente().getId())
                .distinct()
                .count();
            long entradas = estadias.stream()
                .filter(h -> YearMonth.from(h.getDataEntrada()).equals(m))
                .count();
            meses.add(new PorMes(mes, pacientes, entradas));
        }
        return meses;
    }

    private List<PorUf> porUf(List<Hospedagem> umaPorPaciente) {
        return contar(umaPorPaciente, h -> h.getPaciente().getUf(), uf -> uf).entrySet().stream()
            .map(e -> new PorUf(e.getKey(), e.getValue()))
            .sorted(Comparator.comparingLong(PorUf::pacientes).reversed().thenComparing(PorUf::uf))
            .toList();
    }

    // Cidade + UF juntas ("São Domingos - SE" não se mistura com outra São Domingos).
    // A chave ignora acento e maiúsculas; o nome exibido é o primeiro encontrado.
    private List<PorCidade> porCidade(List<Hospedagem> umaPorPaciente) {
        Map<String, PorCidade> grupos = new LinkedHashMap<>();
        for (Hospedagem h : umaPorPaciente) {
            Paciente p = h.getPaciente();
            if (p.getCidadeOrigem() == null) continue;
            String chave = Nomes.chave(p.getCidadeOrigem()) + "|" + Objects.toString(p.getUf(), "");
            grupos.merge(chave, new PorCidade(p.getCidadeOrigem(), p.getUf(), 1),
                (a, b) -> new PorCidade(a.cidade(), a.uf(), a.pacientes() + 1));
        }
        return grupos.values().stream()
            .sorted(Comparator.comparingLong(PorCidade::pacientes).reversed().thenComparing(PorCidade::cidade))
            .toList();
    }

    private List<PorFaixa> porFaixa(List<Integer> idades) {
        return FAIXAS.stream()
            .map(f -> new PorFaixa(f.rotulo(),
                idades.stream().filter(i -> i >= f.de() && i <= f.ate()).count()))
            .toList();
    }

    // Tipo de transplante é uma lista fixa (enum): agrupa direto pela constante.
    // EnumMap: mapa próprio para chaves de enum (mais leve e na ordem do enum).
    private List<PorTipo> porTipo(List<Hospedagem> umaPorPaciente) {
        Map<TipoTransplante, Long> total = umaPorPaciente.stream()
            .map(h -> h.getPaciente().getTipoTransplante())
            .filter(Objects::nonNull)
            .collect(Collectors.groupingBy(t -> t, () -> new EnumMap<>(TipoTransplante.class),
                Collectors.counting()));
        return total.entrySet().stream()
            .map(e -> new PorTipo(e.getKey(), e.getValue()))
            .sorted(Comparator.comparingLong(PorTipo::pacientes).reversed().thenComparing(PorTipo::tipo))
            .toList();
    }

    // Conta pacientes por um valor (null = não informado, fica de fora). Valores com a
    // mesma chave somam juntos, exibidos com a grafia do primeiro.
    private static Map<String, Long> contar(List<Hospedagem> lista, Function<Hospedagem, String> valor,
            Function<String, String> chave) {
        Map<String, String> exibicao = new LinkedHashMap<>();
        Map<String, Long> total = new LinkedHashMap<>();
        for (Hospedagem h : lista) {
            String v = valor.apply(h);
            if (v == null) continue;
            String k = chave.apply(v);
            exibicao.putIfAbsent(k, v);
            total.merge(k, 1L, Long::sum);
        }
        Map<String, Long> resultado = new LinkedHashMap<>();
        total.forEach((k, n) -> resultado.put(exibicao.get(k), n));
        return resultado;
    }

    private static Double media(List<Double> valores) {
        return valores.isEmpty() ? null
            : valores.stream().mapToDouble(Double::doubleValue).average().orElseThrow();
    }

    // Mediana: metade das estadias dura até este valor. Mais fiel que a média quando há
    // poucas estadias muito longas (uma de 300 dias puxa a média para cima).
    private static Double mediana(List<Long> ordenados) {
        int n = ordenados.size();
        if (n == 0) return null;
        return n % 2 == 1
            ? ordenados.get(n / 2).doubleValue()
            : (ordenados.get(n / 2 - 1) + ordenados.get(n / 2)) / 2.0;
    }
}
