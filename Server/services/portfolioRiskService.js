
const PaperTradingAccount = require("../models/PaperTradingAccount");
const PaperHolding = require("../models/PaperHolding");
const { requestCoinGecko } = require("./coinGeckoService");
const { analyzeMarketRegime } = require("./riskInsightService");
// Cache configuration
const CACHE_DURATION = 15 * 60 * 1000;
const MAX_STALE_DURATION = 24 * 60 * 60 * 1000;
const RATE_LIMIT_COOLDOWN = 60 * 1000;
const REQUEST_SPACING = 1200;

// In-memory cache
const historicalPriceCache = new Map();

// Prevent duplicate requests
const pendingRequests = new Map();

// Global historical API request queue
let requestQueue = Promise.resolve();
let nextRequestTime = 0;
let rateLimitedUntil = 0;

const round = (value, decimals = 2) =>
    Number(value.toFixed(decimals));

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// Process historical API requests sequentially
const queueRequest = (task) => {
    const request = requestQueue.then(async () => {
        const delay = Math.max(
            0,
            nextRequestTime - Date.now()
        );

        if (delay > 0) {
            await sleep(delay);
        }

        try {
            return await task();
        } finally {
            nextRequestTime = Date.now() + REQUEST_SPACING;
        }
    });

    requestQueue = request.catch(() => {});

    return request;
};

// Handle CoinGecko rate limits
const handleRateLimit = (response) => {
    const retryAfter = response.headers.get("retry-after");

    let cooldown = RATE_LIMIT_COOLDOWN;

    if (retryAfter) {
        const seconds = Number(retryAfter);

        if (Number.isFinite(seconds) && seconds >= 0) {
            cooldown = Math.max(
                cooldown,
                seconds * 1000
            );
        } else {
            const retryDate = Date.parse(retryAfter);

            if (Number.isFinite(retryDate)) {
                cooldown = Math.max(
                    cooldown,
                    retryDate - Date.now()
                );
            }
        }
    }

    rateLimitedUntil = Math.max(
        rateLimitedUntil,
        Date.now() + cooldown
    );
};

// Retrieve historical cryptocurrency prices

const fetchHistoricalPrices = async (coinId) => {
    const url = new URL(
        `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}/market_chart`
    );

    url.searchParams.set("vs_currency", "gbp");
    url.searchParams.set("days", "30");

    // Use the central CoinGecko service
    const data = await requestCoinGecko(url, {
        cacheDuration: 0,
    });

    if (
        !Array.isArray(data.prices) ||
        data.prices.length === 0
    ) {
        throw new Error(
            `No historical prices available for ${coinId}`
        );
    }

    // Remove invalid prices and sort by timestamp
    const validPrices = data.prices
        .filter((item) =>
            Array.isArray(item) &&
            Number.isFinite(item[0]) &&
            Math.abs(item[0]) <= 8640000000000000 &&
            Number.isFinite(item[1]) &&
            item[1] > 0
        )
        .sort((a, b) => a[0] - b[0]);

    if (validPrices.length === 0) {
        throw new Error(
            `No valid historical prices for ${coinId}`
        );
    }

    // Keep the latest price for each UTC calendar day
    const dailyPrices = new Map();

    for (const [timestamp, price] of validPrices) {
        const date = new Date(timestamp)
            .toISOString()
            .slice(0, 10);

        dailyPrices.set(date, price);
    }

    const prices = Array.from(dailyPrices.values());

    if (prices.length < 7) {
        throw new Error(
            `Insufficient historical price data for ${coinId}`
        );
    }

    const latestPrice =
        validPrices[validPrices.length - 1];

    return {
        currentPrice: latestPrice[1],
        dailyPrices: prices,
        dailyHistory: Array.from(
    dailyPrices.entries()
).map(([date, price]) => ({
    date,
    price,
})),
        priceTimestamp: new Date(
            latestPrice[0]
        ).toISOString(),
        fetchedAt: Date.now(),
    };
};


