ALTER TABLE usuario RENAME COLUMN email TO login;
ALTER TABLE usuario RENAME CONSTRAINT usuario_email_key TO usuario_login_key;
ALTER TABLE usuario ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT true;
UPDATE usuario SET login = lower(trim(login));
ALTER TABLE usuario ADD CONSTRAINT ck_usuario_login_minusculo
    CHECK (login = lower(trim(login)));
