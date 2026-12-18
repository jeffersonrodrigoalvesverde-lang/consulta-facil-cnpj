// 1. Configuração e elementos.
const API = "https://brasilapi.com.br/api/cnpj/v1/";
const $ = id => document.getElementById(id);
const formulario = $("formulario");
const campo = $("cnpj");
const consultar = $("consultar");
const limpar = $("limpar");
const resultado = $("resultado");
const mensagem = $("mensagem");
const mensagemCopia = $("mensagem-copia");
let textoCopiar = "";
const abas = ["cadastro", "fiscal", "atividades", "socios", "localizacao"];

// 2. Normalização, máscara e validação dos dois formatos de CNPJ.
function normalizarCNPJ(texto) {
    const limpo = texto.trim().toUpperCase();
    // Somente CNPJ sem pontuação ou com a máscara completa.
    if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(limpo) &&
        !/^[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-[0-9]{2}$/.test(limpo)) {
        return "";
    }
    return limpo.replace(/[.\/-]/g, "");
}

function formatarCNPJ(cnpj) {
    return cnpj.replace(/^(.{2})(.+)$/, "$1.$2")
        .replace(/^(.{2}\..{3})(.+)$/, "$1.$2")
        .replace(/^(.{2}\..{3}\..{3})(.+)$/, "$1/$2")
        .replace(/^(.{2}\..{3}\..{3}\/.{4})(.+)$/, "$1-$2");
}

// A Receita Federal usa módulo 11, com o valor ASCII - 48.
function calcularDV(base, pesos) {
    let soma = 0;
    for (let i = 0; i < base.length; i++) {
        soma += (base.charCodeAt(i) - 48) * pesos[i];
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
}

function validarCNPJ(cnpj) {
    if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) return false;
    // Rejeita sequências numéricas repetidas, inclusive zeros.
    if (/^(\d)\1{13}$/.test(cnpj)) return false;
    const base = cnpj.slice(0, 12);
    const dv1 = calcularDV(base, [5,4,3,2,9,8,7,6,5,4,3,2]);
    const dv2 = calcularDV(base + dv1, [6,5,4,3,2,9,8,7,6,5,4,3,2]);
    return cnpj.slice(12) === String(dv1) + String(dv2);
}

// 3. Formatação dos campos recebidos. Ausência não significa zero ou "não".
function texto(valor) {
    if (typeof valor !== "string" && typeof valor !== "number") return "Não informado";
    return String(valor).trim() || "Não informado";
}
function dataBrasileira(valor) {
    if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return "Não informado";
    const data = new Date(valor + "T00:00:00Z");
    if (!Number.isFinite(data.getTime()) || data.toISOString().slice(0,10) !== valor) return "Não informado";
    return valor.split("-").reverse().join("/");
}
function moeda(valor) {
    if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) return "Não informado";
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}
function opcao(valor) {
    if (valor === true) return "Sim";
    if (valor === false) return "Não";
    return "Não informado";
}
function formatarCEP(valor) {
    const cep = texto(valor);
    return /^\d{8}$/.test(cep) ? cep.replace(/^(\d{5})(\d{3})$/, "$1-$2") : cep;
}
function formatarCNAE(valor) {
    const codigo = texto(valor);
    return /^\d{7}$/.test(codigo) ? codigo.replace(/^(\d{4})(\d)(\d{2})$/, "$1-$2/$3") : codigo;
}

// Duração em anos e meses completos, sem arredondar a idade.
function tempoDecorrido(valor, hoje = new Date()) {
    if (dataBrasileira(valor) === "Não informado") return "Não informado";
    const [ano, mes, dia] = valor.split("-").map(Number);
    const atual = [hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate()];
    if (ano > atual[0] || (ano === atual[0] &&
        (mes > atual[1] || (mes === atual[1] && dia > atual[2])))) return "Data futura";
    let meses = (atual[0] - ano) * 12 + atual[1] - mes;
    if (atual[2] < dia) meses--;
    const anos = Math.floor(meses / 12);
    const restantes = meses % 12;
    if (meses === 0) return "Menos de 1 mês";
    return [anos ? anos + (anos === 1 ? " ano" : " anos") : "",
        restantes ? restantes + (restantes === 1 ? " mês" : " meses") : ""]
        .filter(Boolean).join(" e ");
}

// Uma lista ausente não deve ser confundida com uma lista vazia.
function listaDeObjetos(valor) {
    return Array.isArray(valor) ? valor.filter(item => item && typeof item === "object" && !Array.isArray(item)) : [];
}
function contagemLista(original, itens) {
    if (!Array.isArray(original)) return "Não informado";
    if (original.length > 0 && itens.length === 0) return "Não informado";
    return String(itens.length);
}

