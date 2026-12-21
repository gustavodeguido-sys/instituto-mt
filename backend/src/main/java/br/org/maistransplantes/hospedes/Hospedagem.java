package br.org.maistransplantes.hospedes;

import br.org.maistransplantes.hospedes.enums.*;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.*;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

// @Getter/@Setter na classe: o Lombok gera, na compilação, um getter e um setter para
// cada atributo (getPaciente(), setPaciente(...), getDataEntrada()...), sem escrever um por um.
// Não usamos @Data em entidade JPA: ele gera equals/hashCode/toString com todos os campos,
// o que dispara o carregamento das relações LAZY.
@Getter
@Setter
@Entity
@Table(name = "hospedagem")
public class Hospedagem {
    // O id é gerado pelo banco/Hibernate, então fica só com getter (sem setId).
    @Setter(AccessLevel.NONE)
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    // Regra da casa: nenhum paciente se hospeda sozinho, então o acompanhante é obrigatório.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "acompanhante_id", nullable = false)
    private Acompanhante acompanhante;

    // Opcional desde a V7: estadias antigas (importadas da planilha) não têm quarto.
    // Hospedagem EM ANDAMENTO sempre tem (CHECK no banco), por isso as telas de hóspedes
    // e do resumo, que só listam as em andamento, podem chamar getQuarto() sem medo.
    // optional = true também importa na leitura: com false, o Hibernate usaria INNER JOIN
    // e as estadias sem quarto sumiriam das consultas do histórico.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "quarto_id")
    private Quarto quarto;

    // LocalDate (e não String): as colunas são DATE no banco, e o "validate" do
    // Hibernate compara o tipo do atributo com o tipo da coluna.
    @Column(nullable = false)
    private LocalDate dataEntrada;

    private LocalDate dataSaidaPrevista;
    private LocalDate dataSaida;

    // Mesma regra do quarto: null só em estadia encerrada (histórico sem essa informação).
    @Enumerated(EnumType.STRING)
    private SituacaoClinica situacaoClinica;

    // Construtor vazio exigido pelo JPA (protected: o resto do código usa o construtor completo).
    protected Hospedagem() {}

    public Hospedagem(Paciente paciente, Acompanhante acompanhante, Quarto quarto,
            LocalDate dataEntrada, LocalDate dataSaidaPrevista, LocalDate dataSaida,
            SituacaoClinica situacaoClinica) {
        this.paciente = paciente;
        this.acompanhante = acompanhante;
        this.quarto = quarto;
        this.dataEntrada = dataEntrada;
        this.dataSaidaPrevista = dataSaidaPrevista;
        this.dataSaida = dataSaida;
        this.situacaoClinica = situacaoClinica;
    }
}
