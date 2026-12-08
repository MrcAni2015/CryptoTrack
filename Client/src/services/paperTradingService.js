
import { paperTradingAPI } from "./api";

const transactionCoins = {
    bitcoin: { name: "Bitcoin", symbol: "BTC" },
    ethereum: { name: "Ethereum", symbol: "ETH" },
    solana: { name: "Solana", symbol: "SOL" },
    binancecoin: { name: "BNB", symbol: "BNB" },
    ripple: { name: "XRP", symbol: "XRP" },
    tether: { name: "Tether", symbol: "USDT" },
};

function formatTransactions(transactions = []) {
    return transactions.map((transaction) => {
        const coin = transactionCoins[transaction.coinId];

        return {
            ...transaction,
            id: transaction._id || transaction.id,
            coinId: transaction.coinId,
            coinName: coin?.name || transaction.coinId,
            symbol: coin?.symbol ||
                transaction.coinId.toUpperCase(),
            type: transaction.type,
            quantity: Number(transaction.quantity),
            price: Number(transaction.price),
            total: Number(transaction.total),
            currency: "GBP",
            date: transaction.createdAt || transaction.date,
        };
    });
}


const marketCoins = [
    { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
    { id: "ethereum", name: "Ethereum", symbol: "ETH" },
    { id: "solana", name: "Solana", symbol: "SOL" },
    { id: "binancecoin", name: "BNB", symbol: "BNB" },
    { id: "ripple", name: "XRP", symbol: "XRP" },
];

// Retrieve portfolio from MongoDB
export async function getPaperPortfolio() {
    const portfolio = await paperTradingAPI.getPortfolio();

    return {
        ...portfolio,
        holdings: (portfolio.holdings || []).map((holding) => {
            const coin = marketCoins.find(
                (item) => item.id === holding.coinId
            );

            return {
                ...holding,
                coinName: coin?.name || holding.coinId,
                symbol: coin?.symbol || holding.coinId.toUpperCase(),
            };
        }),
        transactions: formatTransactions(
            portfolio.transactions || [],
        ),
    };
}

// Get supported cryptocurrencies
export function getMarketCoins() {
    return marketCoins;
}

// Buy cryptocurrency using GBP
export async function buyCrypto(coinId, amount) {
    await paperTradingAPI.buy(coinId, amount);

    return await getPaperPortfolio();
}

// Sell cryptocurrency using quantity
export async function sellCrypto(coinId, quantity) {
    await paperTradingAPI.sell(coinId, quantity);

    return await getPaperPortfolio();
}

// Reset Paper Trading account
export async function resetPaperPortfolio() {
    await paperTradingAPI.reset();

    return await getPaperPortfolio();
}
