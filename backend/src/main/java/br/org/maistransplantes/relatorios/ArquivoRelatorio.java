package br.org.maistransplantes.relatorios;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;

import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;
import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity 
@Getter 
@Setter 
@Table(name = "arquivo_relatorio")
public class ArquivoRelatorio {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CategoriaRelatorio categoria;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FormatoRelatorio formato;

    @Column(nullable = false)
    private int tamanhoKb;

    @Column(nullable = false)
    private LocalDate periodoInicio;

    @Column(nullable = false)
    private LocalDate periodoFim;

    @Column(nullable = false)
    private String geradoPor;

    @Column(nullable = false)
    private String caminho;

    @CreationTimestamp 
    @Column(nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    protected ArquivoRelatorio() {}
    public ArquivoRelatorio(String nome, CategoriaRelatorio categoria, 
        FormatoRelatorio formato, int tamanhoKb, LocalDate periodoInicio,
        LocalDate periodoFim, String geradoPor, String caminho
    ) {
        this.nome = nome;
        this.categoria = categoria;
        this.formato = formato;
        this.tamanhoKb = tamanhoKb;
        this.periodoInicio = periodoInicio;
        this.periodoFim = periodoFim;
        this.geradoPor = geradoPor;
        this.caminho = caminho;
    }
    
}