// Retrieve historical prices with caching
const getHistoricalPrices = async (coinId) => {
    const cached = historicalPriceCache.get(coinId);

    // Return fresh cached data
    if (
        cached &&
        Date.now() - cached.fetchedAt < CACHE_DURATION
    ) {
        return {
            ...cached,
            source: "cache",
            stale: false,
        };
    }

    // Reuse an existing request for the same cryptocurrency
    if (pendingRequests.has(coinId)) {
        return pendingRequests.get(coinId);
    }

    const request = (async () => {
        try {
            const history = await fetchHistoricalPrices(coinId);

            historicalPriceCache.set(coinId, history);

            return {
                ...history,
                source: "api",
                stale: false,
            };

        } catch (error) {
            // Use previously cached data if still acceptable
            const fallback = historicalPriceCache.get(coinId);

            if (
                fallback &&
                Date.now() - fallback.fetchedAt <
                    MAX_STALE_DURATION
            ) {
                console.warn(
                    `Using stale cached prices for ${coinId}:`,
                    error.message
                );

                return {
                    ...fallback,
                    source: "cache",
                    stale: true,
                };
            }

            console.error(
                `Historical price request failed for ${coinId}:`,
                error.message
            );

            // Never invent market prices
            throw error;
        }
    })();

    pendingRequests.set(coinId, request);

    try {
        return await request;
    } finally {
        pendingRequests.delete(coinId);
    }
};

// Calculate annualised historical volatility
const calculateVolatility = (prices) => {
    const dailyReturns = [];

    for (let i = 1; i < prices.length; i++) {
        dailyReturns.push(
            Math.log(prices[i] / prices[i - 1])
        );
    }

    const mean =
        dailyReturns.reduce(
            (sum, value) => sum + value,
            0
        ) / dailyReturns.length;

    const variance =
        dailyReturns.reduce(
            (sum, value) =>
                sum + Math.pow(value - mean, 2),
            0
        ) / (dailyReturns.length - 1);

    const dailyVolatility = Math.sqrt(variance);

    return dailyVolatility * Math.sqrt(365);
};

