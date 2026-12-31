# Fundir 0.2.3 para Owlbear Rodeo

Como GM, selecione pelo menos dois desenhos de quaisquer camadas. Use **Fundir** no menu da seleção ou **Fundir seleção** no painel. Faça o primeiro teste numa cópia da cena.

## Seleção incompleta

Se faltarem itens, o Fundir repete a leitura, consulta os identificadores e verifica os itens locais. Se ainda houver itens indisponíveis, ele seleciona apenas os compartilhados encontrados e informa as quantidades. Clique em Fundir novamente para usar essa seleção. A primeira tentativa não remove desenhos.

## Desenhos

O resultado fica na cena, sem abrir a biblioteca. Cada traçado compatível vira um subcaminho independente. A extensão mantém os contornos internos sem aplicar Join ou Trim. Traços opacos iguais sem preenchimento podem cruzar. Cores, espessuras, preenchimentos, sobreposições, curvas suavizadas, escalas desiguais e objetos intercalados podem exigir partes vinculadas. Cada bloco combinado comporta até 4 mil comandos. A mensagem final mostra quantos itens ficaram. Se todos precisarem de estilos diferentes, a quantidade pode continuar igual.

Os desenhos são combinados por camada e visibilidade, com uma única operação de desfazer. Camadas técnicas, itens com metadados do Smoke & Spectre e suas cadeias de anexos são preservados fora da fusão. Imagens em seleções com várias camadas ou visibilidades ficam vinculadas, sem gerar PNG. Quando há imagens em um único grupo, o fluxo anterior gera um PNG e usa a biblioteca. Confira o nome da imagem antes de confirmar.

## Desfazer e trocar de computador

Selecione a fusão e clique em **Desfazer fusão**. Os itens retornam às posições anteriores à fusão, com seus identificadores, metadados e anexos originais. Alterações feitas nas partes fundidas são descartadas. Dados gerenciados externamente por outras extensões podem não voltar.

O backup fica no navegador do GM. Em **Backup e recuperação**, exporte os backups antes de trocar de perfil ou computador. Importe o arquivo no novo navegador para desfazer fusões antigas. Guarde o arquivo em local privado. Se a operação for interrompida, use **Recuperar operação interrompida** na mesma cena.

## Publicação

Copie o conteúdo da pasta para a raiz de Oizus0/fundir-owlbear e publique na branch main. Em Settings → Pages, use GitHub Actions. Depois da publicação, use [o manifesto](https://oizus0.github.io/fundir-owlbear/manifest.json).

Para desenvolver com Node 22 atualizado, execute `npm ci`, `npm test` e `npm run build`. O teste opcional `node tests/browser.mjs` usa Microsoft Edge e simula a comunicação com o Owlbear. Valide na sala o aspecto dos desenhos, a movimentação e o desfazer antes de aplicar em um mapa grande.
