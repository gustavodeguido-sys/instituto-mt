package br.org.maistransplantes.hospedes;

// Siglas dos estados aceitas em paciente.uf (mesma lista do CHECK da migration V7 e do
// UFS de frontend/src/types/hospedes.ts). Constante em texto porque anotação só aceita
// valor fixo: @Pattern(regexp = Ufs.PADRAO) nos DTOs devolve 400 com o nome do campo,
// em vez de o erro estourar no banco.
public final class Ufs {
    public static final String PADRAO =
        "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";

    private Ufs() {}
}
