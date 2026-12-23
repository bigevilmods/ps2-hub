# PS2 HUB

Abra PS2 HUB.exe no Windows com WebView2 instalado. A demonstração usa a arte fornecida e números ilustrativos. Os exemplos não contêm arquivos.

## Ativar a comunidade

1. Use as migrações versionadas de supabase/migrations. Para o PS2HUB, confira a prévia antes de aplicar as migrações e use seed buckets --remote para os três buckets de supabase/config.jsonc. A função moderate usa o JWT do usuário e consulta o cargo atual no banco.
2. Habilite o login por e-mail e senha em Authentication. Copie a URL do projeto e a chave publicável iniciada por sb_publishable_. Nunca use service_role ou sb_secret.
3. O aplicativo conecta automaticamente ao PS2HUB ao abrir. Não há configuração manual no aplicativo. Se a rede cair, ele tenta reconectar quando ela voltar. O botão Atualizar permite repetir a tentativa.
4. Crie uma conta, confirme o e-mail se solicitado e entre. Clique em Publicar e envie um EXE, ZIP, RAR, 7Z, TXT ou PDF de até 50 MiB. Se o projeto tiver um limite menor, ele prevalece.
5. Em outra instalação conectada ao mesmo projeto, clique em Atualizar. Abra o item e baixe o arquivo. Ele será salvo em Downloads com o identificador da publicação.

A URL e a chave pública ficam no dispositivo. Após o primeiro login, o token de renovação fica no Gerenciador de Credenciais do usuário Windows, separado por projeto. A senha não é gravada pelo aplicativo. Em um computador compartilhado, use Minha conta → Sair para apagar a sessão antes de fechar. Com login, favoritos e histórico ficam vinculados à conta no Supabase e são armazenados também no dispositivo. Sem login, ficam apenas no dispositivo. Use Minha conta para editar seu perfil e consultar notificações. A moderação oculta o conteúdo no catálogo, mas os links diretos de arquivos públicos continuam acessíveis até a remoção no Storage. O catálogo exibe a primeira página retornada pelo Supabase em ordem de envio. Os destaques online usam os envios recentes.

Arquivos são públicos. Publique apenas material autorizado. O aplicativo não executa os arquivos nem verifica malware. Antes de baixar um .exe, ele pede confirmação. Antes de uma abertura pública, defina moderadores, limites por usuário e verificação dos envios.

## Desenvolvimento

Use Rust estável com ferramentas de compilação MSVC e WebView2. Execute cargo run para desenvolvimento, cargo test e node smoke.cjs (Node 22+) para testes. O teste de interface simula DOM e serviços. Para distribuir, use cargo build --release e copie target/release/ps2-hub.exe. Para incluir a configuração pública no binário, copie .env.example para .env.local e preencha SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY antes de compilar. O .env.local não vai para o repositório. A configuração antiga salva pela interface é ignorada.

## Idioma

O seletor na barra superior usa por padrão o idioma de exibição do Windows ao iniciar. Português, inglês, espanhol, francês e árabe são aceitos. Para outros idiomas, o padrão é inglês. A escolha manual fica salva neste dispositivo. Selecione Sistema para voltar à detecção automática. Textos publicados pela comunidade permanecem no idioma original.




## Repositórios dos mods

Entre e escolha Publicar → Publicar pelo GitHub. Cole a URL de um repositório público ou use autor/repositório. Clique em Buscar versão estável, escolha o pacote anexado pelo autor e publique. EXE, ZIP, RAR, 7Z, TXT e PDF até 2 GiB são aceitos. O código-fonte automático do GitHub não é selecionado.

Para não colar links, use Conectar GitHub nessa mesma tela. O aplicativo mostra um código, abre github.com/login/device e, após a autorização, lista os repositórios públicos da conta. Escolher um repositório preenche título e descrição vazios e busca o release. O acesso não pede nenhuma permissão além de ler dados públicos, e as consultas passam a usar a cota da conta, de 5.000 por hora. O token fica no Gerenciador de Credenciais do Windows e é apagado em Desconectar ou ao sair da conta do PS2 HUB. Para revogar o acesso no GitHub, use Settings → Applications.

Para um projeto existente, abra seus detalhes e use Vincular repositório. Editar vínculo permite trocar a origem ou escolher outro pacote. Se o mod já tinha arquivo manual, Voltar ao arquivo original restaura esse download. As permissões verificam o autor da publicação no PS2 HUB. A propriedade da conta GitHub não é verificada.

O aplicativo consulta releases/latest ao abrir o catálogo e a cada 30 minutos enquanto aberto, em rodízio de até 20 repositórios por ciclo. Abrir o mod consulta a origem se o cache estiver vencido. Atualizar nos detalhes ignora o cache enquanto houver cota. O aplicativo guarda as versões consultadas entre reinicializações e respeita o horário de liberação informado pelo GitHub. Durante a pausa, o download usa o link direto da versão salva. Para cadastrar um arquivo sem consultar a API, cole o link HTTPS copiado do arquivo anexado na página da release, no formato github.com/autor/repo/releases/download/tag/arquivo.zip. A conexão pública está sujeita aos limites do GitHub. O Supabase guarda o vínculo e a seleção inicial. A versão exibida é consultada por cada cliente.

