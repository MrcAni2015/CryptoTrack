
const PaperTradingAccount = require("../models/PaperTradingAccount");
const PaperHolding = require("../models/PaperHolding");
const PaperTransaction = require("../models/PaperTransaction");
const { requestCoinGecko } = require("./coinGeckoService");

// Configuration

const INITIAL_BALANCE = 10000;
const PRICE_CACHE_DURATION = 60 * 1000;
const MAX_STALE_DURATION = 15 * 60 * 1000;


// Shared cryptocurrency price cache

const priceCache = new Map();
const pendingRequests = new Map();

let requestQueue = Promise.resolve();

// Round monetary values

const round = (value, decimals = 2) =>
    Number(value.toFixed(decimals));

// Validate cryptocurrency ID

const normalizeCoinId = (coinId) => {
    if (
        typeof coinId !== "string" ||
        !/^[a-z0-9-]+$/i.test(coinId)
    ) {
        throw new Error("Invalid cryptocurrency ID.");
    }

    return coinId.toLowerCase();
};

// Check whether a cached price is fresh

const isFreshPrice = (entry) => {
    return (
        entry &&
        Date.now() - entry.fetchedAt <
            PRICE_CACHE_DURATION
    );
};


// Create or retrieve a Paper Trading account

const getOrCreateAccount = async (userId) => {
    return await PaperTradingAccount.findOneAndUpdate(
        { userId },
        {
            $setOnInsert: {
                userId,
                initialBalance: INITIAL_BALANCE,
                availableBalance: INITIAL_BALANCE,
                currency: "GBP",
            },
        },
        {
            new: true,
            upsert: true,
            runValidators: true,
        }
    );
};

// Fetch multiple cryptocurrency prices in one API request


const fetchMarketPrices = async (coinIds) => {
    const missingIds = coinIds.filter(
        (coinId) =>
            !isFreshPrice(priceCache.get(coinId))
    );

    if (missingIds.length === 0) return;

    const url = new URL(
        "https://api.coingecko.com/api/v3/simple/price"
    );

    url.searchParams.set(
        "ids",
        missingIds.join(",")
    );

    url.searchParams.set(
        "vs_currencies",
        "gbp"
    );

    // Retrieve prices through the central CoinGecko service
    const data = await requestCoinGecko(url, {
        cacheDuration: 0,
    });

    const fetchedAt = Date.now();

    // Store valid prices in the individual coin cache
    for (const coinId of missingIds) {
        const price = data?.[coinId]?.gbp;

        if (
            typeof price === "number" &&
            Number.isFinite(price) &&
            price > 0
        ) {
            priceCache.set(coinId, {
                price,
                fetchedAt,
            });
        }
    }
};


// Retrieve prices using caching and request deduplication

const refreshMarketPrices = async (coinIds) => {
    const uniqueIds = [
        ...new Set(
            coinIds.map(normalizeCoinId)
        ),
    ];

    const requests = new Set();
    const newIds = [];

    for (const coinId of uniqueIds) {
        const cached = priceCache.get(coinId);

        if (isFreshPrice(cached)) {
            continue;
        }

        if (pendingRequests.has(coinId)) {
            requests.add(
                pendingRequests.get(coinId)
            );
        } else {
            newIds.push(coinId);
        }
    }

    // Request all missing prices together

    if (newIds.length > 0) {
        const request = requestQueue.then(
            () => fetchMarketPrices(newIds)
        );

        requestQueue = request.catch(() => {});

        const trackedRequest = request.finally(() => {
            for (const coinId of newIds) {
                pendingRequests.delete(coinId);
            }
        });

        for (const coinId of newIds) {
            pendingRequests.set(
                coinId,
                trackedRequest
            );
        }

        requests.add(trackedRequest);
    }

    const results = await Promise.allSettled(
        [...requests]
    );

    const failed = results.find(
        (result) => result.status === "rejected"
    );

    if (failed) {
        throw failed.reason;
    }
};

// Get cryptocurrency price for trading and alert monitoring

const getCoinPrice = async (coinId) => {
    const id = normalizeCoinId(coinId);

    await refreshMarketPrices([id]);

    const cached = priceCache.get(id);

    if (!isFreshPrice(cached)) {
        throw new Error(
            `Unable to retrieve a valid GBP price for ${id}.`
        );
    }

    return cached.price;
};

// Buy cryptocurrency

