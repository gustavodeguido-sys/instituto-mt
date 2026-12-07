package br.org.maistransplantes.common;

// Lançada quando o id pedido não existe. O TratadorDeErros transforma em 404,
// separando "não existe" (404) de "existe, mas a regra não permite" (422).
public class RecursoNaoEncontradoException extends RuntimeException {
    public RecursoNaoEncontradoException(String msg) { super(msg); }
}