// Analyse a user's Paper Trading portfolio
const analyzePortfolioRisk = async (userId) => {
    const account = await PaperTradingAccount.findOne({
        userId,
    });

    if (!account) {
        throw new Error(
            "Paper Trading account not found"
        );
    }

    // Exclude zero-quantity holdings
    const holdings = await PaperHolding.find({
        accountId: account._id,
        quantity: { $gt: 0 },
    }).lean();

    if (holdings.length === 0) {
        return {
            currency: "GBP",
            message:
                "Your portfolio has no holdings to analyse.",
            summary: null,
            holdings: [],
            marketDataStale: false,
        };
    }

    // Retrieve market data sequentially
    const marketData = [];

    for (const holding of holdings) {
        const history = await getHistoricalPrices(
            holding.coinId
        );

        const volatility = calculateVolatility(
            history.dailyPrices
        );

        const currentValue =
            holding.quantity * history.currentPrice;

        marketData.push({
    coinId: holding.coinId,
    quantity: holding.quantity,
    currentPrice: history.currentPrice,
    currentValue,
    volatility,
    dailyHistory: history.dailyHistory,
    dataSource: history.source,
    stale: history.stale,
    fetchedAt: history.fetchedAt,
    priceTimestamp: history.priceTimestamp,
});
    }

    // Calculate total market value
    const totalMarketValue = marketData.reduce(
        (sum, item) => sum + item.currentValue,
        0
    );

    if (
        !Number.isFinite(totalMarketValue) ||
        totalMarketValue <= 0
    ) {
        throw new Error(
            "Invalid portfolio market value"
        );
    }

    // Calculate portfolio weights
    const analysedHoldings = marketData.map(
        (item) => ({
            ...item,
            weight:
                item.currentValue / totalMarketValue,
        })
    );
    // Generate machine learning insights
const aiInsights = analyzeMarketRegime(
    analysedHoldings
);

    // Herfindahl-Hirschman Index (HHI)
    const concentrationIndex = analysedHoldings.reduce(
        (sum, item) =>
            sum + Math.pow(item.weight, 2),
        0
    );

    // Weighted average annualised volatility
    const weightedVolatility = analysedHoldings.reduce(
        (sum, item) =>
            sum + item.weight * item.volatility,
        0
    );

    // Concentration risk: maximum 50 points
    const concentrationRiskScore =
        concentrationIndex * 50;

    // Volatility risk: maximum 50 points
    const volatilityRiskScore = Math.min(
        50,
        (weightedVolatility / 1.5) * 50
    );

    // Overall risk score
    const overallRiskScore = Math.min(
        100,
        Math.round(
            concentrationRiskScore +
            volatilityRiskScore
        )
    );

    // Risk classification
    let riskLevel = "LOW";

    if (overallRiskScore >= 65) {
        riskLevel = "HIGH";
    } else if (overallRiskScore >= 35) {
        riskLevel = "MEDIUM";
    }

    // Diversification indicator
    const diversificationScore =
        (1 - concentrationIndex) * 100;

    // Identify largest holding
    const largestHolding = [...analysedHoldings].sort(
        (a, b) => b.weight - a.weight
    )[0];

    // Identify stale market data
    const staleHoldings = analysedHoldings.filter(
        (item) => item.stale
    );

    const marketDataStale =
        staleHoldings.length > 0;

    // Generate risk explanations
    const riskFactors = [];

    if (marketDataStale) {
        riskFactors.push(
            `Warning: Previously cached market data is being used for ${staleHoldings.map(
                (item) => item.coinId
            ).join(", ")}. Risk results and market values may be outdated.`
        );
    }

    if (concentrationIndex >= 0.5) {
        riskFactors.push(
            "Your portfolio has high concentration in a small number of cryptocurrencies."
        );
    }

    if (largestHolding.weight >= 0.75) {
        riskFactors.push(
            `${largestHolding.coinId} represents ${round(
                largestHolding.weight * 100
            )}% of your portfolio.`
        );
    }

    if (weightedVolatility >= 0.5) {
        riskFactors.push(
            "Your portfolio has high historical price volatility."
        );
    } else if (weightedVolatility >= 0.25) {
        riskFactors.push(
            "Your portfolio has moderate historical price volatility."
        );
    }

    if (diversificationScore < 30) {
        riskFactors.push(
            "Your portfolio has limited diversification."
        );
    }

    if (riskFactors.length === 0) {
        riskFactors.push(
            "No major concentration or volatility warning was identified by this model."
        );
    }

    // Find the oldest market data retrieval time
    const oldestDataTimestamp = Math.min(
        ...analysedHoldings.map(
            (item) => item.fetchedAt
        )
    );

    return {
        currency: "GBP",
        aiInsights: {
        ...aiInsights,
        marketDataStale,
    },

        marketDataStale,

        marketDataUpdatedAt: new Date(
            oldestDataTimestamp
        ).toISOString(),

        summary: {
            totalMarketValue: round(totalMarketValue),

            numberOfAssets: analysedHoldings.length,

            overallRiskScore,

            riskLevel,

            concentrationIndex: round(
                concentrationIndex,
                4
            ),

            concentrationRiskScore: round(
                concentrationRiskScore
            ),

            weightedAnnualisedVolatility: round(
                weightedVolatility * 100
            ),

            volatilityRiskScore: round(
                volatilityRiskScore
            ),

            diversificationScore: round(
                diversificationScore
            ),

            largestHolding: largestHolding.coinId,

            largestHoldingWeight: round(
                largestHolding.weight * 100
            ),

            marketDataStale,

            riskFactors,
        },

        holdings: analysedHoldings.map((item) => ({
            coinId: item.coinId,

            quantity: item.quantity,

            currentPrice: round(
                item.currentPrice,
                8
            ),

            currentValue: round(
                item.currentValue
            ),

            portfolioWeight: round(
                item.weight * 100
            ),

            annualisedVolatility: round(
                item.volatility * 100
            ),

            dataSource: item.dataSource,

            stale: item.stale,

            priceTimestamp: item.priceTimestamp,

            marketDataUpdatedAt: new Date(
                item.fetchedAt
            ).toISOString(),
        })),
    };
};

module.exports = {
    analyzePortfolioRisk,
};
