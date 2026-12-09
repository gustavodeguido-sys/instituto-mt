package br.org.maistransplantes.captacao;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.captacao.enums.RespostaEmpresa;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
public class ContatoEmpresa {
    @Setter(AccessLevel.NONE)
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String empresa;

    private String responsavel;
    private String email;
    private String telefone;

    @Column(name = "data_contato", nullable = false)
    private LocalDate dataContato;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RespostaEmpresa resposta;

    private String observacoes;
}
