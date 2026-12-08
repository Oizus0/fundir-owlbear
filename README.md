# Fundir — primeira versão

Extensão independente para Owlbear Rodeo. Selecionar peças → Fundir → salvar a imagem na biblioteca → selecionar a imagem recém-criada. Não há prévia da composição. O seletor de pasta e o seletor da biblioteca são exigidos pelo fluxo da API: uploadImages não retorna o endereço da imagem enviada.

## Publicar

1. Crie um repositório chamado `fundir-owlbear` no GitHub e clone pelo GitHub Desktop.
2. Copie o conteúdo desta pasta para o repositório, incluindo `.github`.
3. Faça Commit e Push origin.
4. No GitHub, Settings → Pages → Source: GitHub Actions.
5. Aguarde o workflow Publicar Fundir terminar. Instale no Owlbear pelo endereço `https://SEU-USUARIO.github.io/fundir-owlbear/manifest.json`.

Não é necessário Node no computador para publicar. O workflow instala, testa e compila no GitHub. Para desenvolver: Node 22.12 ou superior, `npm ci`, `npm run dev`, `npm test`, `npm run build`.

## Uso

Somente o GM pode executar. Selecione duas ou mais peças, abra Fundir ou use o menu contextual. Escolha na biblioteca a imagem com o nome único informado pela extensão. Cancelar mantém as peças originais. O limite padrão é 4096 pixels no maior lado; é ajustável no painel. Uma imagem muito grande não necessariamente consome menos memória que os originais.

Selecione a imagem resultante e use **Desfazer fusão**. Os itens voltam à posição que tinham ao fundir, mesmo que a imagem fundida tenha sido movida depois. Não use o desfazer geral do Owlbear para tentar tratar a sequência como uma operação atômica: os passos de inserir/remover são separados.

## Backup e compatibilidade

O backup completo dos objetos é gravado em IndexedDB antes da remoção. Inclui identificadores, metadados, posições, estilos e vínculos attachedTo. Descendentes anexados são incluídos na seleção. Nunca são deixadas cópias ocultas dos originais na cena.

**Exporte o backup antes de limpar dados do navegador ou mudar de computador.** Outro GM ou navegador precisa importar esse arquivo para desfazer. A imagem na biblioteca, sozinha, não contém o backup. Guarde também os assets originais na biblioteca: o backup guarda os endereços, não cópias de todos os arquivos binários.

O princípio de guardar metadados e anexos foi estudado no [Persistent Tokens](https://github.com/desain/owlbear-persistence), particularmente PersistedToken.ts, applyPersisted.ts e processAttachments.ts. Esta implementação é independente. Não acessa o armazenamento privado dele e não exige sua instalação.

Dados externos às peças (estado da sala, banco de outra extensão, listas de iniciativa que limpam referências ao excluir peças) não podem ter restauração universal garantida. Guardar um item inteiro não impede outra extensão de reagir à exclusão. Teste numa cópia da cena antes de usar em peças de combate. A restauração preserva as referências originais sempre que esses sistemas ainda as mantiverem.

Se uma operação interromper após inserir a imagem, **Recuperar operação interrompida** restaura os originais e retira a imagem. Os backups permanecem disponíveis após desfazer. Em caso de IDs conflitantes, a extensão para sem sobrescrever os itens existentes.

## Tipos e limites desta versão

- Formas geométricas, linhas, curvas e caminhos vetoriais; imagens PNG/JPEG/WebP. PNG final com transparência.
- Caminhos cônicos são aproximados por segmentos finos; curvas suavizadas são reconstruídas por controles de Bézier. A fidelidade ao renderizador nativo ainda precisa de comparação na sala real.
- Imagens animadas não mantêm animação: não as selecione para esta ferramenta.
- Textos incorporados, texto rico, efeitos, luzes, paredes de névoa e tipos desconhecidos são recusados. Os originais não são removidos.
- A seleção precisa ter uma única camada e visibilidade uniforme. Isso inclui anexos; anexos de outra camada fazem a operação parar. Uma única imagem não pode ocupar múltiplas camadas.
- Peças não selecionadas intercaladas na ordem de sobreposição bloqueiam a operação, mesmo se estiverem distantes. Isso evita mudar silenciosamente a composição.
- A hospedagem dos assets deve permitir acesso CORS para exportar o canvas.
- Travamentos podem ter outras causas. Não há medição de ganho de RAM/FPS no Owlbear nesta versão.

## Validação

Testes de modelo cobrem anexos, metadados, conflitos de restauração, alterações concorrentes e resolução. Teste de navegador com SDK simulado cobre PNG/alfa, desfazer, cancelamento e recuperação de falha. Compilação de produção validada. Não houve teste em sala real nem validação de compatibilidade com extensões terceiras.
