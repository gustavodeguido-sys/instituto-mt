package br.org.maistransplantes.hospedes;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.hospedes.enums.TipoTransplante;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.*;

@Entity 
@Table(name = "paciente")
public class Paciente {
    @Id @GeneratedValue (strategy = GenerationType.UUID)   
    private UUID id;
    private String nome;

    // Lista fixa (V8): no banco fica o nome da constante ('FIGADO'), por isso STRING (o
    // padrão, ORDINAL, gravaria a posição e quebraria se a ordem do enum mudasse).
    // Pode ser null nos pacientes importados da planilha: completado depois no sistema.
    @Enumerated(EnumType.STRING)
    private TipoTransplante tipoTransplante;


    private String telefone;
    private String cidadeOrigem;

    // Sigla do estado ("SP", "MG"); a coluna só aceita as 27 siglas (CHECK na V7).
    private String uf;

    // Opcional (pacientes do histórico chegam sem). A idade não é guardada: é calculada
    // a partir desta data, porque muda todo ano.
    private LocalDate dataNascimento;


    protected Paciente() {}
    public Paciente(String nome, TipoTransplante tipoTransplante, String telefone, String cidadeOrigem) {
        this.nome = nome;
        this.tipoTransplante = tipoTransplante;
        this.telefone = telefone;
        this.cidadeOrigem = cidadeOrigem;
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }
    
    public void setNome(String nome) {
        this.nome = nome;
    }

    public TipoTransplante getTipoTransplante() {
        return tipoTransplante;
    }

    public void setTipoTransplante(TipoTransplante tipoTransplante) {
        this.tipoTransplante = tipoTransplante;
    }

    public String getTelefone() {
        return telefone;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public String getCidadeOrigem() {
        return cidadeOrigem;
    }

    public void setCidadeOrigem(String cidadeOrigem) {
        this.cidadeOrigem = cidadeOrigem;
    }

    public String getUf() {
        return uf;
    }

    public void setUf(String uf) {
        this.uf = uf;
    }

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public void setDataNascimento(LocalDate dataNascimento) {
        this.dataNascimento = dataNascimento;
    }
}