// 4.1. Abas acessíveis. Apenas o painel selecionado fica visível.
function selecionarAba(nome, focar = false) {
    for (const aba of abas) {
        const selecionada = aba === nome;
        $("aba-" + aba).setAttribute("aria-selected", String(selecionada));
        $("aba-" + aba).tabIndex = selecionada ? 0 : -1;
        $("painel-" + aba).hidden = !selecionada;
    }
    if (focar) $("aba-" + nome).focus();
}
for (const [indice, aba] of abas.entries()) {
    $("aba-" + aba).addEventListener("click", () => selecionarAba(aba));
    $("aba-" + aba).addEventListener("keydown", evento => {
        let novo = indice;
        if (evento.key === "ArrowRight") novo = (indice + 1) % abas.length;
        else if (evento.key === "ArrowLeft") novo = (indice + abas.length - 1) % abas.length;
        else if (evento.key === "Home") novo = 0;
        else if (evento.key === "End") novo = abas.length - 1;
        else return;
        evento.preventDefault();
        selecionarAba(abas[novo], true);
    });
}
// 4. Atualizar a interface, sem interpretar texto externo como HTML.
function avisar(textoMensagem, erro = false) {
    mensagem.textContent = textoMensagem;
    mensagem.classList.toggle("erro", erro);
}
function ocultarResultado() {
    resultado.hidden = true;
    textoCopiar = "";
    // Remover os dados anteriores também do DOM.
    for (const id of ["razao","fantasia","situacao","consulta-data","mensagem-copia","qsa-contagem"]) $(id).textContent = "";
    for (const id of ["identificacao-dados","complementares-dados","principal-dados","tributos-dados","endereco-dados","contatos-dados","cnaes","regimes","socios"]) $(id).replaceChildren();
    $("tabela-cnaes").hidden = true;
    $("sem-cnaes").hidden = true;
    for (const id of ["tabela-regimes","sem-regimes","tabela-socios","sem-socios"]) $(id).hidden = true;
    selecionarAba("cadastro");
    mensagemCopia.classList.remove("erro");
    avisar("");
    campo.removeAttribute("aria-invalid");
}
function carregando(ativo) {
    for (const elemento of [campo, consultar, limpar]) elemento.disabled = ativo;
    consultar.textContent = ativo ? "Consultando..." : "Consultar empresa";
}
function preencherGrupo(id, campos) {
    const lista = $(id);
    lista.replaceChildren();
    for (const [rotulo, valor] of campos) {
        const div = document.createElement("div");
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = rotulo;
        dd.textContent = valor;
        div.append(dt, dd);
        lista.append(div);
    }
}

// Gerador de tabelas reutilizável. Nenhum dado externo vira HTML.
function preencherTabela(corpoId, tabelaId, vazioId, linhas, listaOriginal) {
    const corpo = $(corpoId);
    corpo.replaceChildren();
    for (const valores of linhas) {
        const linha = document.createElement("tr");
        for (const valor of valores) {
            const celula = document.createElement("td");
            celula.textContent = valor;
            linha.append(celula);
        }
        corpo.append(linha);
    }
    $(tabelaId).hidden = linhas.length === 0;
    const vazio = $(vazioId);
    vazio.hidden = linhas.length !== 0;
    vazio.textContent = Array.isArray(listaOriginal) && listaOriginal.length === 0
        ? "Nenhum registro retornado pela fonte." : "Não informado pela fonte.";
}

// 5. Consultar apenas o CNPJ solicitado, sem gravar ou registrar o JSON completo.
async function consultarCNPJ(cnpj) {
    const resposta = await fetch(API + encodeURIComponent(cnpj), {
        signal: AbortSignal.timeout(12000)
    });
    if (resposta.status === 404) throw new Error("CNPJ não encontrado na base consultada.");
    if (resposta.status === 429) throw new Error("Limite de consultas atingido. Aguarde antes de tentar novamente.");
    if (resposta.status === 400) throw new Error("O serviço rejeitou o CNPJ informado.");
    if (!resposta.ok) throw new Error("Serviço indisponível (HTTP " + resposta.status + "). Tente novamente.");
    const dados = await resposta.json();
    if (!dados || typeof dados !== "object" ||
        typeof dados.cnpj !== "string" ||
        normalizarCNPJ(dados.cnpj) !== cnpj ||
        typeof dados.razao_social !== "string" || !dados.razao_social.trim()) {
        throw new Error("A API retornou dados inesperados.");
    }
    return dados;
}

