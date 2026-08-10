const STORAGE_KEYS = {
    products: "inventory-manager:products",
    sales: "inventory-manager:sales",
    stockMovements: "inventory-manager:stock-movements",
    cashRegisters: "inventory-manager:cash-registers",
    cashTransactions: "inventory-manager:cash-transactions",
    cashClosings: "inventory-manager:cash-closings"
};

const initialProducts = [
    { id: 1, name: "Teclado Mecânico", description: "Teclado USB ABNT2", sku: "ELE-001", gtin: "7891000000011", category: "ELETRONICOS", stockQuantity: 18, minStockQuantity: 10, status: "ACTIVE", price: 189.90 },
    { id: 2, name: "Mouse Óptico", description: "Mouse USB 1200 DPI", sku: "ELE-002", gtin: "7891000000028", category: "ELETRONICOS", stockQuantity: 8, minStockQuantity: 10, status: "ACTIVE", price: 49.90 },
    { id: 3, name: "Café Tradicional", description: "Pacote de café 500 g", sku: "ALI-014", gtin: "7891000000035", category: "ALIMENTOS", stockQuantity: 32, minStockQuantity: 15, status: "ACTIVE", price: 18.50 },
    { id: 4, name: "Água Mineral", description: "Garrafa sem gás 500 ml", sku: "BEB-021", gtin: "7891000000042", category: "BEBIDAS", stockQuantity: 6, minStockQuantity: 20, status: "ACTIVE", price: 3.50 },
    { id: 5, name: "Detergente Neutro", description: "Frasco de 500 ml", sku: "LIM-008", gtin: "7891000000059", category: "LIMPEZA", stockQuantity: 25, minStockQuantity: 10, status: "ACTIVE", price: 4.75 },
    { id: 6, name: "Cabo HDMI", description: "Cabo HDMI 2.0 com 2 metros", sku: "ELE-019", gtin: "7891000000066", category: "ELETRONICOS", stockQuantity: 0, minStockQuantity: 10, status: "INACTIVE", price: 34.90 },
    { id: 7, name: "Cabo USB-C", description: "Cabo USB-C reforçado", sku: "ELE-024", gtin: "7891000000073", category: "ELETRONICOS", stockQuantity: 14, minStockQuantity: 8, status: "ACTIVE", price: 29.90 },
    { id: 8, name: "Refrigerante Cola", description: "Garrafa de 2 litros", sku: "BEB-030", gtin: "7891000000080", category: "BEBIDAS", stockQuantity: 20, minStockQuantity: 10, status: "ACTIVE", price: 8.90 },
    { id: 9, name: "Biscoito Integral", description: "Pacote de 200 g", sku: "ALI-027", gtin: "7891000000097", category: "ALIMENTOS", stockQuantity: 16, minStockQuantity: 8, status: "ACTIVE", price: 6.80 }
];

export class InventoryError extends Error {
    constructor(code, message) {
        super(message);
        this.name = "InventoryError";
        this.code = code;
    }
}

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
}

function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("inventory-manager:change", { detail: { key } }));
}

function nextId(records) {
    return Math.max(0, ...records.map((record) => Number(record.id) || 0)) + 1;
}

function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function toCents(value) {
    return Math.round(Number(value || 0) * 100);
}

function normalizeSale(sale) {
    if (Array.isArray(sale.payments)) return sale;

    const amount = roundMoney(sale.total);
    const amountReceived = roundMoney(sale.amountPaid ?? amount);
    return {
        ...sale,
        payments: sale.paymentMethod ? [{
            paymentMethod: sale.paymentMethod,
            amount,
            amountReceived,
            changeAmount: roundMoney(sale.changeAmount ?? Math.max(0, amountReceived - amount))
        }] : []
    };
}

export function getProducts() {
    const products = readStorage(STORAGE_KEYS.products, null);
    if (products) return products;
    writeStorage(STORAGE_KEYS.products, initialProducts);
    return initialProducts;
}

