-- Perfil de acesso: ADMIN também gerencia usuários; USUARIO usa o resto do sistema.
ALTER TABLE usuario ADD COLUMN perfil VARCHAR(10) NOT NULL DEFAULT 'USUARIO'
    CHECK (perfil IN ('ADMIN', 'USUARIO'));

-- Contas que já existiam antes desta migration (as de teste, criadas à mão) viram
-- ADMIN, para ninguém ficar sem acesso à nova tela de usuários. Em produção a
-- tabela ainda está vazia neste ponto, então isto não afeta nada lá.
UPDATE usuario SET perfil = 'ADMIN';

-- true = a senha atual é provisória (definida por um administrador): a pessoa
-- precisa escolher a própria antes de usar o sistema.
ALTER TABLE usuario ADD COLUMN trocar_senha BOOLEAN NOT NULL DEFAULT false;