// 6. Transformar o JSON em ficha cadastral.
function exibirEmpresa(dados, cnpj) {
    const razao = texto(dados.razao_social);
    const fantasia = texto(dados.nome_fantasia);
    const situacao = texto(dados.descricao_situacao_cadastral);
    $("razao").textContent = razao;
    $("fantasia").textContent = "Nome fantasia: " + fantasia;
    $("situacao").textContent = situacao;
    $("situacao").className = "situacao";
    if (situacao.toUpperCase() === "ATIVA") $("situacao").classList.add("ativa");
    else if (["BAIXADA","INAPTA","SUSPENSA","NULA"].includes(situacao.toUpperCase())) $("situacao").classList.add("alerta");

    const secundarios = listaDeObjetos(dados.cnaes_secundarios)
        .filter(item => /^\d{7}$/.test(String(item.codigo)))
        .map(item => [formatarCNAE(item.codigo), texto(item.descricao)]);
    const socios = listaDeObjetos(dados.qsa)
        .filter(item => [item.nome_socio, item.qualificacao_socio, item.data_entrada_sociedade].some(v => typeof v === "string" && v.trim()))
        .map(item => [texto(item.nome_socio), texto(item.qualificacao_socio), dataBrasileira(item.data_entrada_sociedade)]);
    const regimes = listaDeObjetos(dados.regime_tributario)
        .filter(item => [item.ano, item.forma_de_tributacao, item.quantidade_de_escrituracoes].some(v => v !== null && v !== undefined && v !== ""))
        .sort((a,b) => (Number(b.ano) || 0) - (Number(a.ano) || 0))
        .map(item => [texto(item.ano), texto(item.forma_de_tributacao), texto(item.quantidade_de_escrituracoes)]);
    const identificacao = [
        ["CNPJ", formatarCNPJ(cnpj)],
        ["Raiz do CNPJ", cnpj.slice(0,8)],
        ["Ordem do estabelecimento", cnpj.slice(8,12)],
        ["Matriz / filial", texto(dados.descricao_identificador_matriz_filial)],
        ["Data de abertura", dataBrasileira(dados.data_inicio_atividade)],
        ["Tempo de atividade (desde a abertura)", tempoDecorrido(dados.data_inicio_atividade)],
        ["Natureza jurídica", texto(dados.natureza_juridica)],
        ["Porte", texto(dados.porte)],
        ["Registros do QSA retornados", contagemLista(dados.qsa, socios)]
    ];
    const complementares = [
        ["Código da situação cadastral", texto(dados.situacao_cadastral)],
        ["Data da situação cadastral", dataBrasileira(dados.data_situacao_cadastral)],
        ["Tempo na situação cadastral", tempoDecorrido(dados.data_situacao_cadastral)],
        ["Motivo da situação cadastral", texto(dados.descricao_motivo_situacao_cadastral)],
        ["Código do motivo", texto(dados.motivo_situacao_cadastral)],
        ["Situação especial", texto(dados.situacao_especial)],
        ["Data da situação especial", dataBrasileira(dados.data_situacao_especial)],
        ["Código da natureza jurídica", texto(dados.codigo_natureza_juridica)],
        ["Código do porte", texto(dados.codigo_porte)],
        ["Código da qualificação do responsável", texto(dados.qualificacao_do_responsavel)],
        ["Ente federativo responsável", texto(dados.ente_federativo_responsavel)]
    ];
    const principal = [
        ["CNAE principal", formatarCNAE(dados.cnae_fiscal)],
        ["Descrição", texto(dados.cnae_fiscal_descricao)],
        ["CNAEs secundários retornados", contagemLista(dados.cnaes_secundarios, secundarios)]
    ];
    const tributos = [
        ["Capital social", moeda(dados.capital_social)],
        ["Opção pelo Simples Nacional", opcao(dados.opcao_pelo_simples)],
        ["Data de opção pelo Simples", dataBrasileira(dados.data_opcao_pelo_simples)],
        ["Data de exclusão do Simples", dataBrasileira(dados.data_exclusao_do_simples)],
        ["Tempo desde a data de opção pelo Simples", tempoDecorrido(dados.data_opcao_pelo_simples)],
        ["Opção pelo MEI", opcao(dados.opcao_pelo_mei)],
        ["Data de opção pelo MEI", dataBrasileira(dados.data_opcao_pelo_mei)],
        ["Data de exclusão do MEI", dataBrasileira(dados.data_exclusao_do_mei)]
    ];
    const logradouro = [dados.descricao_tipo_de_logradouro, dados.logradouro]
        .filter(v => typeof v === "string" && v.trim()).join(" ");
    const enderecoCompleto = [logradouro, dados.numero, dados.complemento, dados.bairro, dados.municipio, dados.uf,
        dados.cep ? formatarCEP(dados.cep) : ""].filter(v => (typeof v === "string" || typeof v === "number") && String(v).trim()).join(", ");
    const endereco = [
        ["Logradouro", texto(logradouro)],
        ["Número", texto(dados.numero)],
        ["Complemento", texto(dados.complemento)],
        ["Bairro", texto(dados.bairro)],
        ["Município", texto(dados.municipio)],
        ["UF", texto(dados.uf)],
        ["CEP", formatarCEP(dados.cep)],
        ["Código IBGE do município", texto(dados.codigo_municipio_ibge)],
        ["Endereço cadastral combinado", texto(enderecoCompleto)]
    ];
    const contatos = [
        ["E-mail cadastral", texto(dados.email)],
        ["Telefone cadastral 1", texto(dados.ddd_telefone_1)],
        ["Telefone cadastral 2", texto(dados.ddd_telefone_2)]
    ];
    preencherGrupo("identificacao-dados", identificacao);
    preencherGrupo("complementares-dados", complementares);
    preencherGrupo("principal-dados", principal);
    preencherGrupo("tributos-dados", tributos);
    preencherGrupo("endereco-dados", endereco);
    preencherGrupo("contatos-dados", contatos);
    preencherTabela("cnaes", "tabela-cnaes", "sem-cnaes", secundarios, dados.cnaes_secundarios);
    preencherTabela("regimes", "tabela-regimes", "sem-regimes", regimes, dados.regime_tributario);
    preencherTabela("socios", "tabela-socios", "sem-socios", socios, dados.qsa);
    $("qsa-contagem").textContent = "Registros retornados: " + contagemLista(dados.qsa, socios) + ".";
    selecionarAba("cadastro");

    const consultaEm = new Date().toLocaleString("pt-BR");
    $("consulta-data").textContent = "Consulta realizada em: " + consultaEm + " (não é a data de atualização da base).";
    // Copiar apenas os campos mostrados, sem o JSON integral, QSA ou contatos.
    const linhas = [
        "Consulta Fácil CNPJ", "Razão social: " + razao,
        "Nome fantasia: " + fantasia, "Situação cadastral: " + situacao,
        ...[...identificacao, ...complementares, ...principal, ...tributos, ...endereco].map(([r,v]) => r + ": " + v),
        "CNAEs secundários:", ...(secundarios.length ? secundarios.map(([c,d]) => c + " — " + d) : ["Não informados pela fonte."]),
        "Histórico de formas de tributação (não comprova regime vigente):",
        ...(regimes.length ? regimes.map(([a,f,q]) => a + " — " + f + " — escriturações: " + q) : ["Não informados pela fonte."]),
        "QSA e contatos não incluídos na cópia.",
        "Fonte: BrasilAPI", "Consulta realizada em: " + consultaEm,
        "Consulta informativa; não substitui comprovantes oficiais."
    ];
    textoCopiar = linhas.join("\n");
    resultado.hidden = false;
}