Use nomes estáveis como mod-ps2.zip ou mod-v1.0-ps2.zip com a versão da tag. Quando o nome muda além da tag, o autor precisa selecionar novamente o arquivo. A aplicação não instala mods, não executa pacotes e não substitui arquivos baixados anteriormente.

## Página dos itens

Clique no cartão de um projeto para abrir a página. A seta de retorno recupera a lista e a pesquisa. O autor pode usar Editar publicação no quadro Autor após publicar, inclusive nos itens antigos. O formulário permite alterar título, descrição, categoria e detalhes mantendo o mesmo identificador, comentários e avaliações. Informe versão, compatibilidade, tags separadas por vírgula, instalação, requisitos (um por linha) e um vídeo do YouTube. Uma nova seleção de até oito imagens substitui a galeria exibida. A capa é independente. As imagens são públicas, e substituir por menos imagens não apaga automaticamente arquivos antigos do armazenamento.

Seguir prioriza publicações desse autor em Comunidade neste dispositivo. Para compartilhar um projeto, copie seu código PS2HUB e cole na busca do aplicativo. Os botões sociais abrem o serviço escolhido para revisão antes de enviar. O coração abre a avaliação por estrelas. O marcador adiciona o item aos favoritos.

## Comunidade e chat

O diretório público exibe as contas com e-mail confirmado. Sem nome definido em Minha conta → Perfil, o aplicativo exibe um apelido Player gerado a partir do identificador. O selo Modder é automático para usuários com pelo menos um post visível em Mods ou Recomps. Moderador e Staff são definidos pelo administrador dentro do aplicativo. Atribuir Staff permite excluir mensagens do chat. A moderação de denúncias é permitida a moderadores e ao administrador.

O chat geral é compartilhado por todos os usuários autenticados. Enter envia até 800 caracteres. A conversa exibe as últimas 80 mensagens, com atualização pelo Supabase Realtime e verificação periódica a cada 45 segundos enquanto estiver visível. As mensagens anteriores permanecem no banco até serem excluídas. O autor e a equipe podem excluir mensagens pelo botão ×.


## Painel de administração

Na conta BigEvil, clique em Admin na barra superior ou em Minha conta → Painel de administração. A autorização está vinculada ao ID confirmado da conta. Mudar o nome do perfil não transfere o cargo.

- Membros permite consultar o identificador e confirmar a atribuição de Staff ou Moderador. Escolha Membro para remover o cargo de equipe. A indicação de Modder é independente.
- Publicações permite ocultar ou restaurar itens. Ocultar não apaga arquivos, links públicos ou comentários.
- Denúncias mostra os casos em aberto e permite arquivar ou ocultar o conteúdo denunciado.
- Chat geral permite revisar e excluir as últimas 80 mensagens.

Os cargos são verificados no servidor a cada operação. Após uma mudança de cargo, use Atualizar para atualizar os controles imediatamente no aplicativo da pessoa.

## Presença, amigos e mensagens privadas

Com a conta conectada, abra Comunidade e clique no nome de um membro para enviar um pedido de amizade. Use Amigos → Pedidos para aceitar, recusar ou cancelar. Amigos permite iniciar uma conversa ou remover a amizade. Conversas mantém o histórico após a remoção, sem permitir novos envios. A janela carrega 50 mensagens por vez, até as mil mais recentes. O contador inclui pedidos recebidos e mensagens não lidas.

A presença online é visível para usuários autenticados. O app sinaliza a conexão a cada 30 segundos e a presença expira após 90 segundos sem sinal. O ponto verde indica conexão recente, sem garantir que a pessoa esteja olhando a tela.

O Supabase armazena o histórico. As políticas de acesso permitem leitura aos dois participantes. O painel administrativo do aplicativo não oferece acesso a mensagens privadas. Não há criptografia de ponta a ponta.

## Atualização automática

Ao abrir, e a cada 6 horas enquanto aberto, o aplicativo compara sua versão com o release mais recente de github.com/bigevilmods/ps2-hub. Se houver uma versão maior, ele baixa PS2-HUB.exe, confere o SHA-256 publicado no mesmo release e substitui o próprio arquivo. A nova versão passa a valer ao clicar em Reiniciar para atualizar ou na próxima abertura. O aplicativo precisa estar em uma pasta em que o usuário possa gravar. A versão 1.0.0 não tem esse recurso e precisa ser trocada manualmente uma vez.

O SHA-256 detecta downloads corrompidos, mas não substitui uma assinatura digital: quem controlar a conta do GitHub controla as atualizações. Mantenha a verificação em duas etapas ativa.

Para publicar uma versão, aumente version no Cargo.toml, compile para atualizar o Cargo.lock, faça commit e push e execute:

    powershell -ExecutionPolicy Bypass -File scripts/release.ps1 -Publish

O script compila sem gravar caminhos locais no executável e publica PS2-HUB.exe e PS2-HUB.exe.sha256. Sem -Publish, apenas gera os arquivos em dist.
