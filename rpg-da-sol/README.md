# RPG da Sol — Site e reservas de assentos

Projeto mobile-first baseado nas duas páginas do PDF de referência.

## Estrutura

- `index.html` — página inicial com a apresentação da sessão.
- `assentos.html` — mapa interativo para reservar os cinco assentos.
- `assets/style.css` — estilos e responsividade.
- `assets/main.js` — animações de entrada.
- `assets/seats.js` — seleção, confirmação e sincronização das reservas.
- `assets/config.js` — credenciais públicas do Supabase.
- `supabase.sql` — estrutura e permissões do banco.

## 1. Abrir no VS Code

1. Extraia a pasta `rpg-da-sol`.
2. Abra a pasta no VS Code.
3. Instale a extensão **Live Server**.
4. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.

Não abra apenas com duplo clique: use um servidor local para que os scripts e as páginas funcionem corretamente.

## 2. Configurar reservas compartilhadas (Supabase)

As reservas compartilhadas precisam de um banco online. Sem essa configuração, o mapa funciona apenas em modo de demonstração no navegador atual.

1. Crie uma conta e um projeto em [supabase.com](https://supabase.com/).
2. Abra o **SQL Editor** do projeto.
3. Copie todo o conteúdo de `supabase.sql`, cole no editor e execute.
4. No painel do Supabase, acesse **Project Settings → API**.
5. Copie o **Project URL** e a chave **anon/public**.
6. Abra `assets/config.js` e substitua os dois textos `COLE_AQUI...` pelos valores copiados.
7. No painel do Supabase, abra **Database → Replication** (ou a configuração de Realtime) e habilite a tabela `reservations` para eventos em tempo real.
8. Publique os arquivos do site em uma hospedagem estática (por exemplo, Netlify, Vercel ou GitHub Pages).

Use somente a chave `anon`/`publishable` no navegador. **Nunca** coloque a chave `service_role` no código do site.

## 3. Como funciona a reserva

- O visitante toca em uma das cinco cadeiras.
- Um pop-up pede o nome e a confirmação.
- Depois de confirmar, o nome aparece no assento.
- A tabela usa `seat_id` como chave primária: se duas pessoas tentarem reservar a mesma cadeira quase ao mesmo tempo, somente uma inserção será aceita.
- As reservas são públicas para leitura e não podem ser editadas ou apagadas pelos visitantes.
- O lugar da SOL não é clicável e não existe como assento reservável no banco.

## 4. Observações importantes

- O modo de demonstração usa `localStorage`: é útil para testar a interface, mas não compartilha dados entre dispositivos.
- Para que todos vejam as mesmas reservas, configure o Supabase e publique o site.
- O banco não oferece cancelamento de reservas pela interface pública. Se precisar liberar um assento, faça isso pelo painel do Supabase, como administrador.
- As credenciais anon/public são próprias para uso no frontend quando as políticas RLS estão corretamente configuradas. Não publique credenciais administrativas.
- Os textos foram revisados em português, preservando o conteúdo e a intenção do PDF.

## 5. Personalização

Cores, tamanhos, fontes, animações e disposição responsiva estão em `assets/style.css`.