export function saveProduct(product, productId = null) {
    const products = getProducts();
    const normalizedSku = product.sku.trim().toUpperCase();
    const duplicated = products.some((item) => item.sku.toUpperCase() === normalizedSku && item.id !== productId);

    if (duplicated) {
        throw new InventoryError("DUPLICATED_SKU", `Já existe um produto com o SKU ${normalizedSku}.`);
    }

    if (productId) {
        const updated = products.map((item) => item.id === productId
            ? {
                ...item,
                ...product,
                sku: normalizedSku,
                minStockQuantity: Number(product.minStockQuantity),
                price: roundMoney(product.price)
            }
            : item);
        writeStorage(STORAGE_KEYS.products, updated);
        return updated.find((item) => item.id === productId);
    }

    const created = {
        id: nextId(products),
        ...product,
        sku: normalizedSku,
        gtin: product.gtin?.trim() || "",
        minStockQuantity: Number(product.minStockQuantity),
        stockQuantity: 0,
        status: "ACTIVE",
        price: roundMoney(product.price)
    };
    writeStorage(STORAGE_KEYS.products, [created, ...products]);
    return created;
}

export function toggleProductStatus(productId) {
    const products = getProducts().map((product) => product.id === productId
        ? { ...product, status: product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }
        : product);
    writeStorage(STORAGE_KEYS.products, products);
    return products;
}

export function findProductByCode(code) {
    const normalized = String(code).trim().toUpperCase();
    return getProducts().find((product) =>
        product.sku.toUpperCase() === normalized || String(product.gtin || "").toUpperCase() === normalized
    ) || null;
}

export function getSales() {
    return readStorage(STORAGE_KEYS.sales, []).map(normalizeSale);
}