const buyCrypto = async (userId, coinId, amount) => {
    coinId = normalizeCoinId(coinId);

    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        throw new Error(
            "Enter a valid purchase amount."
        );
    }

    const cost = round(amount);

    if (cost <= 0) {
        throw new Error(
            "Purchase amount is too small."
        );
    }

    const account = await getOrCreateAccount(userId);

    // Retrieve execution price

    const price = await getCoinPrice(coinId);

    const quantity = cost / price;

    if (
        !Number.isFinite(quantity) ||
        quantity <= 0
    ) {
        throw new Error(
            "Invalid purchase quantity."
        );
    }

    // Deduct money from available balance

    const updatedAccount =
        await PaperTradingAccount.findOneAndUpdate(
            {
                _id: account._id,
                availableBalance: {
                    $gte: cost,
                },
            },
            {
                $inc: {
                    availableBalance: -cost,
                },
            },
            {
                new: true,
            }
        );

    if (!updatedAccount) {
        throw new Error(
            "Insufficient virtual balance."
        );
    }

    // Update cryptocurrency holdings

    try {
        await PaperHolding.findOneAndUpdate(
            {
                accountId: account._id,
                coinId,
            },
            {
                $inc: {
                    quantity,
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

    } catch (error) {
        // Refund balance if updating holdings fails

        await PaperTradingAccount.updateOne(
            {
                _id: account._id,
            },
            {
                $inc: {
                    availableBalance: cost,
                },
            }
        );

        throw error;
    }

    // Record successful purchase

    await PaperTransaction.create({
        accountId: account._id,
        coinId,
        type: "BUY",
        quantity,
        price,
        total: cost,
        currency: "GBP",
    });

    return {
        message: "Purchase successful",
        coinId,
        quantity,
        price,
        totalCost: cost,
        availableBalance:
            updatedAccount.availableBalance,
    };
};

// Sell cryptocurrency

const sellCrypto = async (
    userId,
    coinId,
    quantity
) => {
    coinId = normalizeCoinId(coinId);

    if (
        typeof quantity !== "number" ||
        !Number.isFinite(quantity) ||
        quantity <= 0
    ) {
        throw new Error(
            "Enter a valid quantity."
        );
    }

    const account = await getOrCreateAccount(userId);

    const price = await getCoinPrice(coinId);

    const totalValue = round(
        price * quantity
    );

    if (
        !Number.isFinite(totalValue) ||
        totalValue <= 0
    ) {
        throw new Error(
            "Invalid sale value."
        );
    }

    // Deduct cryptocurrency from holdings

    const holding =
        await PaperHolding.findOneAndUpdate(
            {
                accountId: account._id,
                coinId,
                quantity: {
                    $gte: quantity,
                },
            },
            {
                $inc: {
                    quantity: -quantity,
                },
            },
            {
                new: true,
            }
        );

    if (!holding) {
        throw new Error(
            "Insufficient cryptocurrency holdings."
        );
    }

    let updatedAccount;

    try {
        // Add sale proceeds to available balance

        updatedAccount =
            await PaperTradingAccount.findByIdAndUpdate(
                account._id,
                {
                    $inc: {
                        availableBalance: totalValue,
                    },
                },
                {
                    new: true,
                }
            );

        if (!updatedAccount) {
            throw new Error(
                "Trading account not found."
            );
        }

    } catch (error) {
        // Restore holdings if balance update fails

        await PaperHolding.updateOne(
            {
                _id: holding._id,
            },
            {
                $inc: {
                    quantity,
                },
            }
        );

        throw error;
    }

    // Record successful sale

    await PaperTransaction.create({
        accountId: account._id,
        coinId,
        type: "SELL",
        quantity,
        price,
        total: totalValue,
        currency: "GBP",
    });

    return {
        message: "Sale successful",
        coinId,
        quantity,
        price,
        totalValue,
        availableBalance:
            updatedAccount.availableBalance,
    };
};

// Reset Paper Trading account

const resetPaperPortfolio = async (userId) => {
    const account = await getOrCreateAccount(userId);

    // Delete cryptocurrency holdings

    await PaperHolding.deleteMany({
        accountId: account._id,
    });

    // Delete transaction history

    await PaperTransaction.deleteMany({
        accountId: account._id,
    });

    // Restore starting balance

    account.initialBalance = INITIAL_BALANCE;
    account.availableBalance = INITIAL_BALANCE;

    await account.save();

    return {
        message:
            "Paper Trading account reset successfully",
        account,
        holdings: [],
        transactions: [],
    };
};

// Calculate current cryptocurrency holdings value

const calculateHoldingsValue = async (holdings) => {
    if (holdings.length === 0) {
        return {
            holdings: [],
            holdingsValue: 0,
            marketDataStale: false,
            marketDataUpdatedAt: null,
            valuationStatus: "available",
            valuationMessage: null,
        };
    }

    let marketError = null;

    try {
        await refreshMarketPrices(
            holdings.map(
                (holding) => holding.coinId
            )
        );

    } catch (error) {
        marketError = error.message;

        console.warn(
            "Portfolio valuation price refresh failed:",
            error.message
        );
    }

    let holdingsValue = 0;
    let marketDataStale = false;
    let missingPrices = false;

    const timestamps = [];

    // Calculate individual holding values

    const valuedHoldings = holdings.map(
        (holding) => {
            const id = normalizeCoinId(
                holding.coinId
            );

            const cached = priceCache.get(id);

            // Only use cached prices within the allowed age

            if (
                !cached ||
                Date.now() - cached.fetchedAt >
                    MAX_STALE_DURATION
            ) {
                missingPrices = true;

                return {
                    ...holding,
                    currentPrice: null,
                    currentValue: null,
                    priceAvailable: false,
                    marketDataStale: false,
                    priceUpdatedAt: null,
                };
            }

            const stale = !isFreshPrice(cached);

            const currentPrice = cached.price;

            const currentValue =
                holding.quantity * currentPrice;

            if (!Number.isFinite(currentValue)) {
                missingPrices = true;

                return {
                    ...holding,
                    currentPrice: null,
                    currentValue: null,
                    priceAvailable: false,
                    marketDataStale: false,
                    priceUpdatedAt: null,
                };
            }

            holdingsValue += currentValue;

            timestamps.push(cached.fetchedAt);

            if (stale) {
                marketDataStale = true;
            }

            return {
                ...holding,

                currentPrice: round(
                    currentPrice,
                    8
                ),

                currentValue: round(
                    currentValue
                ),

                priceAvailable: true,

                marketDataStale: stale,

                priceUpdatedAt: new Date(
                    cached.fetchedAt
                ).toISOString(),
            };
        }
    );

    let valuationStatus = "available";
    let valuationMessage = null;

    if (missingPrices) {
        valuationStatus = "unavailable";

        valuationMessage =
            "Portfolio valuation is temporarily unavailable because one or more cryptocurrency prices could not be retrieved.";

    } else if (marketDataStale) {
        valuationStatus = "stale";

        valuationMessage =
            "Portfolio valuation is using previously cached market prices and may be outdated.";
    }

    return {
        holdings: valuedHoldings,

        // Do not report incomplete portfolio valuations

        holdingsValue: missingPrices
            ? null
            : holdingsValue,

        marketDataStale,

        marketDataUpdatedAt:
            timestamps.length > 0
                ? new Date(
                    Math.min(...timestamps)
                ).toISOString()
                : null,

        valuationStatus,

        valuationMessage,

        marketError,
    };
};

// Retrieve complete portfolio and calculate performance

const getPaperPortfolio = async (userId) => {
    const account = await getOrCreateAccount(userId);

    // Retrieve non-zero cryptocurrency holdings

    const holdings = await PaperHolding.find({
        accountId: account._id,
        quantity: {
            $gt: 0,
        },
    }).lean();

    // Retrieve transaction history

    const transactions =
        await PaperTransaction.find({
            accountId: account._id,
        })
            .sort({
                createdAt: -1,
            })
            .lean();

    // Calculate market valuation

    const valuation =
        await calculateHoldingsValue(holdings);

    const balance = account.availableBalance;

    const initialBalance = account.initialBalance;

    const holdingsValue =
        valuation.holdingsValue;

    // Calculate total portfolio value

    const totalPortfolioValue =
        holdingsValue !== null
            ? balance + holdingsValue
            : null;

    // Calculate total profit or loss

    const profitLoss =
        totalPortfolioValue !== null
            ? totalPortfolioValue - initialBalance
            : null;

    // Calculate percentage return

    const profitLossPercentage =
        profitLoss !== null &&
        initialBalance > 0
            ? (profitLoss / initialBalance) * 100
            : null;

    return {
        balance,

        initialBalance,

        currency: account.currency,

        holdings: valuation.holdings,

        transactions,

        // New portfolio valuation fields

        holdingsValue:
            holdingsValue !== null
                ? round(holdingsValue)
                : null,

        totalPortfolioValue:
            totalPortfolioValue !== null
                ? round(totalPortfolioValue)
                : null,

        profitLoss:
            profitLoss !== null
                ? round(profitLoss)
                : null,

        profitLossPercentage:
            profitLossPercentage !== null
                ? round(profitLossPercentage)
                : null,

        numberOfAssets: holdings.length,

        // Market data information

        marketDataStale:
            valuation.marketDataStale,

        marketDataUpdatedAt:
            valuation.marketDataUpdatedAt,

        valuationStatus:
            valuation.valuationStatus,

        valuationMessage:
            valuation.valuationMessage,
    };
};

module.exports = {
    getOrCreateAccount,
    getCoinPrice,
    buyCrypto,
    sellCrypto,
    resetPaperPortfolio,
    getPaperPortfolio,
    refreshMarketPrices,
};