// 7. Eventos do formulário, máscara, limpeza e cópia.
campo.addEventListener("input", () => {
    ocultarResultado();
    // Ao digitar, aplicar a máscara apenas se a entrada estiver em formato permitido.
    const entrada = campo.value.toUpperCase();
    const semMascara = entrada.replace(/[.\/-]/g, "");
    campo.value = /^[A-Z0-9.\/-]*$/.test(entrada) && semMascara.length <= 14
        ? formatarCNPJ(semMascara) : entrada;
});

formulario.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (consultar.disabled) return;
    ocultarResultado();
    const cnpj = normalizarCNPJ(campo.value);
    if (!validarCNPJ(cnpj)) {
        campo.setAttribute("aria-invalid", "true");
        avisar("Informe um CNPJ válido, numérico ou alfanumérico, com os dígitos verificadores corretos.", true);
        campo.focus();
        return;
    }
    campo.value = formatarCNPJ(cnpj);
    carregando(true);
    avisar("Consultando empresa...");
    try {
        const dados = await consultarCNPJ(cnpj);
        exibirEmpresa(dados, cnpj);
        avisar("Consulta concluída.");
    } catch (erro) {
        ocultarResultado();
        const textoErro = erro.name === "TimeoutError" ? "A consulta demorou a responder. Tente novamente."
            : erro instanceof TypeError ? "Não foi possível conectar à API. Verifique a internet."
            : erro.message;
        avisar(textoErro, true);
    } finally {
        carregando(false);
    }
});

limpar.addEventListener("click", () => {
    campo.value = "";
    ocultarResultado();
    campo.focus();
});
$("copiar").addEventListener("click", async () => {
    if (!textoCopiar) return;
    try {
        await navigator.clipboard.writeText(textoCopiar);
        mensagemCopia.textContent = "Dados copiados!";
        mensagemCopia.classList.remove("erro");
    } catch {
        mensagemCopia.textContent = "Não foi possível copiar. Selecione os dados manualmente.";
        mensagemCopia.classList.add("erro");
    }
});