function normalizeStockMovement(movement) {
    const saleMatch = String(movement.observation || "").match(/Venda #(\d+)/i);
    const origin = movement.origin || (saleMatch ? "SALE" : "MANUAL");
    return {
        ...movement,
        origin,
        movementReason: movement.movementReason || (origin === "SALE" ? "SALE" : "OTHER"),
        referenceType: movement.referenceType || (origin === "SALE" ? "SALE" : null),
        referenceId: movement.referenceId ?? (saleMatch ? Number(saleMatch[1]) : null),
        previousStockQuantity: movement.previousStockQuantity ?? null,
        resultingStockQuantity: movement.resultingStockQuantity ?? null
    };
}

export function getStockMovements() {
    return readStorage(STORAGE_KEYS.stockMovements, []).map(normalizeStockMovement);
}

export function registerStockMovement({ productId, movementType, quantity, observation, movementReason }) {
    const products = getProducts();
    const product = products.find((item) => item.id === productId);
    const normalizedQuantity = Number(quantity);

    if (!product) {
        throw new InventoryError("PRODUCT_NOT_FOUND", "Selecione um produto válido.");
    }
    if (!Number.isInteger(normalizedQuantity) || normalizedQuantity <= 0) {
        throw new InventoryError("INVALID_QUANTITY", "Informe uma quantidade inteira maior que zero.");
    }
    if (movementType === "EXIT" && normalizedQuantity > product.stockQuantity) {
        throw new InventoryError("INSUFFICIENT_STOCK", `Estoque insuficiente. Disponível: ${product.stockQuantity} unidade(s).`);
    }

    const validReasons = new Set(["PURCHASE", "RETURN", "ADJUSTMENT", "LOSS", "DAMAGE", "INTERNAL_USE", "OTHER"]);
    const normalizedReason = movementReason || (movementType === "ENTRY" ? "PURCHASE" : "OTHER");
    if (!validReasons.has(normalizedReason)) {
        throw new InventoryError("INVALID_STOCK_MOVEMENT_REASON", "Selecione um motivo válido para a movimentação.");
    }

    const normalizedObservation = observation?.trim() || "";
    if (["LOSS", "DAMAGE", "ADJUSTMENT", "OTHER"].includes(normalizedReason) && !normalizedObservation) {
        throw new InventoryError("STOCK_MOVEMENT_OBSERVATION_REQUIRED", "Informe uma observação para justificar esta movimentação.");
    }

    const movements = getStockMovements();
    const delta = movementType === "ENTRY" ? normalizedQuantity : -normalizedQuantity;
    const resultingStockQuantity = product.stockQuantity + delta;
    const movement = {
        id: nextId(movements),
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity: normalizedQuantity,
        movementType,
        origin: "MANUAL",
        movementReason: normalizedReason,
        referenceType: null,
        referenceId: null,
        previousStockQuantity: product.stockQuantity,
        resultingStockQuantity,
        observation: normalizedObservation || "Sem observação",
        movementDate: new Date().toISOString()
    };
    const updatedProducts = products.map((item) => item.id === productId
        ? { ...item, stockQuantity: resultingStockQuantity }
        : item);

    writeStorage(STORAGE_KEYS.products, updatedProducts);
    writeStorage(STORAGE_KEYS.stockMovements, [movement, ...movements]);
    return movement;
}

export function getCashRegisters() {
    return readStorage(STORAGE_KEYS.cashRegisters, []);
}

export function getOpenCashRegister() {
    return getCashRegisters().find((cashRegister) => cashRegister.cashRegisterStatus === "OPEN") || null;
}

export function openCashRegister(openingBalance) {
    const cashRegisters = getCashRegisters();
    if (cashRegisters.some((cashRegister) => cashRegister.cashRegisterStatus === "OPEN")) {
        throw new InventoryError("CASH_REGISTER_ALREADY_OPEN", "Já existe um caixa aberto.");
    }

    const balance = roundMoney(openingBalance);
    if (!Number.isFinite(balance) || balance < 0) {
        throw new InventoryError("INVALID_OPENING_BALANCE", "Informe um saldo de abertura válido.");
    }

    const cashRegister = {
        id: nextId(cashRegisters),
        cashRegisterStatus: "OPEN",
        openedAt: new Date().toISOString(),
        openingBalance: balance,
        closedAt: null
    };
    writeStorage(STORAGE_KEYS.cashRegisters, [cashRegister, ...cashRegisters]);
    return cashRegister;
}

export function getCashRegisterSummary(cashRegisterId) {
    const cashRegister = getCashRegisters().find((item) => item.id === cashRegisterId);
    const registerSales = getSales().filter((sale) => sale.cashRegisterId === cashRegisterId);
    const transactions = getCashTransactions(cashRegisterId);
    const summary = {
        totalPix: 0,
        totalCash: 0,
        totalDebit: 0,
        totalCredit: 0,
        totalAmount: 0,
        salesCount: registerSales.length,
        supplies: 0,
        withdrawals: 0,
        expectedCashBalance: 0
    };

    registerSales.forEach((sale) => {
        sale.payments.forEach((payment) => {
            if (payment.paymentMethod === "PIX") summary.totalPix += payment.amount;
            if (payment.paymentMethod === "CASH") summary.totalCash += payment.amount;
            if (payment.paymentMethod === "DEBIT_CARD") summary.totalDebit += payment.amount;
            if (payment.paymentMethod === "CREDIT_CARD") summary.totalCredit += payment.amount;
        });
        summary.totalAmount += sale.total;
    });

    transactions.forEach((transaction) => {
        if (transaction.type === "SUPPLY") summary.supplies += transaction.amount;
        if (transaction.type === "WITHDRAWAL") summary.withdrawals += transaction.amount;
    });

    summary.expectedCashBalance = (cashRegister?.openingBalance || 0)
        + summary.totalCash
        + summary.supplies
        - summary.withdrawals;

    Object.keys(summary).forEach((key) => {
        if (key !== "salesCount") summary[key] = roundMoney(summary[key]);
    });
    return summary;
}

export function getCashTransactions(cashRegisterId = null) {
    const transactions = readStorage(STORAGE_KEYS.cashTransactions, []);
    return cashRegisterId === null
        ? transactions
        : transactions.filter((transaction) => transaction.cashRegisterId === cashRegisterId);
}

export function registerCashTransaction({ cashTransactionType, amount, reason }) {
    const cashRegister = getOpenCashRegister();
    if (!cashRegister) {
        throw new InventoryError("CASH_REGISTER_NOT_OPEN", "Não existe um caixa aberto.");
    }
    if (!["SUPPLY", "WITHDRAWAL"].includes(cashTransactionType)) {
        throw new InventoryError("INVALID_CASH_TRANSACTION_TYPE", "Selecione uma operação de caixa válida.");
    }

    const normalizedAmount = roundMoney(amount);
    if (!Number.isFinite(normalizedAmount) || normalizedAmount < 0.01) {
        throw new InventoryError("INVALID_CASH_TRANSACTION_AMOUNT", "Informe um valor mínimo de R$ 0,01.");
    }

    const normalizedReason = reason?.trim() || "";
    if (!normalizedReason) {
        throw new InventoryError("CASH_TRANSACTION_REASON_REQUIRED", "Informe o motivo da operação.");
    }
    if (normalizedReason.length > 255) {
        throw new InventoryError("CASH_TRANSACTION_REASON_TOO_LONG", "O motivo deve ter no máximo 255 caracteres.");
    }

    const summary = getCashRegisterSummary(cashRegister.id);
    if (cashTransactionType === "WITHDRAWAL" && normalizedAmount > summary.expectedCashBalance) {
        throw new InventoryError("INSUFFICIENT_CASH_BALANCE", "Saldo insuficiente para realizar a sangria.");
    }

    const transactions = getCashTransactions();
    const transaction = {
        id: nextId(transactions),
        cashRegisterId: cashRegister.id,
        type: cashTransactionType,
        amount: normalizedAmount,
        reason: normalizedReason,
        createdAt: new Date().toISOString()
    };

    writeStorage(STORAGE_KEYS.cashTransactions, [transaction, ...transactions]);
    return transaction;
}

export function registerSale({ items, paymentsRequests }) {
    const cashRegister = getOpenCashRegister();
    if (!cashRegister) {
        throw new InventoryError("CASH_REGISTER_NOT_OPEN", "Não existe um caixa aberto.");
    }
    if (!items?.length) {
        throw new InventoryError("EMPTY_SALE", "Adicione pelo menos um produto ao carrinho.");
    }

    const products = getProducts();
    const saleItems = items.map(({ productId, quantity }) => {
        const product = products.find((item) => item.id === productId);
        if (!product || product.status !== "ACTIVE") {
            throw new InventoryError("PRODUCT_UNAVAILABLE", "Um dos produtos não está mais disponível.");
        }
        if (quantity > product.stockQuantity) {
            throw new InventoryError("INSUFFICIENT_STOCK", `Estoque insuficiente para ${product.name}. Disponível: ${product.stockQuantity}.`);
        }
        return {
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            quantity,
            unitPrice: product.price,
            subTotal: roundMoney(product.price * quantity)
        };
    });

    const total = roundMoney(saleItems.reduce((sum, item) => sum + item.subTotal, 0));
    if (!paymentsRequests?.length) {
        throw new InventoryError("INVALID_PAYMENT", "Informe pelo menos uma forma de pagamento.");
    }

    const supportedMethods = new Set(["PIX", "DEBIT_CARD", "CREDIT_CARD", "CASH"]);
    const usedMethods = new Set();
    const payments = paymentsRequests.map(({ paymentMethod, amount, amountReceived }) => {
        if (!supportedMethods.has(paymentMethod)) {
            throw new InventoryError("PAYMENT_METHOD_REQUIRED", "Informe uma forma de pagamento válida.");
        }
        if (usedMethods.has(paymentMethod)) {
            throw new InventoryError("INVALID_PAYMENT", "Cada forma de pagamento pode ser usada apenas uma vez.");
        }
        usedMethods.add(paymentMethod);

        const normalizedAmount = roundMoney(amount);
        const normalizedReceived = roundMoney(amountReceived);
        if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
            throw new InventoryError("AMOUNT_REQUIRED", "O valor de cada pagamento deve ser maior que zero.");
        }
        if (!Number.isFinite(normalizedReceived) || normalizedReceived <= 0) {
            throw new InventoryError("AMOUNT_RECEIVED_INVALID", "O valor recebido deve ser maior que zero.");
        }
        if (paymentMethod === "CASH" && normalizedReceived < normalizedAmount) {
            throw new InventoryError("INSUFFICIENT_PAYMENT", "O valor recebido em dinheiro é insuficiente.");
        }
        if (paymentMethod !== "CASH" && toCents(normalizedReceived) !== toCents(normalizedAmount)) {
            throw new InventoryError("AMOUNT_RECEIVED_INVALID", "Pagamentos eletrônicos devem ser recebidos no valor exato.");
        }

        return {
            paymentMethod,
            amount: normalizedAmount,
            amountReceived: normalizedReceived,
            changeAmount: paymentMethod === "CASH" ? roundMoney(normalizedReceived - normalizedAmount) : 0
        };
    });

    const paymentsTotalCents = payments.reduce((sum, payment) => sum + toCents(payment.amount), 0);
    if (paymentsTotalCents !== toCents(total)) {
        throw new InventoryError("INVALID_PAYMENT", "A soma dos pagamentos deve ser exatamente igual ao total da venda.");
    }

    const sales = getSales();
    const sale = {
        id: nextId(sales),
        cashRegisterId: cashRegister.id,
        createdAt: new Date().toISOString(),
        total,
        items: saleItems,
        payments
    };

    const updatedProducts = products.map((product) => {
        const saleItem = saleItems.find((item) => item.productId === product.id);
        return saleItem ? { ...product, stockQuantity: product.stockQuantity - saleItem.quantity } : product;
    });
    const movements = getStockMovements();
    const firstMovementId = nextId(movements);
    const saleMovements = saleItems.map((item, index) => {
        const product = products.find((record) => record.id === item.productId);
        return {
            id: firstMovementId + index,
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            quantity: item.quantity,
            movementType: "EXIT",
            origin: "SALE",
            movementReason: "SALE",
            referenceType: "SALE",
            referenceId: sale.id,
            previousStockQuantity: product?.stockQuantity ?? null,
            resultingStockQuantity: product ? product.stockQuantity - item.quantity : null,
            observation: `Venda #${sale.id} · Caixa #${cashRegister.id}`,
            movementDate: sale.createdAt
        };
    });
    writeStorage(STORAGE_KEYS.products, updatedProducts);
    writeStorage(STORAGE_KEYS.stockMovements, [...saleMovements, ...movements]);
    writeStorage(STORAGE_KEYS.sales, [sale, ...sales]);
    return sale;
}

