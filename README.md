# Treino em casa

App web de treinos de calistenia para a família, com triagem de saúde (PAR-Q+), teste de nível e progressão automática.
Hospedagem: GitHub Pages (arquivos) + Supabase (banco e login por e-mail).

## Configurar
1. No Supabase, rode `supabase.sql` no SQL Editor, com os e-mails da família na lista `membros`.
2. Em Authentication → URL Configuration, coloque o endereço do GitHub Pages em *Site URL* e em *Redirect URLs*.
3. Preencha `config.js` com o Project URL e a chave anon public.

## Incluir alguém da casa
No SQL Editor: `insert into membros (email) values ('pessoa@exemplo.com');`
