
import React, { useState, useEffect, useRef } from "react";

import {
    getPaperPortfolio,
    getMarketCoins,
    buyCrypto,
    sellCrypto,
    resetPaperPortfolio,
} from "../services/paperTradingService";

import { useCurrency } from "../context/CurrencyContext";

const REFRESH_INTERVAL = 60000;

const card =
    "min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800";

const input =
    "w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white";

const label =
    "mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300";

const muted =
    "text-sm text-gray-500 dark:text-gray-400";

const heading =
    "text-xl font-semibold text-gray-900 dark:text-white";

const cell =
    "whitespace-nowrap p-3 text-sm text-gray-700 dark:text-gray-300";

const colours = [
    "#2563eb",
    "#14b8a6",
    "#f59e0b",
    "#8b5cf6",
    "#ec4899",
    "#64748b",
];

// Reusable portfolio summary card

function Metric({
    title,
    value,
    note,
    tone = "text-gray-900 dark:text-white",
}) {
    return (
        <div className={card}>
            <p className={muted}>{title}</p>

            <h2
                className={`mt-2 break-words text-xl font-bold tabular-nums sm:text-2xl ${tone}`}
            >
                {value}
            </h2>

            {note && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    {note}
                </p>
            )}
        </div>
    );
}

export default function PaperTrading() {

    const {
        currency,
        formatFromGBP,
        convertToGBP,
    } = useCurrency();

    // Portfolio state

    const [portfolio, setPortfolio] = useState({
        balance: 0,
        initialBalance: 10000,
        holdings: [],
        transactions: [],
        holdingsValue: null,
        totalPortfolioValue: null,
        profitLoss: null,
        profitLossPercentage: null,
    });

    // Trading state

    const [coinId, setCoinId] = useState("bitcoin");
    const [quantity, setQuantity] = useState("");
    const [tradeType, setTradeType] = useState("BUY");

    // Application state

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [refreshError, setRefreshError] = useState("");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [accountReady, setAccountReady] = useState(false);
    const [retry, setRetry] = useState(0);
    const [resetFeedback, setResetFeedback] = useState(false);

    const requestVersion = useRef(0);
    const actionInProgress = useRef(false);

    const coins = getMarketCoins();

    const selectedCoin = coins.find(
        (coin) => coin.id === coinId
    );

    const holdings = portfolio.holdings || [];
    const transactions = portfolio.transactions || [];

    const selectedHolding = holdings.find(
        (holding) => holding.coinId === coinId
    );

    const isBuy = tradeType === "BUY";

    // Format monetary values

    const formatMoney = (value, decimals = 2) =>
        Number.isFinite(value)
            ? formatFromGBP(value, decimals)
            : "Unavailable";

    // Format profit and loss

    const formatSignedMoney = (value) => {
        const formatted = formatMoney(value);

        return Number.isFinite(value) &&
            value > 0 &&
            formatted !== "N/A"
            ? `+${formatted}`
            : formatted;
    };

    // Format cryptocurrency quantities

    const formatQuantity = (value) =>
        value != null && Number.isFinite(Number(value))
            ? Number(value).toLocaleString("en-GB", {
                maximumFractionDigits: 12,
            })
            : "Unavailable";

    // Format percentage returns

    const formatPercentage = (value) =>
        Number.isFinite(value)
            ? `${value > 0 ? "+" : ""}${value.toFixed(2)}%`
            : "Unavailable";

    // Format transaction dates

    const formatDate = (value) => {
        if (!value) return "Unavailable";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Unavailable"
            : date.toLocaleString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            });
    };

    // Portfolio performance colour

    const profitLoss = portfolio.profitLoss;

    const profitColour =
        !Number.isFinite(profitLoss) || profitLoss === 0
            ? "text-gray-900 dark:text-white"
            : profitLoss > 0
            ? "text-green-600 dark:text-green-400"
            : "text-red-600 dark:text-red-400";

    // Transaction statistics

    const buyOrders = transactions.filter(
        (transaction) => transaction.type === "BUY"
    ).length;

    const sellOrders = transactions.filter(
        (transaction) => transaction.type === "SELL"
    ).length;

    // Calculate cryptocurrency allocation

    const allocationFor = (holding) =>
        Number.isFinite(portfolio.holdingsValue) &&
        portfolio.holdingsValue > 0 &&
        Number.isFinite(holding.currentValue) &&
        holding.currentValue >= 0
            ? holding.currentValue /
                portfolio.holdingsValue *
                100
            : null;

    const allocationReady =
        accountReady &&
        holdings.length > 0 &&
        holdings.every(
            (holding) => allocationFor(holding) !== null
        );

    const showMoney = (value) =>
        accountReady
            ? formatMoney(value)
            : "Unavailable";

    const tradeDisabled = processing || !accountReady;

    // Load account and automatically refresh market valuations

    useEffect(() => {

        if (processing) return;

        let active = true;
        let fetching = false;

        const loadPortfolio = async () => {

            if (fetching || actionInProgress.current) {
                return;
            }

            fetching = true;

            const version = ++requestVersion.current;

            try {

                setRefreshing(true);

                const data = await getPaperPortfolio();

                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setPortfolio(data);
                    setAccountReady(true);
                    setRefreshError("");
                }

            } catch (err) {

                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setRefreshError(
                        err.response?.data?.details ||
                        err.response?.data?.error ||
                        "Unable to refresh Paper Trading data."
                    );
                }

            } finally {

                fetching = false;

                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        loadPortfolio();

        const interval = setInterval(
            loadPortfolio,
            REFRESH_INTERVAL
        );

        return () => {
            active = false;
            clearInterval(interval);
        };

    }, [processing, retry]);

    // Clear input when display currency changes

    useEffect(() => {
        setQuantity("");
    }, [currency[0]]);

    // Switch between Buy and Sell

    const changeTradeType = (type) => {
        setTradeType(type);
        setQuantity("");
        setMessage("");
        setError("");
        setResetFeedback(false);
    };

    // Execute a virtual cryptocurrency trade

    const handleTrade = async (e) => {

        e.preventDefault();

        if (
            actionInProgress.current ||
            processing ||
            !accountReady
        ) return;

        setResetFeedback(false);
        setMessage("");
        setError("");

        const inputAmount = Number(quantity);

        if (
            !Number.isFinite(inputAmount) ||
            inputAmount <= 0
        ) {
            setError("Please enter a valid amount.");
            return;
        }

        // Convert purchase amount into GBP

        const convertedAmount = isBuy
            ? convertToGBP(inputAmount)
            : inputAmount;

        if (!Number.isFinite(convertedAmount)) {
            setError("Exchange rates are unavailable.");
            return;
        }

        const amount = isBuy
            ? Number(convertedAmount.toFixed(2))
            : convertedAmount;

        // Validate purchase amount

        if (isBuy && amount < 0.01) {
            setError(
                `Minimum purchase amount is approximately ${formatMoney(0.01)}.`
            );
            return;
        }

        // Validate available balance

        if (isBuy && amount > portfolio.balance) {
            setError("Insufficient virtual balance.");
            return;
        }

        // Validate sell quantity

        if (
            !isBuy &&
            (
                !selectedHolding ||
                amount > selectedHolding.quantity
            )
        ) {
            setError(
                "Insufficient cryptocurrency holdings."
            );
            return;
        }

        try {

            actionInProgress.current = true;
            requestVersion.current += 1;

            setProcessing(true);
            setRefreshing(false);

            const updatedPortfolio = isBuy
                ? await buyCrypto(coinId, amount)
                : await sellCrypto(coinId, amount);

            setPortfolio(updatedPortfolio);
            setQuantity("");
            setRefreshError("");

            setMessage(
                isBuy
                    ? "Purchase completed successfully!"
                    : "Sale completed successfully!"
            );

        } catch (err) {

            setError(
                err.response?.data?.details ||
                err.response?.data?.error ||
                "Transaction or portfolio refresh failed. Check your balance before trying again."
            );

        } finally {

            actionInProgress.current = false;
            setProcessing(false);
        }
    };

    // Reset virtual trading account

    const handleReset = async () => {

        if (
            actionInProgress.current ||
            processing ||
            !accountReady
        ) return;

        const confirmed = window.confirm(
            "Reset your Paper Trading account? Your holdings and transaction history will be permanently deleted."
        );

        if (!confirmed) return;

        try {

            actionInProgress.current = true;
            requestVersion.current += 1;

            setProcessing(true);
            setRefreshing(false);
            setResetFeedback(true);
            setMessage("");
            setError("");

            const updatedPortfolio =
                await resetPaperPortfolio();

            setPortfolio(updatedPortfolio);
            setQuantity("");
            setRefreshError("");

            setMessage(
                "Paper Trading account has been reset."
            );

        } catch (err) {

            setError(
                err.response?.data?.details ||
                err.response?.data?.error ||
                "Unable to reset or refresh account."
            );

        } finally {

            actionInProgress.current = false;
            setProcessing(false);
        }
    };

    // Success and error messages

    const feedback = (
        <>
            {message && (
                <div
                    role="status"
                    className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-400"
                >
                    {message}
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                >
                    {error}
                </div>
            )}
        </>
    );

    // Loading screen

    if (loading) {
        return (
            <div
                role="status"
                className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 dark:bg-gray-900 dark:text-white"
            >
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                Loading Paper Trading account...
            </div>
        );
    }

    return (

        <main className="min-h-screen bg-gray-50 px-4 py-6 dark:bg-gray-900 sm:py-8">

            <div className="mx-auto max-w-6xl space-y-6">

                {/* Page heading */}

                <header className="flex flex-wrap items-start justify-between gap-4">

                    <div>

                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            Virtual Trading Simulator
                        </p>

                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            Paper Trading
                        </h1>

                        <p className={`${muted} mt-2`}>
                            Practise cryptocurrency trading
                            without using real money.
                        </p>

                        <p className={`${muted} mt-1`}>
                            Display currency: {currency[0]}
                        </p>

                    </div>

                    {/* Manual refresh */}

                    <button
                        type="button"
                        onClick={() =>
                            setRetry((value) => value + 1)
                        }
                        disabled={processing || refreshing}
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
                    >
                        {refreshing
                            ? "Refreshing..."
                            : "Refresh portfolio"}
                    </button>

                </header>

                {/* Refresh information */}

                <div
                    role="status"
                    className={`${muted} flex flex-wrap justify-between gap-2`}
                >
                    <span>
                        Valuations refresh every 60 seconds.
                    </span>

                    <span>
                        {processing
                            ? "Processing transaction..."
                            : refreshing
                            ? "Refreshing..."
                            : refreshError
                            ? "Refresh failed"
                            : accountReady
                            ? "Portfolio loaded"
                            : "Portfolio unavailable"}
                    </span>

                </div>

                {/* Refresh error */}

                {refreshError && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    >

                        {refreshError}

                        {accountReady && (
                            <p>
                                Showing the last loaded portfolio.
                                Values may be outdated.
                            </p>
                        )}

                        <p>Retrying automatically.</p>

                    </div>

                )}

                {/* Valuation warning */}

                {accountReady && portfolio.valuationMessage && (

                    <div
                        role="status"
                        className="rounded-lg bg-yellow-100 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    >
                        {portfolio.valuationMessage}
                    </div>

                )}

                {/* Market price timestamp */}

                {portfolio.marketDataUpdatedAt && (

                    <p className={muted}>
                        Oldest market price retrieval:{" "}
                        {formatDate(
                            portfolio.marketDataUpdatedAt
                        )}
                    </p>

                )}

                {/* Portfolio summary cards */}

                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

                    <Metric
                        title="Available Balance"
                        value={showMoney(portfolio.balance)}
                        note="Virtual cash available for trading"
                    />

                    <Metric
                        title="Total Portfolio Value"
                        value={showMoney(
                            portfolio.totalPortfolioValue
                        )}
                        note="Cash + cryptocurrency holdings"
                    />

                    <Metric
                        title="Total Profit / Loss"
                        value={
                            accountReady
                                ? formatSignedMoney(profitLoss)
                                : "Unavailable"
                        }
                        tone={profitColour}
                        note={
                            accountReady
                                ? `${formatPercentage(
                                    portfolio.profitLossPercentage
                                )} total return since account creation or reset`
                                : "Account unavailable"
                        }
                    />

                    <Metric
                        title="Holdings Value"
                        value={showMoney(
                            portfolio.holdingsValue
                        )}
                        note="Combined market value of your assets"
                    />

                    <Metric
                        title="Initial Balance"
                        value={showMoney(
                            portfolio.initialBalance ?? 10000
                        )}
                        note="Starting virtual capital"
                    />

                    <Metric
                        title="Cryptocurrencies Held"
                        value={
                            accountReady
                                ? holdings.length
                                : "Unavailable"
                        }
                        note="Different assets owned"
                    />

                </section>

                {/* Trading form and allocation chart */}

                <div className="grid items-start gap-6 lg:grid-cols-2">

                    {/* Trading form */}

                    <section className={card}>

                        <h2 className={heading}>
                            Place a Trade
                        </h2>

                        <p className={`${muted} mt-1`}>
                            Choose an asset and simulate a
                            purchase or sale.
                        </p>

                        <form
                            onSubmit={handleTrade}
                            className="mt-5 space-y-4"
                        >

                            {/* Buy and Sell tabs */}

                            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-700">

                                {["BUY", "SELL"].map((type) => (

                                    <button
                                        key={type}
                                        type="button"
                                        aria-pressed={
                                            tradeType === type
                                        }
                                        disabled={tradeDisabled}
                                        onClick={() =>
                                            changeTradeType(type)
                                        }
                                        className={`rounded-lg py-3 font-semibold disabled:opacity-50 ${
                                            tradeType === type
                                                ? type === "BUY"
                                                    ? "bg-green-600 text-white"
                                                    : "bg-red-600 text-white"
                                                : "text-gray-600 dark:text-gray-300"
                                        }`}
                                    >
                                        {type === "BUY"
                                            ? "Buy"
                                            : "Sell"}
                                    </button>

                                ))}

                            </div>

                            {/* Cryptocurrency selector */}

                            <div>

                                <label
                                    htmlFor="trade-coin"
                                    className={label}
                                >
                                    Cryptocurrency
                                </label>

                                <select
                                    id="trade-coin"
                                    value={coinId}
                                    disabled={tradeDisabled}
                                    className={input}
                                    onChange={(e) => {
                                        setCoinId(e.target.value);
                                        setQuantity("");
                                        setMessage("");
                                        setError("");
                                    }}
                                >

                                    {coins.map((coin) => (

                                        <option
                                            key={coin.id}
                                            value={coin.id}
                                        >
                                            {coin.name} ({coin.symbol})
                                        </option>

                                    ))}

                                </select>

                            </div>

                            {/* Trade amount */}

                            <div>

                                <label
                                    htmlFor="trade-amount"
                                    className={label}
                                >
                                    {isBuy
                                        ? `Purchase Amount (${currency[0]})`
                                        : "Quantity to Sell"}
                                </label>

                                <input
                                    id="trade-amount"
                                    type="number"
                                    min={
                                        isBuy
                                            ? "0.01"
                                            : "0.000000000001"
                                    }
                                    step={
                                        isBuy ? "0.01" : "any"
                                    }
                                    value={quantity}
                                    disabled={tradeDisabled}
                                    onChange={(e) =>
                                        setQuantity(e.target.value)
                                    }
                                    placeholder={
                                        isBuy
                                            ? `Enter amount in ${currency[0]}`
                                            : "Enter coin quantity"
                                    }
                                    required
                                    className={input}
                                />

                            </div>

                            {/* Balance and execution information */}

                            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-700 dark:text-gray-300">

                                {isBuy ? (

                                    <>
                                        Available balance:{" "}

                                        <strong>
                                            {showMoney(
                                                portfolio.balance
                                            )}
                                        </strong>
                                    </>

                                ) : (

                                    <>
                                        Available quantity:{" "}

                                        <strong>

                                            {accountReady
                                                ? formatQuantity(
                                                    selectedHolding?.quantity ?? 0
                                                )
                                                : "Unavailable"}

                                            {" "}
                                            {selectedCoin?.symbol}

                                        </strong>
                                    </>

                                )}

                                <p className="mt-2 text-xs">
                                    Execution uses the latest
                                    available price from the backend.
                                    Displayed valuations are not
                                    guaranteed execution prices.
                                </p>

                            </div>

                            {/* Execute trade */}

                            <button
                                type="submit"
                                disabled={tradeDisabled}
                                className={`w-full rounded-lg p-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                                    isBuy
                                        ? "bg-green-600 hover:bg-green-700"
                                        : "bg-red-600 hover:bg-red-700"
                                }`}
                            >

                                {processing
                                    ? "Processing..."
                                    : `${
                                        isBuy ? "Buy" : "Sell"
                                    } ${
                                        selectedCoin?.name ||
                                        "Cryptocurrency"
                                    }`}

                            </button>

                        </form>

                        {!resetFeedback && feedback}

                    </section>

                    {/* Portfolio allocation chart */}

                    <section className={card}>

                        <h2 className={heading}>
                            Portfolio Allocation
                        </h2>

                        <p className={`${muted} mt-1`}>
                            Asset distribution by holdings value,
                            excluding cash.
                        </p>

                        {allocationReady ? (

                            <>

                                {/* Stacked allocation chart */}

                                <div className="mt-6 flex h-5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">

                                    {holdings.map((holding, index) => (

                                        <div
                                            key={holding.coinId}
                                            title={`${
                                                holding.coinName ||
                                                holding.coinId
                                            }: ${
                                                allocationFor(
                                                    holding
                                                ).toFixed(2)
                                            }%`}
                                            style={{
                                                width: `${Math.min(
                                                    100,
                                                    allocationFor(
                                                        holding
                                                    )
                                                )}%`,
                                                backgroundColor:
                                                    colours[
                                                        index %
                                                        colours.length
                                                    ],
                                            }}
                                        />

                                    ))}

                                </div>

                                {/* Allocation legend */}

                                <div className="mt-5 space-y-4">

                                    {holdings.map((holding, index) => (

                                        <div
                                            key={holding.coinId}
                                            className="flex items-center justify-between gap-3 text-sm"
                                        >

                                            <div className="flex min-w-0 items-center gap-2 text-gray-700 dark:text-gray-300">

                                                <span
                                                    className="h-3 w-3 shrink-0 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            colours[
                                                                index %
                                                                colours.length
                                                            ],
                                                    }}
                                                />

                                                <span className="break-words">
                                                    {holding.coinName ||
                                                        holding.coinId}
                                                </span>

                                            </div>

                                            <span className="shrink-0 font-semibold tabular-nums text-gray-900 dark:text-white">

                                                {allocationFor(
                                                    holding
                                                ).toFixed(2)}%

                                            </span>

                                        </div>

                                    ))}

                                </div>

                                {(portfolio.marketDataStale ||
                                    refreshError) && (

                                    <p className="mt-4 text-xs text-orange-600 dark:text-orange-400">
                                        Allocation uses potentially
                                        outdated prices.
                                    </p>

                                )}

                            </>

                        ) : (

                            <p className={`${muted} py-10 text-center`}>

                                {!accountReady
                                    ? "Portfolio unavailable."
                                    : holdings.length === 0
                                    ? "Buy cryptocurrency to see your allocation."
                                    : "Allocation is unavailable until all holdings have valid market prices."}

                            </p>

                        )}

                    </section>

                </div>

                {/* Cryptocurrency holdings */}

                <section className={card}>

                    <h2 className={heading}>
                        My Holdings
                    </h2>

                    <p className={`${muted} mt-1 mb-5`}>
                        Cryptocurrency quantities, prices and
                        market values.
                    </p>

                    {!accountReady || holdings.length === 0 ? (

                        <p className={`${muted} py-8 text-center`}>

                            {accountReady
                                ? "No cryptocurrency holdings available."
                                : "Unable to load holdings."}

                        </p>

                    ) : (

                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[650px] text-left">

                                <thead className="bg-gray-50 text-sm text-gray-500 dark:bg-gray-700 dark:text-gray-300">

                                    <tr>

                                        {[
                                            "Cryptocurrency",
                                            "Symbol",
                                            "Quantity",
                                            "Current Price",
                                            "Market Value",
                                            "Allocation",
                                        ].map((title) => (

                                            <th
                                                key={title}
                                                scope="col"
                                                className="whitespace-nowrap p-3"
                                            >
                                                {title}
                                            </th>

                                        ))}

                                    </tr>

                                </thead>

                                <tbody>

                                    {holdings.map((holding) => (

                                        <tr
                                            key={holding.coinId}
                                            className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/50"
                                        >

                                            {/* Cryptocurrency name */}

                                            <td className={`${cell} font-semibold`}>

                                                {holding.coinName ||
                                                    holding.coinId}

                                            </td>

                                            {/* Symbol */}

                                            <td className={cell}>
                                                {holding.symbol}
                                            </td>

                                            {/* Quantity */}

                                            <td className={cell}>

                                                {formatQuantity(
                                                    holding.quantity
                                                )}

                                            </td>

                                            {/* Market price */}

                                            <td className={cell}>

                                                {formatMoney(
                                                    holding.currentPrice,
                                                    8
                                                )}

                                                {holding.marketDataStale && (

                                                    <p className="text-xs text-orange-500">
                                                        Cached price
                                                    </p>

                                                )}

                                            </td>

                                            {/* Holding value */}

                                            <td className={`${cell} font-semibold`}>

                                                {formatMoney(
                                                    holding.currentValue
                                                )}

                                            </td>

                                            {/* Allocation */}

                                            <td className={cell}>

                                                {allocationFor(
                                                    holding
                                                ) === null ? (

                                                    "N/A"

                                                ) : (

                                                    <div className="min-w-24">

                                                        {allocationFor(
                                                            holding
                                                        ).toFixed(2)}%

                                                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">

                                                            <div
                                                                className="h-full rounded-full bg-blue-500"
                                                                style={{
                                                                    width: `${Math.min(
                                                                        100,
                                                                        allocationFor(
                                                                            holding
                                                                        )
                                                                    )}%`,
                                                                }}
                                                            />

                                                        </div>

                                                    </div>

                                                )}

                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>

                {/* Transaction history */}

                <section className={card}>

                    <h2 className={heading}>
                        Transaction History
                    </h2>

                    <p className={`${muted} mt-1 mb-5`}>
                        Review all previous virtual purchases
                        and sales.
                    </p>

                    {/* Transaction statistics */}

                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

                        {[
                            [
                                "Total Trades",
                                transactions.length,
                                "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-white",
                            ],
                            [
                                "Buy Orders",
                                buyOrders,
                                "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
                            ],
                            [
                                "Sell Orders",
                                sellOrders,
                                "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
                            ],
                        ].map(([title, count, style]) => (

                            <div
                                key={title}
                                className={`rounded-xl p-4 ${style}`}
                            >

                                <p className="text-sm">
                                    {title}
                                </p>

                                <p className="mt-1 text-2xl font-bold">

                                    {accountReady
                                        ? count
                                        : "N/A"}

                                </p>

                            </div>

                        ))}

                    </div>

                    {/* Transaction table */}

                    {!accountReady ||
                    transactions.length === 0 ? (

                        <p className={`${muted} py-8 text-center`}>

                            {accountReady
                                ? "No transactions yet. Your purchases and sales will appear here."
                                : "Unable to load transaction history."}

                        </p>

                    ) : (

                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[720px] text-left">

                                <thead className="bg-gray-50 text-sm text-gray-500 dark:bg-gray-700 dark:text-gray-300">

                                    <tr>

                                        {[
                                            "Cryptocurrency",
                                            "Type",
                                            "Quantity",
                                            "Execution Price",
                                            "Total Value",
                                            "Date & Time",
                                        ].map((title) => (

                                            <th
                                                key={title}
                                                scope="col"
                                                className="whitespace-nowrap p-3"
                                            >
                                                {title}
                                            </th>

                                        ))}

                                    </tr>

                                </thead>

                                <tbody>

                                    {transactions.map((transaction) => (

                                        <tr
                                            key={
                                                transaction.id ||
                                                transaction._id
                                            }
                                            className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/50"
                                        >

                                            {/* Cryptocurrency */}

                                            <td className={cell}>

                                                <p className="font-semibold">

                                                    {transaction.coinName ||
                                                        transaction.coinId}

                                                </p>

                                                <p className="text-xs text-gray-500 dark:text-gray-400">

                                                    {transaction.symbol}

                                                </p>

                                            </td>

                                            {/* Transaction type */}

                                            <td className={cell}>

                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                        transaction.type === "BUY"
                                                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                                    }`}
                                                >

                                                    {transaction.type}

                                                </span>

                                            </td>

                                            {/* Quantity */}

                                            <td className={cell}>

                                                {formatQuantity(
                                                    transaction.quantity
                                                )}

                                            </td>

                                            {/* Execution price */}

                                            <td className={cell}>

                                                {formatMoney(
                                                    transaction.price,
                                                    8
                                                )}

                                            </td>

                                            {/* Total value */}

                                            <td className={`${cell} font-semibold`}>

                                                {formatMoney(
                                                    transaction.total
                                                )}

                                            </td>

                                            {/* Transaction date */}

                                            <td className={cell}>

                                                {formatDate(
                                                    transaction.date ||
                                                    transaction.createdAt
                                                )}

                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>

                {/* Collapsible calculation information */}

                <details className={card}>

                    <summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">

                        How Portfolio Performance Is Calculated

                    </summary>

                    <div className={`${muted} mt-4 space-y-2`}>

                        <p>
                            Holdings Value =
                            Cryptocurrency Quantity × Market Price
                            (summed across assets)
                        </p>

                        <p>
                            Total Portfolio Value =
                            Available Balance + Holdings Value
                        </p>

                        <p>
                            Profit / Loss =
                            Total Portfolio Value − Initial Balance
                        </p>

                        <p>
                            Return Percentage =
                            (Profit / Loss ÷ Initial Balance) × 100
                        </p>

                        <p>
                            Monetary values are stored or calculated
                            in GBP and converted to your display
                            currency. Historical trades are displayed
                            using the selected currency conversion.
                        </p>

                        <p>
                            Market prices use the backend cache
                            and can be unavailable or outdated
                            during API interruptions.
                            No real money is used.
                        </p>

                    </div>

                </details>

                {/* Reset account */}

                <section className={`${card} border-red-200 dark:border-red-900/60`}>

                    <h2 className="text-xl font-semibold text-red-600 dark:text-red-400">

                        Reset Account

                    </h2>

                    <p className={`${muted} mt-2 mb-4`}>

                        Permanently clear holdings and transaction
                        history and restore the virtual balance to{" "}

                        {formatMoney(10000)}.

                    </p>

                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={tradeDisabled}
                        className="rounded-lg bg-red-600 px-5 py-3 font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >

                        {processing && resetFeedback
                            ? "Resetting..."
                            : "Reset Paper Trading Account"}

                    </button>

                    {resetFeedback && feedback}

                </section>

            </div>

        </main>

    );
}