export function getCashRegisterClosings() {
    return readStorage(STORAGE_KEYS.cashClosings, []);
}

export function closeCashRegister(cashRegisterId, reconciliation = {}) {
    const cashRegisters = getCashRegisters();
    const cashRegister = cashRegisters.find((item) => item.id === cashRegisterId);
    if (!cashRegister || cashRegister.cashRegisterStatus !== "OPEN") {
        throw new InventoryError("CASH_REGISTER_NOT_OPEN", "O caixa informado não está aberto.");
    }

    const summary = getCashRegisterSummary(cashRegisterId);
    const countedCashBalance = roundMoney(
        reconciliation.countedCashBalance ?? summary.expectedCashBalance
    );
    if (!Number.isFinite(countedCashBalance) || countedCashBalance < 0) {
        throw new InventoryError("INVALID_COUNTED_CASH_BALANCE", "Informe um saldo contado válido.");
    }

    const cashDifference = roundMoney(countedCashBalance - summary.expectedCashBalance);
    const discrepancyReason = reconciliation.discrepancyReason?.trim() || "";
    if (Math.abs(cashDifference) >= 0.01 && !discrepancyReason) {
        throw new InventoryError("CASH_DISCREPANCY_REASON_REQUIRED", "Informe uma justificativa para a diferença encontrada.");
    }
    if (discrepancyReason.length > 255) {
        throw new InventoryError("CASH_DISCREPANCY_REASON_TOO_LONG", "A justificativa deve ter no máximo 255 caracteres.");
    }

    const reconciliationStatus = Math.abs(cashDifference) < 0.01
        ? "MATCHED"
        : cashDifference > 0 ? "SURPLUS" : "SHORTAGE";
    const closedAt = new Date().toISOString();
    const updatedRegisters = cashRegisters.map((item) => item.id === cashRegisterId
        ? { ...item, cashRegisterStatus: "CLOSED", closedAt }
        : item);
    const closings = getCashRegisterClosings();
    const closing = {
        id: nextId(closings),
        cashRegisterId,
        referenceDate: cashRegister.openedAt.slice(0, 10),
        openedAt: cashRegister.openedAt,
        closedAt,
        openingBalance: cashRegister.openingBalance,
        ...summary,
        countedCashBalance,
        cashDifference,
        discrepancyReason,
        reconciliationStatus,
        cashRegisterStatus: "CLOSED"
    };

    writeStorage(STORAGE_KEYS.cashRegisters, updatedRegisters);
    writeStorage(STORAGE_KEYS.cashClosings, [closing, ...closings]);
    return closing;
}
