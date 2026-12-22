-- Excluir minha conta com 30 dias para voltar atrás: data em que a conta será apagada (ms). Entrar de novo antes disso cancela.
ALTER TABLE users ADD COLUMN delete_at INTEGER;
