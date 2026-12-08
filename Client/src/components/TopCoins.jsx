
import { useState, useEffect } from "react";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import RefreshIcon from "@mui/icons-material/Refresh";

import { useCurrency } from "../context/CurrencyContext";
import api from "../services/api";

const MARKET_REFRESH_MS = 60000;

const TopCoins = ({
    coins,
    loading,
    error,
    portfolio,
}) => {
    const { currency, formatCurrency } = useCurrency();

    const [scope, setScope] = useState("market");
    const [option, setOption] = useState("gainers");

    const [marketCoins, setMarketCoins] = useState([]);
    const [marketLoading, setMarketLoading] = useState(true);
    const [marketError, setMarketError] = useState("");
    const [marketUpdated, setMarketUpdated] = useState(null);
    const [retry, setRetry] = useState(0);

    // Retrieve broader cryptocurrency market data

    useEffect(() => {
        if (scope !== "market") return;

        let active = true;
        let fetching = false;

        const controller = new AbortController();

        const loadMarketCoins = async () => {
            if (fetching) return;

            fetching = true;

            try {
                const response = await api.get(
                    "/market/coins",
                    {
                        params: {
                            per_page: 100,
                            page: 1,
                        },
                        signal: controller.signal,
                        timeout: 20000,
                    }
                );

                if (!Array.isArray(response.data)) {
                    throw new Error("Invalid market data.");
                }

                if (active) {
                    setMarketCoins(response.data);
                    setMarketUpdated(new Date());
                    setMarketError("");
                }

            } catch (err) {
                if (active) {
                    setMarketError(
                        "Unable to refresh market data. Retrying automatically."
                    );
                }

            } finally {
                fetching = false;

                if (active) {
                    setMarketLoading(false);
                }
            }
        };

        setMarketLoading(true);

        loadMarketCoins();

        const interval = setInterval(
            loadMarketCoins,
            MARKET_REFRESH_MS
        );

        return () => {
            active = false;
            clearInterval(interval);
            controller.abort();
        };

    }, [scope, retry]);

    // Calculate 24-hour market performance

    const marketPerformance = marketCoins
        .filter(
            (coin) =>
                Number.isFinite(
                    coin.price_change_percentage_24h
                )
        )
        .map((coin) => ({
            ...coin,
            performance:
                coin.price_change_percentage_24h,
        }));

    // Calculate personal portfolio performance

    const portfolioPerformance = Object.keys(
        portfolio || {}
    )
        .map((coinId) => {
            const coinData = (coins || []).find(
                (coin) => coin.id === coinId
            );

            const portfolioData = portfolio[coinId];

            if (!coinData || !portfolioData) {
                return null;
            }

            const price = coinData.current_price;

            const quantity = Number(
                portfolioData.coins
            );

            const investment = Number(
                portfolioData.totalInvestment
            );

            if (
                !Number.isFinite(price) ||
                price <= 0 ||
                !Number.isFinite(quantity) ||
                quantity < 0 ||
                !Number.isFinite(investment) ||
                investment <= 0
            ) {
                return null;
            }

            const currentValue = price * quantity;

            const profitLoss =
                currentValue - investment;

            const performance =
                (profitLoss / investment) * 100;

            return {
                ...coinData,
                performance,
                profitLoss,
                currentValue,
            };
        })
        .filter(Boolean);

    // Select market or portfolio data

    const performanceData =
        scope === "market"
            ? marketPerformance
            : portfolioPerformance;

    // Rank gainers and losers

    const gainers = performanceData
        .filter((coin) => coin.performance > 0)
        .sort(
            (a, b) => b.performance - a.performance
        )
        .slice(0, 5);

    const losers = performanceData
        .filter((coin) => coin.performance < 0)
        .sort(
            (a, b) => a.performance - b.performance
        )
        .slice(0, 5);

    const displayedCoins =
        option === "gainers" ? gainers : losers;

    const isLoading =
        scope === "market"
            ? marketLoading
            : loading;

    const dataError =
        scope === "market"
            ? marketError
            : error;

    // Convert USD values into selected currency

    const formatMoney = (value, decimals = 2) => {
        const exchangeRate = currency[1];

        if (
            !Number.isFinite(value) ||
            !Number.isFinite(exchangeRate) ||
            exchangeRate <= 0
        ) {
            return "Unavailable";
        }

        return formatCurrency(
            value * exchangeRate,
            decimals
        );
    };

    const formatPerformance = (value) =>
        `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;

    const formatProfitLoss = (value) => {
        const formatted = formatMoney(value);

        if (
            formatted === "Unavailable" ||
            formatted === "N/A"
        ) {
            return formatted;
        }

        return value > 0
            ? `+${formatted}`
            : formatted;
    };

    // Determine empty state message

    const getEmptyMessage = () => {
        if (
            scope === "portfolio" &&
            Object.keys(portfolio || {}).length === 0
        ) {
            return "Add cryptocurrencies to your portfolio to track their performance.";
        }

        if (dataError) {
            return "Performance data is currently unavailable.";
        }

        if (performanceData.length === 0) {
            return "No valid performance data is available.";
        }

        if (option === "gainers") {
            return scope === "market"
                ? "No positive 24-hour price movements found."
                : "None of your analysed holdings are currently making a profit.";
        }

        return scope === "market"
            ? "No negative 24-hour price movements found."
            : "None of your analysed holdings are currently making a loss.";
    };

    return (
        <section className="flex h-full min-w-0 flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800">

            {/* Section heading */}

            <div className="mb-5 flex items-start justify-between gap-3">

                <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                        Market Movers
                    </h2>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {scope === "market"
                            ? "Top market performers over the last 24 hours."
                            : "Best and worst performing assets in your portfolio."}
                    </p>
                </div>

                {scope === "market" && (
                    <button
                        type="button"
                        onClick={() =>
                            setRetry((previous) => previous + 1)
                        }
                        disabled={marketLoading}
                        title="Refresh market prices"
                        aria-label="Refresh market prices"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition hover:bg-blue-100 hover:text-blue-600 disabled:opacity-50 dark:bg-gray-700 dark:text-gray-300"
                    >
                        <RefreshIcon
                            fontSize="small"
                            className={
                                marketLoading
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                    </button>
                )}

            </div>

            {/* Market and portfolio selection */}

            <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-700">

                <button
                    type="button"
                    aria-pressed={scope === "market"}
                    onClick={() => setScope("market")}
                    className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                        scope === "market"
                            ? "bg-white text-blue-600 shadow-sm dark:bg-gray-600 dark:text-blue-300"
                            : "text-gray-500 dark:text-gray-300"
                    }`}
                >
                    Market
                </button>

                <button
                    type="button"
                    aria-pressed={scope === "portfolio"}
                    onClick={() => setScope("portfolio")}
                    className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                        scope === "portfolio"
                            ? "bg-white text-blue-600 shadow-sm dark:bg-gray-600 dark:text-blue-300"
                            : "text-gray-500 dark:text-gray-300"
                    }`}
                >
                    My Portfolio
                </button>

            </div>

            {/* Gainers and losers selection */}

            <div className="mb-3 grid grid-cols-2 gap-3">

                <button
                    type="button"
                    aria-pressed={option === "gainers"}
                    onClick={() => setOption("gainers")}
                    className={`flex items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-semibold transition ${
                        option === "gainers"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-50 text-gray-500 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                >
                    <TrendingUpIcon fontSize="small" />
                    Gainers
                </button>

                <button
                    type="button"
                    aria-pressed={option === "losers"}
                    onClick={() => setOption("losers")}
                    className={`flex items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-semibold transition ${
                        option === "losers"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            : "bg-gray-50 text-gray-500 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                >
                    <TrendingDownIcon fontSize="small" />
                    Losers
                </button>

            </div>

            {/* Market data error */}

            {dataError && (
                <div
                    role="alert"
                    className="mb-3 rounded-lg bg-yellow-50 p-3 text-xs text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                >
                    {scope === "market"
                        ? marketError
                        : "Unable to retrieve portfolio market prices."}

                    {scope === "market" &&
                        marketCoins.length > 0 && (
                            <p className="mt-1">
                                Showing previously retrieved prices.
                            </p>
                        )}
                </div>
            )}

            {/* Loading indicator */}

            {isLoading && displayedCoins.length === 0 ? (

                <div
                    role="status"
                    className="flex min-h-52 flex-1 flex-col items-center justify-center gap-3"
                >
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Loading performance data...
                    </p>
                </div>

            ) : displayedCoins.length === 0 ? (

                /* Empty state */

                <div className="flex min-h-52 flex-1 flex-col items-center justify-center gap-3 px-4 text-center">

                    {option === "gainers" ? (
                        <TrendingUpIcon
                            sx={{ fontSize: 48 }}
                            className="text-gray-300 dark:text-gray-600"
                        />
                    ) : (
                        <TrendingDownIcon
                            sx={{ fontSize: 48 }}
                            className="text-gray-300 dark:text-gray-600"
                        />
                    )}

                    <p className="font-semibold text-gray-700 dark:text-gray-300">
                        No {option} found
                    </p>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {getEmptyMessage()}
                    </p>

                </div>

            ) : (

                /* Ranked cryptocurrency list */

                <div className="flex-1 divide-y divide-gray-100 dark:divide-gray-700">

                    {displayedCoins.map((coin, index) => {

                        const positive =
                            coin.performance > 0;

                        const performanceColour = positive
                            ? "text-green-600 dark:text-green-400"
                            : "text-red-600 dark:text-red-400";

                        return (

                            <article
                                key={coin.id}
                                className="flex items-center gap-3 rounded-lg px-1 py-4 transition hover:bg-gray-50 dark:hover:bg-gray-700/40"
                            >

                                {/* Ranking */}

                                <span className="w-4 shrink-0 text-xs font-medium text-gray-400">
                                    {index + 1}
                                </span>

                                {/* Cryptocurrency logo */}

                                {coin.image ? (
                                    <img
                                        src={coin.image}
                                        alt={`${coin.name} logo`}
                                        loading="lazy"
                                        className="h-10 w-10 shrink-0 rounded-full object-contain"
                                    />
                                ) : (
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                                        {coin.symbol?.toUpperCase() || "CR"}
                                    </div>
                                )}

                                {/* Cryptocurrency information */}

                                <div className="min-w-0 flex-1">

                                    <p
                                        title={coin.name}
                                        className="truncate text-sm font-semibold text-gray-900 dark:text-white"
                                    >
                                        {coin.name}
                                    </p>

                                    <p className="mt-1 text-xs uppercase text-gray-500 dark:text-gray-400">
                                        {coin.symbol}
                                    </p>

                                    {scope === "portfolio" && (
                                        <p className={`mt-1 text-xs font-medium ${performanceColour}`}>
                                            {formatProfitLoss(
                                                coin.profitLoss
                                            )}
                                        </p>
                                    )}

                                </div>

                                {/* Price and performance */}

                                <div className="min-w-0 text-right">

                                    <p className="break-words text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                                        {formatMoney(
                                            coin.current_price,
                                            8
                                        )}
                                    </p>

                                    <div className={`mt-1 flex items-center justify-end gap-1 text-xs font-semibold ${performanceColour}`}>

                                        {positive ? (
                                            <TrendingUpIcon
                                                sx={{ fontSize: 15 }}
                                            />
                                        ) : (
                                            <TrendingDownIcon
                                                sx={{ fontSize: 15 }}
                                            />
                                        )}

                                        {formatPerformance(
                                            coin.performance
                                        )}

                                    </div>

                                </div>

                            </article>
                        );
                    })}

                </div>
            )}

            {/* Data information */}

            <footer className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">

                <div className="flex flex-wrap items-center justify-between gap-2">

                    <div className="flex items-center gap-2">

                        <span
                            className={`h-2 w-2 rounded-full ${
                                isLoading
                                    ? "animate-pulse bg-blue-500"
                                    : dataError
                                    ? "bg-orange-500"
                                    : performanceData.length === 0
                                    ? "bg-gray-400"
                                    : "bg-green-500"
                            }`}
                        />

                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {scope === "market"
                                ? "24-hour market change"
                                : "Total investment return"}
                        </p>

                    </div>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {scope === "market"
                            ? `${marketPerformance.length} coins analysed`
                            : `${portfolioPerformance.length} holdings analysed`}
                    </p>

                </div>

                {scope === "market" && marketUpdated && (
                    <p className="mt-2 text-xs text-gray-400">
                        Last retrieved:{" "}
                        {marketUpdated.toLocaleTimeString("en-GB")}
                    </p>
                )}

                <p className="mt-2 text-xs text-gray-400">
                    {scope === "market"
                        ? "Market data by CoinGecko. Refreshes every 60 seconds."
                        : "Returns are calculated using your recorded investments and current market prices."}
                </p>

            </footer>

        </section>
    );
};

export default TopCoins;
