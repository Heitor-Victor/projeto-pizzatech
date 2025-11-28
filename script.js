// --- DADOS E CONFIGURAÇÕES ---

const receitas = {
    'calabresa': { 'Massa (un)': 1, 'Queijo (g)': 200, 'Calabresa (g)': 150, 'Molho (ml)': 50, 'Embalagem (un)': 1 },
    'mussarela': { 'Massa (un)': 1, 'Queijo (g)': 300, 'Molho (ml)': 50, 'Oregano (g)': 5, 'Embalagem (un)': 1 },
    'frango':    { 'Massa (un)': 1, 'Queijo (g)': 150, 'Frango (g)': 200, 'Catupiry (g)': 100, 'Embalagem (un)': 1 }
};

const estoquePadrao = {
    'Massa (un)': 50, 'Queijo (g)': 5000, 'Calabresa (g)': 2000,
    'Frango (g)': 2000, 'Catupiry (g)': 1000, 'Molho (ml)': 3000,
    'Oregano (g)': 200, 'Embalagem (un)': 50
};

// Carrega dados do LocalStorage ou inicia padrão
let estoque = JSON.parse(localStorage.getItem('estoquePizzaTech')) || {...estoquePadrao};
let pedidos = JSON.parse(localStorage.getItem('pedidosPizzaTech')) || [];

// --- NAVEGAÇÃO E INTERFACE ---

function showScreen(screenId) {
    // Esconde todas as telas
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    
    // Mostra a tela selecionada
    document.getElementById(screenId).classList.add('active');
    
    // Atualiza botões do menu
    const btnIndex = screenId === 'pedido' ? 0 : screenId === 'lista-pedidos' ? 1 : 2;
    document.querySelectorAll('.nav-btn')[btnIndex].classList.add('active');

    // Atualiza dados específicos de cada tela
    if(screenId === 'estoque') renderizarEstoqueEditavel();
    if(screenId === 'lista-pedidos') renderizarPedidos();
}

// --- FUNÇÕES DE PEDIDO ---

function realizarPedido() {
    const sabor = document.getElementById('sabor').value;
    const qtd = parseInt(document.getElementById('quantidade').value);
    const msgDiv = document.getElementById('mensagem-sistema');

    if (qtd <= 0) return alert("Quantidade inválida!");

    const receita = receitas[sabor];
    let podeFazer = true;
    let ingredienteFaltante = '';

    // 1. Verifica Estoque
    for (const [ingrediente, qtdNecessaria] of Object.entries(receita)) {
        if (estoque[ingrediente] < (qtdNecessaria * qtd)) {
            podeFazer = false;
            ingredienteFaltante = ingrediente;
            break;
        }
    }

    if (!podeFazer) {
        msgDiv.style.color = 'red';
        msgDiv.innerHTML = `❌ Falta: <strong>${ingredienteFaltante}</strong>!`;
        return;
    }

    // 2. Deduz do Estoque
    for (const [ingrediente, qtdNecessaria] of Object.entries(receita)) {
        estoque[ingrediente] -= (qtdNecessaria * qtd);
    }

    // 3. Cria Registro do Pedido
    const novoPedido = {
        id: Date.now(), // ID único baseado no tempo
        sabor: sabor,
        qtd: qtd,
        status: 'recebido', // recebido, preparando, pronto, entregue
        hora: new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})
    };
    pedidos.unshift(novoPedido); // Adiciona no início da lista

    // 4. Salva tudo
    localStorage.setItem('estoquePizzaTech', JSON.stringify(estoque));
    localStorage.setItem('pedidosPizzaTech', JSON.stringify(pedidos));
    
    msgDiv.style.color = 'green';
    msgDiv.innerHTML = `✅ Pedido Enviado para Cozinha!`;
    setTimeout(() => msgDiv.innerHTML = '', 3000);
}

function renderizarPedidos() {
    const container = document.getElementById('container-pedidos');
    container.innerHTML = '';

    if (pedidos.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #888;">Nenhum pedido na fila.</p>';
        return;
    }

    pedidos.forEach(p => {
        // Define cor da borda baseado no status
        let borderStyle = '5px solid #ccc';
        if (p.status === 'recebido') borderStyle = '5px solid #D32F2F'; // Vermelho
        if (p.status === 'preparando') borderStyle = '5px solid #FFC107'; // Amarelo
        if (p.status === 'pronto') borderStyle = '5px solid #2e7d32'; // Verde

        const html = `
            <div class="pedido-item" style="border-left: ${borderStyle}">
                <div class="pedido-header">
                    <span>#${p.id.toString().slice(-4)} - ${p.hora}</span>
                </div>
                <div class="pedido-info">
                    <strong>${p.qtd}x</strong> ${p.sabor.toUpperCase()}
                </div>
                <label style="font-size: 0.8rem;">Status do Pedido:</label>
                <select class="pedido-status-select" onchange="atualizarStatusPedido(${p.id}, this.value)">
                    <option value="recebido" ${p.status === 'recebido' ? 'selected' : ''}>🔴 Recebido</option>
                    <option value="preparando" ${p.status === 'preparando' ? 'selected' : ''}>🟡 Preparando</option>
                    <option value="pronto" ${p.status === 'pronto' ? 'selected' : ''}>🟢 Pronto / Saiu</option>
                </select>
            </div>
        `;
        container.innerHTML += html;
    });
}

function atualizarStatusPedido(id, novoStatus) {
    const pedidoIndex = pedidos.findIndex(p => p.id === id);
    if (pedidoIndex > -1) {
        pedidos[pedidoIndex].status = novoStatus;
        localStorage.setItem('pedidosPizzaTech', JSON.stringify(pedidos));
        renderizarPedidos(); // Re-renderiza para atualizar cores
    }
}

function limparHistorico() {
    // Mantém apenas pedidos que NÃO estão 'pronto'
    if(confirm("Remover pedidos finalizados da lista?")) {
        pedidos = pedidos.filter(p => p.status !== 'pronto');
        localStorage.setItem('pedidosPizzaTech', JSON.stringify(pedidos));
        renderizarPedidos();
    }
}

// --- FUNÇÕES DE ESTOQUE ---

function renderizarEstoqueEditavel() {
    const tbody = document.getElementById('tabela-estoque');
    tbody.innerHTML = '';

    for (const [item, qtd] of Object.entries(estoque)) {
        let status = '<span class="status-ok">OK</span>';
        if (qtd <= 0) status = '<span class="status-critical">ZERADO</span>';
        else if ((item.includes('g') && qtd < 500) || (item.includes('un') && qtd < 5)) 
            status = '<span class="status-low">BAIXO</span>';

        const tr = `
            <tr>
                <td>${item}</td>
                <td>
                    <input type="number" class="estoque-input" data-item="${item}" value="${qtd}" min="0">
                </td>
                <td>${status}</td>
            </tr>
        `;
        tbody.innerHTML += tr;
    }
}

function salvarEstoqueManual() {
    const inputs = document.querySelectorAll('.estoque-input');
    
    inputs.forEach(input => {
        const itemNome = input.getAttribute('data-item');
        const novoValor = parseInt(input.value);
        if (!isNaN(novoValor) && novoValor >= 0) {
            estoque[itemNome] = novoValor;
        }
    });

    localStorage.setItem('estoquePizzaTech', JSON.stringify(estoque));
    renderizarEstoqueEditavel(); // Atualiza status (Ok/Baixo/Zerado)
    alert("📦 Estoque atualizado manualmente com sucesso!");
}

// Inicializa na tela de pedido
renderizarEstoqueEditavel();