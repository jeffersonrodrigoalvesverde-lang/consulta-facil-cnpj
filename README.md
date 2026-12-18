# A02 — Consulta Fácil CNPJ | versão 1.1

Etapa 3.1 — expansão da ficha cadastral. Projeto educacional em HTML, CSS e JavaScript puro, sem dependências ou banco de dados.

## Instalação no Windows

1. Faça uma cópia da pasta da versão 1.0 antes de atualizá-la.
2. Extraia o ZIP (botão direito > Extrair Tudo).
3. Abra a pasta interna `consulta-facil-cnpj` no VS Code (Arquivo > Abrir Pasta).
4. Clique com o botão direito em `index.html` > Open with Live Server.
5. Confirme se o cabeçalho mostra v1.1 e teste a consulta. Se necessário, atualize com Ctrl+F5.

## O que mudou

- Cadastro: identificação, raiz e ordem do CNPJ, tempo de atividade e dados da situação cadastral, natureza jurídica, porte, códigos e contagem do QSA.
- Fiscal: datas de opção e exclusão do Simples e MEI, tempo desde a opção pelo Simples, capital social e histórico de formas de tributação por ano (quando fornecido).
- CNAEs: atividade principal, contagem e tabela de atividades secundárias.
- Sócios e administradores: nome, qualificação e data de entrada na sociedade, quando informados.
- Localização: endereço, código IBGE, e-mail e até dois telefones cadastrais.
- Abas navegáveis com teclado, tabelas dinâmicas, tratamento de campos vazios e cópia ampliada da ficha.
- Mantidos: validação numérica e alfanumérica, consulta individual, tratamento de erros, limpeza e link para o comprovante oficial.

## Arquivos e conceitos

- `index.html`: formulário, cinco abas, painéis, listas e tabelas.
- `style.css`: layout responsivo e estados visuais das abas.
- `script.js`: máscara, validação módulo 11, requisição HTTP, tratamento de JSON, formatação, tabelas e eventos.
- `README.md`: instruções e testes.

Funções para estudar: `exibirEmpresa`, `preencherGrupo`, `preencherTabela`, `selecionarAba`, `tempoDecorrido` e `consultarCNPJ`.

## API

GET https://brasilapi.com.br/api/cnpj/v1/{cnpj}
- Documentação: https://brasilapi.com.br/docs#tag/CNPJ
- CNPJ alfanumérico: https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-alfanumerico

Não é necessária chave de API. Não foi adicionada outra integração. Não suponha disponibilidade ilimitada ou SLA; evite consultas em massa. A disponibilidade depende da API e da cobertura da base.

## Roteiro de testes manuais

- CNPJ numérico válido: 00.000.000/0001-91 (Banco do Brasil).
- CNPJ alfanumérico válido: 00.000.000/E08G-12; o cadastro pode não estar disponível na fonte.
- DV incorreto: 00.000.000/E08G-13. Também teste 00.000.000/0000-00, 123 e campo vazio.
- Clique nas cinco abas. Use Tab para focar a aba, e setas esquerda/direita para alternar.
- Compare os campos com a resposta da API em F12 > Network apenas para diagnóstico; não compartilhe o JSON completo.
- Verifique a diferença entre campo ausente, opção "Não" e valor zero.
- Copie a ficha e cole no Bloco de Notas. Nomes do QSA, telefones e e-mails não devem estar na cópia.
- Edite o CNPJ: a ficha anterior deve desaparecer. Teste Limpar.
- Com a página aberta, em F12 > Network, ative Offline, consulte e depois volte a Online.
- Reduza a janela para verificar a apresentação no celular.

## Limitações e privacidade

O site não emite certidões, não comprova regularidade fiscal, não consulta inscrição estadual e não determina o regime tributário vigente. Registros de formas de tributação são históricos; confirme as opções e demais dados em fontes oficiais. A data de consulta não é a data de atualização da base. O tempo desde a opção não comprova permanência ininterrupta no Simples.

Não há histórico de buscas, login, cadastro de clientes ou armazenamento local pela aplicação. O CNPJ consultado é enviado à BrasilAPI, cuja resposta integral chega ao navegador. A interface não mostra CPF, idade ou representantes dos sócios. A cópia não inclui nomes do QSA ou contatos. Isso reduz a exposição, mas não substitui controle de acesso e políticas de tratamento de dados pessoais e sigilo profissional. Não publique resultados de consultas.

## Próxima etapa

Etapa 4 — testes no navegador e validação manual.
