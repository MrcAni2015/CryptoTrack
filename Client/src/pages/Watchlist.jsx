
import { useState, useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";

import StarIcon from "@mui/icons-material/Star";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import ViewListIcon from "@mui/icons-material/ViewList";
import GridViewIcon from "@mui/icons-material/GridView";
import SwapVertIcon from "@mui/icons-material/SwapVert";

import Form from "../components/Form";
import CoinGeckoAttribution from "../components/CoinGeckoAttribution";

import { useCurrency } from "../context/CurrencyContext";
import { createAlert } from "../services/alertsService";
import api from "../services/api";

const REFRESH_INTERVAL = 60000;

const ALERT_COINS = [
    "bitcoin",
    "ethereum",
    "solana",
    "binancecoin",
    "tether",
    "ripple",
];

const card =
    "min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800";

const muted =
    "text-sm text-gray-500 dark:text-gray-400";

const heading =
    "text-xl font-semibold text-gray-900 dark:text-white";

const input =
    "w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white";

const cell =
    "whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-700 dark:text-gray-300";

const emptyMarket = {
    key: "",
    coins: [],
    loading: false,
    error: "",
    updated: null,
};

// Format percentage change

function formatChange(value) {
    if (!Number.isFinite(value)) {
        return "N/A";
    }

    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

// Performance colours

function getChangeColour(value) {
    if (!Number.isFinite(value) || value === 0) {
        return "text-gray-500 dark:text-gray-400";
    }

    return value > 0
        ? "text-green-600 dark:text-green-400"
        : "text-red-600 dark:text-red-400";
}

// Reusable cryptocurrency logo

function CoinLogo({ coin, large = false }) {
    const size = large
        ? "h-12 w-12"
        : "h-10 w-10";

    return coin.image ? (
        <img
            src={coin.image}
            alt={`${coin.name} logo`}
            loading="lazy"
            className={`${size} shrink-0 rounded-full object-contain`}
        />
    ) : (
        <div
            className={`${size} flex shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400`}
        >
            {coin.symbol?.toUpperCase() || "CR"}
        </div>
    );
}

// Summary metric card

function MetricCard({
    title,
    value,
    description,
    icon,
    colour,
    iconColour,
}) {
    return (
        <div className={card}>

            <div className="flex items-start justify-between gap-3">

                <p className={muted}>
                    {title}
                </p>

                <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconColour}`}
                >
                    {icon}
                </div>

            </div>

            <h2
                className={`mt-3 break-words text-3xl font-bold tabular-nums ${colour}`}
            >
                {value}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                {description}
            </p>

        </div>
    );
}

// Best and worst performer card

function PerformerCard({ title, coin, best, formatMoney }) {
    return (
        <section className={card}>

            <div className="mb-5 flex items-center gap-2">

                {best ? (
                    <TrendingUpIcon className="text-green-500" />
                ) : (
                    <TrendingDownIcon className="text-red-500" />
                )}

                <h2 className={heading}>
                    {title}
                </h2>

            </div>

            {coin ? (

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-3">

                        <CoinLogo coin={coin} large />

                        <div>

                            <p className="font-bold text-gray-900 dark:text-white">
                                {coin.name}
                            </p>

                            <p className={muted}>
                                {coin.symbol?.toUpperCase()}
                            </p>

                            <p className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                                {formatMoney(coin.current_price, 8)}
                            </p>

                        </div>

                    </div>

                    <div className="text-right">

                        <p
                            className={`text-2xl font-bold ${getChangeColour(
                                coin.price_change_percentage_24h
                            )}`}
                        >
                            {formatChange(
                                coin.price_change_percentage_24h
                            )}
                        </p>

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            24-hour change
                        </p>

                    </div>

                </div>

            ) : (

                <p className={`${muted} py-5 text-center`}>
                    No performance data available.
                </p>

            )}

        </section>
    );
}

// Main Watchlist page

const Watchlist = ({
    watchlist,
    toggleWatchlist,
    addCoin,
    form,
    toggleForm,
    coinData,
}) => {

    const {
        currency,
        formatCurrency,
        convertToGBP,
    } = useCurrency();

    // Watchlist display controls

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [sortBy, setSortBy] = useState("market_cap_rank");
    const [sortOrder, setSortOrder] = useState("asc");
    const [view, setView] = useState("table");

    // Market data state

    const [market, setMarket] = useState(emptyMarket);
    const [retry, setRetry] = useState(0);

    // Price alert state

    const [alertCoin, setAlertCoin] = useState(null);
    const [alertCondition, setAlertCondition] = useState("above");
    const [alertTarget, setAlertTarget] = useState("");
    const [alertSaving, setAlertSaving] = useState(false);
    const [alertMessage, setAlertMessage] = useState("");
    const [alertError, setAlertError] = useState("");

    const alertFormRef = useRef(null);
    const alertSavingRef = useRef(false);

    const watchlistIds = [
        ...new Set(
            (Array.isArray(watchlist) ? watchlist : [])
                .filter(
                    (id) =>
                        typeof id === "string" &&
                        id.trim().length > 0
                )
        ),
    ].sort();

    const idsKey = watchlistIds.join(",");

    // Retrieve cryptocurrency market prices

    useEffect(() => {
        if (!idsKey) {
            setMarket(emptyMarket);
            return;
        }

        let active = true;
        let fetching = false;

        const controller = new AbortController();

        const loadMarketData = async () => {
            if (fetching) return;

            fetching = true;

            setMarket((previous) => ({
                key: idsKey,
                coins:
                    previous.key === idsKey
                        ? previous.coins
                        : [],
                loading: true,
                error: "",
                updated:
                    previous.key === idsKey
                        ? previous.updated
                        : null,
            }));

            try {
                const ids = idsKey.split(",");
                const batches = [];

                for (let i = 0; i < ids.length; i += 100) {
                    batches.push(ids.slice(i, i + 100));
                }

                const responses = await Promise.all(
                    batches.map((batch) =>
                        api.get("/market/coins", {
                            params: {
                                ids: batch.join(","),
                                per_page: 100,
                                page: 1,
                            },
                            signal: controller.signal,
                            timeout: 30000,
                        })
                    )
                );

                if (
                    responses.some(
                        (response) =>
                            !Array.isArray(response.data)
                    )
                ) {
                    throw new Error("Invalid market data.");
                }

                const data = responses.flatMap(
                    (response) => response.data
                );

                if (active) {
                    setMarket({
                        key: idsKey,
                        coins: data,
                        loading: false,
                        error: "",
                        updated: new Date(),
                    });
                }

            } catch (err) {
                if (active) {
                    setMarket((previous) => ({
                        ...previous,
                        loading: false,
                        error:
                            "Unable to refresh market prices. Retrying automatically.",
                    }));
                }

            } finally {
                fetching = false;
            }
        };

        loadMarketData();

        const interval = setInterval(
            loadMarketData,
            REFRESH_INTERVAL
        );

        return () => {
            active = false;
            clearInterval(interval);
            controller.abort();
        };

    }, [idsKey, retry]);

    // Prevent old market data from being displayed
    // after the watchlist changes

    const currentMarket =
        market.key === idsKey
            ? market
            : emptyMarket;

    const loading =
        Boolean(idsKey) &&
        (
            market.key !== idsKey ||
            currentMarket.loading
        );

    const error = currentMarket.error;

    const updated = currentMarket.updated;

    // Match saved watchlist IDs with market data

    const coins = watchlistIds.map((id) => {
        const marketCoin = currentMarket.coins.find(
            (item) => item.id === id
        );

        return marketCoin || {
            id,
            name: id,
            symbol: "",
            current_price: null,
            market_cap: null,
            market_cap_rank: null,
            price_change_percentage_24h: null,
            unavailable: true,
        };
    });

    // Calculate market performance statistics

    const performanceCoins = coins.filter(
        (coin) =>
            Number.isFinite(
                coin.price_change_percentage_24h
            )
    );

    const gainingAssets = performanceCoins.filter(
        (coin) =>
            coin.price_change_percentage_24h > 0
    ).length;

    const decliningAssets = performanceCoins.filter(
        (coin) =>
            coin.price_change_percentage_24h < 0
    ).length;

    const averageChange =
        performanceCoins.length > 0
            ? performanceCoins.reduce(
                (sum, coin) =>
                    sum + coin.price_change_percentage_24h,
                0
            ) / performanceCoins.length
            : null;

    const rankedPerformance = [
        ...performanceCoins,
    ].sort(
        (a, b) =>
            b.price_change_percentage_24h -
            a.price_change_percentage_24h
    );

    const bestPerformer =
        rankedPerformance[0] || null;

    const worstPerformer =
        rankedPerformance[
            rankedPerformance.length - 1
        ] || null;

    const missingPrices = coins.filter(
        (coin) =>
            !Number.isFinite(coin.current_price) ||
            coin.current_price <= 0
    ).length;

    // Currency formatting

    const formatMoney = (value, decimals = 2) => {
        const rate = currency[1];

        if (
            !Number.isFinite(value) ||
            !Number.isFinite(rate) ||
            rate <= 0
        ) {
            return "Unavailable";
        }

        return formatCurrency(
            value * rate,
            decimals
        );
    };

    // Search and filter cryptocurrencies

    const searchTerm = search.trim().toLowerCase();

    const filteredCoins = coins.filter((coin) => {
        const matchesSearch =
            `${coin.name} ${coin.symbol} ${coin.id}`
                .toLowerCase()
                .includes(searchTerm);

        if (!matchesSearch) return false;

        const change =
            coin.price_change_percentage_24h;

        if (filter === "gainers") {
            return Number.isFinite(change) && change > 0;
        }

        if (filter === "losers") {
            return Number.isFinite(change) && change < 0;
        }

        return true;
    });

    // Sort watchlist

    const sortedCoins = [...filteredCoins].sort(
        (a, b) => {
            const direction =
                sortOrder === "asc" ? 1 : -1;

            if (sortBy === "name") {
                return (
                    a.name.localeCompare(b.name) *
                    direction
                );
            }

            const firstValue = a[sortBy];
            const secondValue = b[sortBy];

            if (
                !Number.isFinite(firstValue) &&
                !Number.isFinite(secondValue)
            ) {
                return 0;
            }

            if (!Number.isFinite(firstValue)) {
                return 1;
            }

            if (!Number.isFinite(secondValue)) {
                return -1;
            }

            return (
                (firstValue - secondValue) *
                direction
            );
        }
    );

    // Clear alert form when currency changes

    useEffect(() => {
        setAlertCoin(null);
        setAlertTarget("");
        setAlertError("");
    }, [currency[0]]);

    // Scroll to price alert form

    useEffect(() => {
        if (alertCoin) {
            alertFormRef.current?.scrollIntoView({
                behaviour: "smooth",
                behavior: "smooth",
                block: "start",
            });
        }
    }, [alertCoin]);

    // Open price alert creation form

    const openAlertForm = (coin) => {
        if (alertSavingRef.current) return;

        setAlertCoin(coin);
        setAlertTarget("");
        setAlertCondition("above");
        setAlertMessage("");
        setAlertError("");
    };

    // Create a price alert using the existing backend

    const handleCreateAlert = async (event) => {
        event.preventDefault();

        if (!alertCoin || alertSavingRef.current) {
            return;
        }

        setAlertError("");
        setAlertMessage("");

        if (!ALERT_COINS.includes(alertCoin.id)) {
            setAlertError(
                "This cryptocurrency is not currently supported by price alerts."
            );
            return;
        }

        const target = Number(alertTarget);

        if (
            !Number.isFinite(target) ||
            target <= 0
        ) {
            setAlertError(
                "Please enter a valid target price."
            );
            return;
        }

        const targetGBP = convertToGBP(target);

        if (
            !Number.isFinite(targetGBP) ||
            targetGBP <= 0
        ) {
            setAlertError(
                "Currency exchange rates are unavailable."
            );
            return;
        }

        try {
            alertSavingRef.current = true;
            setAlertSaving(true);

            await createAlert({
                coinId: alertCoin.id,
                condition: alertCondition,
                targetPrice: targetGBP,
            });

            setAlertMessage(
                `${alertCoin.name} price alert created successfully.`
            );

            setAlertCoin(null);
            setAlertTarget("");

        } catch (err) {
            setAlertError(
                err.response?.data?.details ||
                err.response?.data?.error ||
                "Unable to create price alert."
            );

        } finally {
            alertSavingRef.current = false;
            setAlertSaving(false);
        }
    };

    // Reusable cryptocurrency actions

    const renderActions = (coin) => (
        <div className="flex flex-wrap items-center gap-2">

            {/* Remove from watchlist */}

            <button
                type="button"
                title="Remove from watchlist"
                aria-label={`Remove ${coin.name} from watchlist`}
                onClick={() =>
                    toggleWatchlist(
                        coin.id,
                        coin.name
                    )
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-500 transition hover:bg-red-100 hover:text-red-600 dark:bg-amber-900/30 dark:text-amber-400"
            >
                <StarIcon fontSize="small" />
            </button>

            {/* Create price alert */}

            <button
                type="button"
                disabled={
                    !ALERT_COINS.includes(coin.id) ||
                    alertSaving
                }
                title={
                    ALERT_COINS.includes(coin.id)
                        ? "Create price alert"
                        : "Price alerts are unavailable for this cryptocurrency"
                }
                aria-label={`Create ${coin.name} price alert`}
                onClick={() => openAlertForm(coin)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100 text-purple-600 transition hover:bg-purple-200 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-purple-900/30 dark:text-purple-400"
            >
                <NotificationsNoneIcon fontSize="small" />
            </button>

            {/* Add to portfolio */}

            <button
                type="button"
                disabled={
                    coin.unavailable ||
                    !Number.isFinite(coin.current_price) ||
                    coin.current_price <= 0 ||
                    Boolean(error) ||
                    loading
                }
                onClick={() => toggleForm(coin)}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <AddIcon sx={{ fontSize: 16 }} />

                Add

            </button>

        </div>
    );

    // Preserve the existing portfolio management form

    if (form) {
        return (
            <Form
                title="Add to Portfolio"
                buttonText="Add"
                coinData={coinData}
                toggleForm={toggleForm}
                action={addCoin}
            />
        );
    }

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-6 sm:py-8 dark:bg-gray-900 dark:text-white">

            <div className="mx-auto max-w-7xl space-y-6">

                {/* Page heading */}

                <header className="flex flex-wrap items-start justify-between gap-4">

                    <div>

                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            Market Monitoring
                        </p>

                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            My Watchlist
                        </h1>

                        <p className={`${muted} mt-2`}>
                            Track your favourite cryptocurrencies
                            and monitor market movements.
                        </p>

                        <p className={`${muted} mt-1`}>
                            Display currency: {currency[0]}
                        </p>

                    </div>

                    <NavLink
                        to="/"
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >

                        <AddIcon fontSize="small" />

                        Explore Cryptocurrencies

                    </NavLink>

                </header>

                {/* Market summary cards */}

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <MetricCard
                        title="Watched Assets"
                        value={watchlistIds.length}
                        description="Cryptocurrencies in your watchlist"
                        icon={<StarIcon />}
                        colour="text-gray-900 dark:text-white"
                        iconColour="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                    />

                    <MetricCard
                        title="Gaining Assets"
                        value={
                            performanceCoins.length > 0
                                ? gainingAssets
                                : "N/A"
                        }
                        description="Positive 24-hour price change"
                        icon={<TrendingUpIcon />}
                        colour="text-green-600 dark:text-green-400"
                        iconColour="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                    />

                    <MetricCard
                        title="Declining Assets"
                        value={
                            performanceCoins.length > 0
                                ? decliningAssets
                                : "N/A"
                        }
                        description="Negative 24-hour price change"
                        icon={<TrendingDownIcon />}
                        colour="text-red-600 dark:text-red-400"
                        iconColour="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                    />

                    <MetricCard
                        title="Average 24h Change"
                        value={formatChange(averageChange)}
                        description={`Unweighted average of ${performanceCoins.length} available assets`}
                        icon={<ShowChartIcon />}
                        colour={getChangeColour(averageChange)}
                        iconColour="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
                    />

                </section>

                {/* Market data status */}

                <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">

                    <div>

                        <div className="flex items-center gap-2">

                            <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                    loading
                                        ? "animate-pulse bg-blue-500"
                                        : error || missingPrices > 0
                                        ? "bg-orange-500"
                                        : watchlistIds.length === 0
                                        ? "bg-gray-400"
                                        : "bg-green-500"
                                }`}
                            />

                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">

                                {loading
                                    ? "Refreshing market prices..."
                                    : error
                                    ? "Market data interrupted"
                                    : missingPrices > 0
                                    ? "Incomplete market data"
                                    : watchlistIds.length === 0
                                    ? "Your watchlist is empty"
                                    : "Market prices loaded"}

                            </p>

                        </div>

                        {updated && (

                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">

                                Last retrieved:{" "}

                                {updated.toLocaleTimeString("en-GB")}

                            </p>

                        )}

                    </div>

                    <div className="flex items-center gap-3">

                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            Auto-refresh: 60s
                        </span>

                        <button
                            type="button"
                            disabled={
                                loading ||
                                watchlistIds.length === 0
                            }
                            onClick={() =>
                                setRetry((value) => value + 1)
                            }
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                        >

                            <RefreshIcon
                                fontSize="small"
                                className={
                                    loading ? "animate-spin" : ""
                                }
                            />

                            Refresh

                        </button>

                    </div>

                </section>

                {/* Market data errors */}

                {error && (

                    <div
                        role="alert"
                        className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    >

                        {error}

                        {updated && (
                            <p className="mt-1">
                                Previously retrieved prices are
                                being displayed and may be outdated.
                            </p>
                        )}

                    </div>

                )}

                {!loading && !error && missingPrices > 0 && (

                    <div className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">

                        Market prices are unavailable for{" "}
                        {missingPrices} watched asset(s).
                        Statistics only use available data.

                    </div>

                )}

                {/* Best and worst performers */}

                <div className="grid gap-4 lg:grid-cols-2">

                    <PerformerCard
                        title="Best Performer"
                        coin={bestPerformer}
                        best={true}
                        formatMoney={formatMoney}
                    />

                    <PerformerCard
                        title="Worst Performer"
                        coin={worstPerformer}
                        best={false}
                        formatMoney={formatMoney}
                    />

                </div>

                {/* Price alert feedback */}

                {alertMessage && (

                    <div
                        role="status"
                        className="rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    >

                        <p>{alertMessage}</p>

                        <NavLink
                            to="/alerts"
                            className="mt-2 inline-block font-semibold underline"
                        >
                            View My Price Alerts
                        </NavLink>

                    </div>

                )}

                {/* Create price alert directly from watchlist */}

                {alertCoin && (

                    <section
                        ref={alertFormRef}
                        className={`${card} scroll-mt-24`}
                    >

                        <div className="mb-5 flex items-center gap-3">

                            <CoinLogo coin={alertCoin} />

                            <div>

                                <h2 className={heading}>
                                    Create {alertCoin.name} Alert
                                </h2>

                                <p className={muted}>
                                    Set a cryptocurrency price target.
                                </p>

                            </div>

                        </div>

                        <form
                            onSubmit={handleCreateAlert}
                            className="grid gap-4 sm:grid-cols-2"
                        >

                            <div>

                                <label
                                    htmlFor="watchlist-condition"
                                    className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Alert Condition
                                </label>

                                <select
                                    id="watchlist-condition"
                                    value={alertCondition}
                                    disabled={alertSaving}
                                    onChange={(e) =>
                                        setAlertCondition(e.target.value)
                                    }
                                    className={input}
                                >

                                    <option value="above">
                                        Price reaches or rises above
                                    </option>

                                    <option value="below">
                                        Price reaches or falls below
                                    </option>

                                </select>

                            </div>

                            <div>

                                <label
                                    htmlFor="watchlist-target"
                                    className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Target Price ({currency[0]})
                                </label>

                                <input
                                    id="watchlist-target"
                                    type="number"
                                    min="0"
                                    step="any"
                                    required
                                    disabled={alertSaving}
                                    value={alertTarget}
                                    onChange={(e) =>
                                        setAlertTarget(e.target.value)
                                    }
                                    placeholder="Enter target price"
                                    className={input}
                                />

                            </div>

                            {alertError && (

                                <p
                                    role="alert"
                                    className="rounded-lg bg-red-50 p-3 text-sm text-red-600 sm:col-span-2 dark:bg-red-900/30 dark:text-red-400"
                                >
                                    {alertError}
                                </p>

                            )}

                            <div className="flex gap-3 sm:col-span-2">

                                <button
                                    type="submit"
                                    disabled={alertSaving}
                                    className="flex-1 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >

                                    {alertSaving
                                        ? "Creating..."
                                        : "Create Price Alert"}

                                </button>

                                <button
                                    type="button"
                                    disabled={alertSaving}
                                    onClick={() => {
                                        setAlertCoin(null);
                                        setAlertTarget("");
                                        setAlertError("");
                                    }}
                                    className="rounded-lg bg-gray-100 px-5 py-3 text-sm font-semibold text-gray-700 dark:bg-gray-700 dark:text-white"
                                >
                                    Cancel
                                </button>

                            </div>

                        </form>

                    </section>

                )}

                {/* Main watchlist section */}

                <section className={card}>

                    <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                        <div>

                            <h2 className={heading}>
                                Watched Cryptocurrencies
                            </h2>

                            <p className={`${muted} mt-1`}>

                                {sortedCoins.length} of{" "}
                                {watchlistIds.length} cryptocurrencies

                            </p>

                        </div>

                        {/* Table and card view controls */}

                        <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-700">

                            <button
                                type="button"
                                aria-pressed={view === "table"}
                                onClick={() => setView("table")}
                                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${
                                    view === "table"
                                        ? "bg-white text-blue-600 shadow-sm dark:bg-gray-600 dark:text-blue-400"
                                        : "text-gray-500 dark:text-gray-300"
                                }`}
                            >

                                <ViewListIcon fontSize="small" />

                                Table

                            </button>

                            <button
                                type="button"
                                aria-pressed={view === "cards"}
                                onClick={() => setView("cards")}
                                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${
                                    view === "cards"
                                        ? "bg-white text-blue-600 shadow-sm dark:bg-gray-600 dark:text-blue-400"
                                        : "text-gray-500 dark:text-gray-300"
                                }`}
                            >

                                <GridViewIcon fontSize="small" />

                                Cards

                            </button>

                        </div>

                    </div>

                    {/* Search and sorting controls */}

                    <div className="mb-4 grid gap-3 lg:grid-cols-[1fr_auto_auto]">

                        <div className="relative">

                            <SearchIcon
                                fontSize="small"
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                type="search"
                                aria-label="Search watched cryptocurrencies"
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                                placeholder="Search cryptocurrencies..."
                                className={`${input} pl-10`}
                            />

                        </div>

                        <select
                            aria-label="Sort cryptocurrencies"
                            value={sortBy}
                            onChange={(e) => {
                                const field = e.target.value;

                                setSortBy(field);

                                setSortOrder(
                                    field === "name" ||
                                    field === "market_cap_rank"
                                        ? "asc"
                                        : "desc"
                                );
                            }}
                            className={input}
                        >

                            <option value="market_cap_rank">
                                Sort by: Market Rank
                            </option>

                            <option value="name">
                                Sort by: Name
                            </option>

                            <option value="current_price">
                                Sort by: Price
                            </option>

                            <option value="price_change_percentage_24h">
                                Sort by: 24h Change
                            </option>

                            <option value="market_cap">
                                Sort by: Market Cap
                            </option>

                        </select>

                        <button
                            type="button"
                            onClick={() =>
                                setSortOrder((previous) =>
                                    previous === "asc"
                                        ? "desc"
                                        : "asc"
                                )
                            }
                            className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                        >

                            <SwapVertIcon fontSize="small" />

                            {sortOrder === "asc"
                                ? "Ascending"
                                : "Descending"}

                        </button>

                    </div>

                    {/* Performance filters */}

                    <div className="mb-6 flex flex-wrap gap-2">

                        {[
                            {
                                id: "all",
                                label: "All",
                                count: watchlistIds.length,
                            },
                            {
                                id: "gainers",
                                label: "Gainers",
                                count: gainingAssets,
                            },
                            {
                                id: "losers",
                                label: "Losers",
                                count: decliningAssets,
                            },
                        ].map((item) => (

                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={filter === item.id}
                                onClick={() => setFilter(item.id)}
                                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                                    filter === item.id
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                                }`}
                            >

                                {item.label} ({item.count})

                            </button>

                        ))}

                    </div>

                    {/* Initial loading state */}

                    {loading && !updated ? (

                        <div
                            role="status"
                            className="flex flex-col items-center justify-center gap-4 py-16"
                        >

                            <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                            <p className={muted}>
                                Loading watched cryptocurrencies...
                            </p>

                        </div>

                    ) : watchlistIds.length === 0 ? (

                        /* Empty watchlist */

                        <div className="rounded-xl bg-gray-50 py-16 text-center dark:bg-gray-700/40">

                            <StarIcon
                                sx={{ fontSize: 52 }}
                                className="mb-4 text-gray-300 dark:text-gray-500"
                            />

                            <h3 className={heading}>
                                Your Watchlist Is Empty
                            </h3>

                            <p className={`${muted} mt-2`}>
                                Star cryptocurrencies on the Home page
                                to start monitoring them.
                            </p>

                            <NavLink
                                to="/"
                                className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                Explore Cryptocurrencies
                            </NavLink>

                        </div>

                    ) : sortedCoins.length === 0 ? (

                        /* No matching results */

                        <div className="rounded-xl bg-gray-50 py-12 text-center dark:bg-gray-700/40">

                            <SearchIcon
                                sx={{ fontSize: 48 }}
                                className="mb-3 text-gray-300 dark:text-gray-500"
                            />

                            <h3 className={heading}>
                                No Matching Cryptocurrencies
                            </h3>

                            <p className={`${muted} mt-2`}>
                                Try changing your search or filters.
                            </p>

                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setFilter("all");
                                }}
                                className="mt-4 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                            >
                                Clear Filters
                            </button>

                        </div>

                    ) : view === "table" ? (

                        /* Table view */

                        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">

                            <table className="w-full min-w-[900px] text-left">

                                <thead className="bg-gray-50 dark:bg-gray-700/50">

                                    <tr>

                                        {[
                                            "Rank",
                                            "Cryptocurrency",
                                            `Price (${currency[0]})`,
                                            "24h Change",
                                            "Market Cap",
                                            "Actions",
                                        ].map((title) => (

                                            <th
                                                key={title}
                                                scope="col"
                                                className="whitespace-nowrap px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300"
                                            >
                                                {title}
                                            </th>

                                        ))}

                                    </tr>

                                </thead>

                                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">

                                    {sortedCoins.map((coin) => (

                                        <tr
                                            key={coin.id}
                                            className="transition hover:bg-gray-50 dark:hover:bg-gray-700/40"
                                        >

                                            <td className={cell}>

                                                <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold dark:bg-gray-700">

                                                    {coin.market_cap_rank != null
                                                        ? `#${coin.market_cap_rank}`
                                                        : "N/A"}

                                                </span>

                                            </td>

                                            <td className="px-4 py-4">

                                                <div className="flex items-center gap-3">

                                                    <CoinLogo coin={coin} />

                                                    <div>

                                                        <p className="font-semibold text-gray-900 dark:text-white">
                                                            {coin.name}
                                                        </p>

                                                        <p className="text-xs uppercase text-gray-500 dark:text-gray-400">
                                                            {coin.symbol}
                                                        </p>

                                                    </div>

                                                </div>

                                            </td>

                                            <td className={`${cell} font-semibold tabular-nums`}>

                                                {formatMoney(
                                                    coin.current_price,
                                                    8
                                                )}

                                            </td>

                                            <td className={cell}>

                                                <div
                                                    className={`flex items-center gap-1 font-semibold ${getChangeColour(
                                                        coin.price_change_percentage_24h
                                                    )}`}
                                                >

                                                    {coin.price_change_percentage_24h > 0 && (
                                                        <TrendingUpIcon sx={{ fontSize: 18 }} />
                                                    )}

                                                    {coin.price_change_percentage_24h < 0 && (
                                                        <TrendingDownIcon sx={{ fontSize: 18 }} />
                                                    )}

                                                    {formatChange(
                                                        coin.price_change_percentage_24h
                                                    )}

                                                </div>

                                            </td>

                                            <td className={`${cell} tabular-nums`}>

                                                {formatMoney(
                                                    coin.market_cap,
                                                    0
                                                )}

                                            </td>

                                            <td className={cell}>

                                                {renderActions(coin)}

                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    ) : (

                        /* Cryptocurrency card view */

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                            {sortedCoins.map((coin) => (

                                <article
                                    key={coin.id}
                                    className="min-w-0 rounded-xl border border-gray-200 p-4 transition hover:border-blue-300 hover:shadow-md dark:border-gray-700 dark:hover:border-blue-600"
                                >

                                    <div className="flex items-center justify-between gap-3">

                                        <div className="flex min-w-0 items-center gap-3">

                                            <CoinLogo coin={coin} large />

                                            <div className="min-w-0">

                                                <h3 className="truncate font-bold text-gray-900 dark:text-white">
                                                    {coin.name}
                                                </h3>

                                                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">
                                                    {coin.symbol}
                                                </p>

                                            </div>

                                        </div>

                                        <span className="rounded-lg bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">

                                            {coin.market_cap_rank != null
                                                ? `#${coin.market_cap_rank}`
                                                : "N/A"}

                                        </span>

                                    </div>

                                    {/* Current price */}

                                    <div className="mt-5">

                                        <p className={muted}>
                                            Current Price
                                        </p>

                                        <p className="mt-1 break-words text-2xl font-bold tabular-nums text-gray-900 dark:text-white">

                                            {formatMoney(
                                                coin.current_price,
                                                8
                                            )}

                                        </p>

                                        <p
                                            className={`mt-2 text-sm font-semibold ${getChangeColour(
                                                coin.price_change_percentage_24h
                                            )}`}
                                        >

                                            {formatChange(
                                                coin.price_change_percentage_24h
                                            )}

                                            {" "}24h

                                        </p>

                                    </div>

                                    {/* Market cap */}

                                    <div className="my-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-700/50">

                                        <p className={muted}>
                                            Market Capitalisation
                                        </p>

                                        <p className="mt-1 break-words font-semibold text-gray-900 dark:text-white">

                                            {formatMoney(
                                                coin.market_cap,
                                                0
                                            )}

                                        </p>

                                    </div>

                                    {/* Card management actions */}

                                    <div className="border-t border-gray-200 pt-4 dark:border-gray-700">

                                        {renderActions(coin)}

                                    </div>

                                </article>

                            ))}

                        </div>

                    )}

                    {/* Watchlist footer */}

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2">

                        <p className="text-xs text-gray-500 dark:text-gray-400">

                            Showing {sortedCoins.length} of{" "}
                            {watchlistIds.length} watched assets.

                        </p>

                        <p className="text-xs text-gray-500 dark:text-gray-400">

                            Prices are refreshed every 60 seconds.

                        </p>

                    </div>

                </section>

                {/* Price alerts shortcut */}

                <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-5 dark:border-blue-900/50 dark:bg-blue-900/20">

                    <div className="flex items-center gap-4">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">

                            <NotificationsNoneIcon />

                        </div>

                        <div>

                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                Never Miss a Price Target
                            </h3>

                            <p className={`${muted} mt-1`}>
                                Create personalised cryptocurrency price alerts
                                and receive automatic notifications.
                            </p>

                        </div>

                    </div>

                    <NavLink
                        to="/alerts"
                        className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Manage Price Alerts
                    </NavLink>

                </section>

                {/* Data explanation */}

                <details className={card}>

                    <summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">
                        About Watchlist Market Data
                    </summary>

                    <div className={`${muted} mt-4 space-y-3`}>

                        <p>
                            Your Watchlist tracks cryptocurrency
                            market performance independently of
                            your investment portfolio.
                        </p>

                        <p>
                            Gaining and declining assets are
                            determined by their reported
                            24-hour price changes.
                        </p>

                        <p>
                            Average 24-hour change is an
                            unweighted average of available
                            cryptocurrency percentage changes.
                            It is not your portfolio return.
                        </p>

                        <p>
                            Market prices and capitalisation
                            are retrieved in USD and converted
                            into your selected display currency.
                        </p>

                        <p>
                            Price alerts are stored in GBP.
                            Direct alert creation supports
                            Bitcoin, Ethereum, Solana, BNB,
                            Tether and XRP.
                        </p>

                        <p>
                            Market prices may be delayed
                            due to API caching or interruptions.
                            The retrieval timestamp does not
                            guarantee that the underlying
                            market quote is real-time.
                        </p>

                    </div>

                </details>

                {/* CoinGecko attribution */}

                <footer className="py-3 text-center">

                    <CoinGeckoAttribution />

                </footer>

            </div>

        </main>
    );
};

export default Watchlist;
