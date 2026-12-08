
import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";

import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import StarOutlineIcon from "@mui/icons-material/StarOutline";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import SwapVertIcon from "@mui/icons-material/SwapVert";

import Table from "../components/Table";
import Form from "../components/Form";
import LoginWarning from "../components/LoginWarning";
import CoinGeckoAttribution from "../components/CoinGeckoAttribution";

import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";
import useTopCoins from "../hooks/useTopCoins";

const FEATURED_COINS = [
    "bitcoin",
    "ethereum",
    "binancecoin",
    "ripple",
];

const card =
    "min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800";

const heading =
    "text-xl font-semibold text-gray-900 dark:text-white";

const muted =
    "text-sm text-gray-500 dark:text-gray-400";

const input =
    "w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white";

// Format cryptocurrency percentage change

function formatChange(value) {
    if (!Number.isFinite(value)) {
        return "N/A";
    }

    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

// Determine performance colour

function getChangeColour(value) {
    if (!Number.isFinite(value) || value === 0) {
        return "text-gray-500 dark:text-gray-400";
    }

    return value > 0
        ? "text-green-600 dark:text-green-400"
        : "text-red-600 dark:text-red-400";
}

// Cryptocurrency logo

function CoinLogo({ coin }) {
    return coin.image ? (
        <img
            src={coin.image}
            alt={`${coin.name} logo`}
            loading="lazy"
            className="h-11 w-11 shrink-0 rounded-full object-contain"
        />
    ) : (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
            {coin.symbol?.toUpperCase() || "CR"}
        </div>
    );
}

// Featured cryptocurrency card

function FeaturedCoin({ coin, formatMoney }) {
    const change = coin.price_change_percentage_24h;

    return (
        <article className={`${card} transition hover:border-blue-300 hover:shadow-md dark:hover:border-blue-600`}>

            <div className="flex items-center gap-3">

                <CoinLogo coin={coin} />

                <div className="min-w-0">

                    <h3 className="truncate font-semibold text-gray-900 dark:text-white">
                        {coin.name}
                    </h3>

                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">
                        {coin.symbol}
                    </p>

                </div>

            </div>

            <p className="mt-5 break-words text-2xl font-bold tabular-nums text-gray-900 dark:text-white">

                {formatMoney(coin.current_price, 8)}

            </p>

            <div className={`mt-2 flex items-center gap-1 text-sm font-semibold ${getChangeColour(change)}`}>

                {change > 0 && (
                    <TrendingUpIcon fontSize="small" />
                )}

                {change < 0 && (
                    <TrendingDownIcon fontSize="small" />
                )}

                {formatChange(change)}

                <span className="ml-1 text-xs font-normal text-gray-400">
                    24h
                </span>

            </div>

            <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-700">

                <p className="text-xs text-gray-500 dark:text-gray-400">
                    Market Capitalisation
                </p>

                <p className="mt-1 break-words text-sm font-semibold text-gray-700 dark:text-gray-300">

                    {formatMoney(coin.market_cap, 0)}

                </p>

            </div>

        </article>
    );
}

// Quick access feature card

function FeatureCard({
    title,
    description,
    icon,
    colour,
    path,
}) {
    return (
        <NavLink
            to={path}
            className={`${card} group flex items-center gap-3 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md`}
        >

            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colour}`}>

                {icon}

            </div>

            <div className="min-w-0 flex-1">

                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">

                    {title}

                </h3>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">

                    {description}

                </p>

            </div>

            <ArrowForwardIcon
                fontSize="small"
                className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
            />

        </NavLink>
    );
}

// Hero banner

function HeroBanner({ isAuthenticated }) {
    return (
        <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-6 py-10 text-white sm:px-10 sm:py-14">

            {/* Decorative background */}

            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl"
            />

            <div className="relative grid items-center gap-8 lg:grid-cols-[1.5fr_1fr]">

                {/* Hero text */}

                <div>

                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-blue-200">

                        <ShowChartIcon sx={{ fontSize: 16 }} />

                        CryptoTrack Market Intelligence

                    </div>

                    <h1 className="max-w-3xl text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">

                        Explore the Cryptocurrency Market

                    </h1>

                    <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">

                        Track cryptocurrency prices, monitor market
                        movements, manage your portfolio and explore
                        intelligent trading tools in one place.

                    </p>

                    <div className="mt-7 flex flex-wrap gap-3">

                        <a
                            href="#cryptocurrency-market"
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >

                            Explore Market

                            <ArrowForwardIcon fontSize="small" />

                        </a>

                        {isAuthenticated && (

                            <NavLink
                                to="/dashboard"
                                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                            >

                                My Dashboard

                            </NavLink>

                        )}

                    </div>

                </div>

                {/* Decorative market illustration */}

                <div
                    aria-hidden="true"
                    className="hidden rounded-2xl border border-white/10 bg-white/5 p-5 lg:block"
                >

                    <div className="mb-4 flex items-center justify-between">

                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">

                            Market Intelligence

                        </p>

                        <ShowChartIcon className="text-blue-300" />

                    </div>

                    <svg
                        viewBox="0 0 400 180"
                        className="w-full"
                        fill="none"
                    >

                        <defs>

                            <linearGradient
                                id="marketGradient"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                            >

                                <stop
                                    offset="0%"
                                    stopColor="#60A5FA"
                                    stopOpacity="0.35"
                                />

                                <stop
                                    offset="100%"
                                    stopColor="#60A5FA"
                                    stopOpacity="0"
                                />

                            </linearGradient>

                        </defs>

                        {[30, 70, 110, 150].map((y) => (

                            <line
                                key={y}
                                x1="0"
                                y1={y}
                                x2="400"
                                y2={y}
                                stroke="white"
                                strokeOpacity="0.1"
                                strokeDasharray="5 5"
                            />

                        ))}

                        <path
                            d="M0 145 L25 130 L50 138 L75 105 L100 115 L125 85 L150 110 L175 75 L200 90 L225 55 L250 68 L275 40 L300 60 L325 32 L350 44 L375 20 L400 8 L400 180 L0 180 Z"
                            fill="url(#marketGradient)"
                        />

                        <path
                            d="M0 145 L25 130 L50 138 L75 105 L100 115 L125 85 L150 110 L175 75 L200 90 L225 55 L250 68 L275 40 L300 60 L325 32 L350 44 L375 20 L400 8"
                            stroke="#60A5FA"
                            strokeWidth="3"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                        />

                    </svg>

                    <p className="mt-3 text-center text-xs text-slate-400">

                        Illustrative market graphic

                    </p>

                </div>

            </div>

        </section>
    );
}

// Main market content

function MarketContent({
    watchlist,
    toggleWatchlist,
    toggleForm,
    search,
    setSearch,
    filter,
    setFilter,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    onRefresh,
    isAuthenticated,
}) {

    const {
        coins,
        loading,
        error,
    } = useTopCoins();

    const {
        currency,
        formatCurrency,
    } = useCurrency();

    const [updated, setUpdated] = useState(null);

    const marketCoins = Array.isArray(coins)
        ? coins
        : [];

    // Record successful data retrieval

    useEffect(() => {
        if (
            !loading &&
            !error &&
            Array.isArray(coins) &&
            coins.length > 0
        ) {
            setUpdated(new Date());
        }
    }, [coins, loading, error]);

    // Format market monetary values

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

    // Select featured cryptocurrencies

    const featuredCoins = FEATURED_COINS
        .map((id) =>
            marketCoins.find((coin) => coin.id === id)
        )
        .filter(Boolean);

    // Calculate market performance statistics

    const performanceCoins = marketCoins.filter(
        (coin) =>
            Number.isFinite(
                coin.price_change_percentage_24h
            )
    );

    const gainers = performanceCoins.filter(
        (coin) =>
            coin.price_change_percentage_24h > 0
    ).length;

    const losers = performanceCoins.filter(
        (coin) =>
            coin.price_change_percentage_24h < 0
    ).length;

    const unchanged = performanceCoins.filter(
        (coin) =>
            coin.price_change_percentage_24h === 0
    ).length;

    const gainingPercentage =
        performanceCoins.length > 0
            ? (gainers / performanceCoins.length) * 100
            : 0;

    const losingPercentage =
        performanceCoins.length > 0
            ? (losers / performanceCoins.length) * 100
            : 0;

    const unchangedPercentage =
        performanceCoins.length > 0
            ? (unchanged / performanceCoins.length) * 100
            : 0;

    // Calculate average market change

    const averageChange =
        performanceCoins.length > 0
            ? performanceCoins.reduce(
                (sum, coin) =>
                    sum + coin.price_change_percentage_24h,
                0
            ) / performanceCoins.length
            : null;

    // Search and filter market cryptocurrencies

    const searchTerm = search.trim().toLowerCase();

    const filteredCoins = marketCoins.filter((coin) => {

        const matchesSearch =
            `${coin.name || ""} ${coin.symbol || ""} ${coin.id || ""}`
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

        if (filter === "watchlist") {
            return (watchlist || []).includes(coin.id);
        }

        return true;
    });

    // Sort cryptocurrency market data

    const sortedCoins = [...filteredCoins].sort(
        (a, b) => {

            const direction =
                sortOrder === "asc" ? 1 : -1;

            if (sortBy === "name") {
                return (
                    String(a.name || "").localeCompare(
                        String(b.name || "")
                    ) * direction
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

    return (

        <>

            {/* Market overview */}

            <section>

                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

                    <div>

                        <h2 className={heading}>

                            Market Overview

                        </h2>

                        <p className={`${muted} mt-1`}>

                            Follow leading cryptocurrencies.

                        </p>

                    </div>

                    <span className={muted}>

                        Currency: {currency[0]}

                    </span>

                </div>

                {loading ? (

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        {FEATURED_COINS.map((id) => (

                            <div
                                key={id}
                                className={`${card} animate-pulse`}
                            >

                                <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-gray-700" />

                                <div className="mt-5 h-7 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />

                                <div className="mt-3 h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />

                            </div>

                        ))}

                    </div>

                ) : error ? (

                    <div className={card}>

                        <p className="text-sm text-orange-600 dark:text-orange-400">

                            Market overview is currently unavailable.

                        </p>

                    </div>

                ) : featuredCoins.length > 0 ? (

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        {featuredCoins.map((coin) => (

                            <FeaturedCoin
                                key={coin.id}
                                coin={coin}
                                formatMoney={formatMoney}
                            />

                        ))}

                    </div>

                ) : (

                    <div className={card}>

                        <p className={muted}>

                            No featured market data available.

                        </p>

                    </div>

                )}

            </section>

            {/* Market data status */}

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">

                <div>

                    <div className="flex items-center gap-2">

                        <span
                            className={`h-2.5 w-2.5 rounded-full ${
                                loading
                                    ? "animate-pulse bg-blue-500"
                                    : error
                                    ? "bg-orange-500"
                                    : marketCoins.length > 0
                                    ? "bg-green-500"
                                    : "bg-gray-400"
                            }`}
                        />

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">

                            {loading
                                ? "Retrieving market data..."
                                : error
                                ? "Market data interrupted"
                                : marketCoins.length > 0
                                ? "Market prices loaded"
                                : "No market data available"}

                        </p>

                    </div>

                    {updated && (

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">

                            Last retrieved:{" "}

                            {updated.toLocaleTimeString("en-GB")}

                        </p>

                    )}

                </div>

                <button
                    type="button"
                    disabled={loading}
                    onClick={onRefresh}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                >

                    <RefreshIcon
                        fontSize="small"
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />

                    Refresh Market

                </button>

            </section>

            {/* Market data error */}

            {error && (

                <div
                    role="alert"
                    className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                >

                    <p className="font-semibold">

                        Unable to retrieve cryptocurrency prices.

                    </p>

                    <p className="mt-2">

                        {typeof error === "string"
                            ? error
                            : error.message ||
                                "The market data provider is temporarily unavailable."}

                    </p>

                    <p className="mt-2">

                        Try refreshing the market data after a short interval.

                    </p>

                </div>

            )}

            {/* Market performance overview */}

            {!loading &&
            !error &&
            performanceCoins.length > 0 && (

                <section className={card}>

                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">

                        <div>

                            <h2 className={heading}>

                                Market Performance

                            </h2>

                            <p className={`${muted} mt-1`}>

                                24-hour performance across{" "}
                                {performanceCoins.length} available cryptocurrencies.

                            </p>

                        </div>

                        <div className="text-right">

                            <p className="text-xs text-gray-500 dark:text-gray-400">

                                Average 24h Change

                            </p>

                            <p className={`mt-1 text-xl font-bold ${getChangeColour(
                                averageChange
                            )}`}>

                                {formatChange(averageChange)}

                            </p>

                        </div>

                    </div>

                    <div className="grid grid-cols-3 gap-3">

                        <div className="rounded-xl bg-green-50 p-3 dark:bg-green-900/20">

                            <p className="text-xs text-green-700 dark:text-green-400">

                                Gaining

                            </p>

                            <p className="mt-2 text-2xl font-bold text-green-600 dark:text-green-400">

                                {gainers}

                            </p>

                        </div>

                        <div className="rounded-xl bg-red-50 p-3 dark:bg-red-900/20">

                            <p className="text-xs text-red-700 dark:text-red-400">

                                Declining

                            </p>

                            <p className="mt-2 text-2xl font-bold text-red-600 dark:text-red-400">

                                {losers}

                            </p>

                        </div>

                        <div className="rounded-xl bg-gray-100 p-3 dark:bg-gray-700">

                            <p className="text-xs text-gray-600 dark:text-gray-300">

                                Unchanged

                            </p>

                            <p className="mt-2 text-2xl font-bold text-gray-700 dark:text-white">

                                {unchanged}

                            </p>

                        </div>

                    </div>

                    {/* Market performance distribution */}

                    <div
                        role="img"
                        aria-label={`${gainers} gaining, ${losers} declining and ${unchanged} unchanged cryptocurrencies`}
                        className="mt-5 flex h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
                    >

                        <div
                            className="bg-green-500"
                            style={{
                                width: `${gainingPercentage}%`,
                            }}
                        />

                        <div
                            className="bg-red-500"
                            style={{
                                width: `${losingPercentage}%`,
                            }}
                        />

                        <div
                            className="bg-gray-400"
                            style={{
                                width: `${unchangedPercentage}%`,
                            }}
                        />

                    </div>

                    <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs">

                        <span className="font-medium text-green-600 dark:text-green-400">

                            {gainingPercentage.toFixed(1)}% gaining

                        </span>

                        <span className="text-gray-500 dark:text-gray-400">

                            {unchangedPercentage.toFixed(1)}% unchanged

                        </span>

                        <span className="font-medium text-red-600 dark:text-red-400">

                            {losingPercentage.toFixed(1)}% declining

                        </span>

                    </div>

                    <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">

                        Based on retrieved cryptocurrency price changes.
                        The average is unweighted and does not represent
                        total market capitalisation performance.

                    </p>

                </section>

            )}

            {/* Quick access feature cards */}

            {isAuthenticated && (

                <section>

                    <div className="mb-4">

                        <h2 className={heading}>

                            Explore CryptoTrack

                        </h2>

                        <p className={`${muted} mt-1`}>

                            Your cryptocurrency management toolkit.

                        </p>

                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                        <FeatureCard
                            title="My Dashboard"
                            description="Track portfolio performance"
                            icon={<AccountBalanceWalletOutlinedIcon />}
                            colour="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                            path="/dashboard"
                        />

                        <FeatureCard
                            title="Watchlist"
                            description="Monitor favourite cryptocurrencies"
                            icon={<StarOutlineIcon />}
                            colour="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
                            path="/watchlist"
                        />

                        <FeatureCard
                            title="Price Alerts"
                            description="Receive automatic price notifications"
                            icon={<NotificationsNoneIcon />}
                            colour="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
                            path="/alerts"
                        />

                        <FeatureCard
                            title="Paper Trading"
                            description="Practise trading with virtual funds"
                            icon={<ShowChartIcon />}
                            colour="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                            path="/paper-trading"
                        />

                        <FeatureCard
                            title="AI Risk Analysis"
                            description="Analyse virtual portfolio risks"
                            icon={<PsychologyOutlinedIcon />}
                            colour="bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"
                            path="/risk-analysis"
                        />

                    </div>

                </section>

            )}

            {/* Cryptocurrency market table */}

            <section
                id="cryptocurrency-market"
                className={`${card} scroll-mt-24`}
            >

                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">

                    <div>

                        <h2 className={heading}>

                            Cryptocurrency Market

                        </h2>

                        <p className={`${muted} mt-1`}>

                            Discover and compare cryptocurrency market prices.

                        </p>

                    </div>

                    <div className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">

                        {sortedCoins.length} of{" "}

                        {marketCoins.length} assets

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
                            aria-label="Search cryptocurrencies"
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            placeholder="Search by name or symbol..."
                            className={`${input} pl-10`}
                        />

                    </div>

                    <select
                        aria-label="Sort cryptocurrency market"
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
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                    >

                        <SwapVertIcon fontSize="small" />

                        {sortOrder === "asc"
                            ? "Ascending"
                            : "Descending"}

                    </button>

                </div>

                {/* Performance filters */}

                <div className="mb-5 flex flex-wrap gap-2">

                    {[
                        {
                            id: "all",
                            label: "All Assets",
                        },
                        {
                            id: "gainers",
                            label: "Top Gainers",
                        },
                        {
                            id: "losers",
                            label: "Top Losers",
                        },
                        ...(isAuthenticated
                            ? [
                                {
                                    id: "watchlist",
                                    label: "My Watchlist",
                                },
                            ]
                            : []),
                    ].map((item) => (

                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={
                                filter === item.id
                            }
                            onClick={() => {

                                setFilter(item.id);

                                if (item.id === "gainers") {

                                    setSortBy(
                                        "price_change_percentage_24h"
                                    );

                                    setSortOrder("desc");

                                }

                                if (item.id === "losers") {

                                    setSortBy(
                                        "price_change_percentage_24h"
                                    );

                                    setSortOrder("asc");

                                }

                            }}
                            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                                filter === item.id
                                    ? "bg-blue-600 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                            }`}
                        >

                            {item.label}

                        </button>

                    ))}

                </div>

                {/* Market loading indicator */}

                {loading ? (

                    <div
                        role="status"
                        className="flex flex-col items-center justify-center gap-4 py-16"
                    >

                        <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                        <p className={muted}>

                            Loading cryptocurrency market data...

                        </p>

                    </div>

                ) : error ? (

                    /* Market error state */

                    <div className="rounded-xl bg-gray-50 py-12 text-center dark:bg-gray-700/40">

                        <h3 className="font-semibold text-gray-700 dark:text-gray-300">

                            Market Data Unavailable

                        </h3>

                        <p className={`${muted} mt-2`}>

                            Please refresh to retrieve market data again.

                        </p>

                        <button
                            type="button"
                            onClick={onRefresh}
                            className="mt-5 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                        >

                            Try Again

                        </button>

                    </div>

                ) : sortedCoins.length === 0 ? (

                    /* Empty search result */

                    <div className="rounded-xl bg-gray-50 py-12 text-center dark:bg-gray-700/40">

                        <SearchIcon
                            sx={{ fontSize: 48 }}
                            className="mb-3 text-gray-300 dark:text-gray-500"
                        />

                        <h3 className={heading}>

                            No Cryptocurrencies Found

                        </h3>

                        <p className={`${muted} mt-2`}>

                            Try adjusting your search or market filters.

                        </p>

                        <button
                            type="button"
                            onClick={() => {

                                setSearch("");
                                setFilter("all");
                                setSortBy("market_cap_rank");
                                setSortOrder("asc");

                            }}
                            className="mt-4 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                        >

                            Clear Filters

                        </button>

                    </div>

                ) : (

                    /* Existing cryptocurrency table */

                    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">

                        <Table
                            loading={false}
                            error={null}
                            coins={sortedCoins}
                            toggleWatchlist={toggleWatchlist}
                            watchlist={watchlist}
                            message=""
                            toggleForm={toggleForm}
                        />

                    </div>

                )}

                {/* Table footer */}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

                    <p className="text-xs text-gray-500 dark:text-gray-400">

                        Showing {sortedCoins.length} of{" "}
                        {marketCoins.length} retrieved cryptocurrencies.

                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400">

                        Display currency: {currency[0]}

                    </p>

                </div>

            </section>

        </>

    );
}

// Main Home page

const Home = ({
    watchlist,
    toggleWatchlist,
    addCoin,
    form,
    toggleForm,
    coinData,
}) => {

    const { isAuthenticated } = useAuth();

    // Preserve controls during market refresh

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [sortBy, setSortBy] = useState("market_cap_rank");
    const [sortOrder, setSortOrder] = useState("asc");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {

        if (!isAuthenticated) {
            setFilter((previous) =>
                previous === "watchlist"
                    ? "all"
                    : previous
            );
        }

    }, [isAuthenticated]);

    // Preserve existing portfolio form and authentication

    if (form) {

        return isAuthenticated ? (

            <Form
                title="Add to Portfolio"
                buttonText="Add"
                coinData={coinData}
                toggleForm={toggleForm}
                action={addCoin}
            />

        ) : (

            <LoginWarning
                toggleForm={toggleForm}
            />

        );

    }

    return (

        <main className="min-h-screen bg-gray-50 px-4 py-6 sm:py-8 dark:bg-gray-900 dark:text-white">

            <div className="mx-auto max-w-7xl space-y-7">

                {/* Hero banner */}

                <HeroBanner
                    isAuthenticated={isAuthenticated}
                />

                {/* Market analytics and cryptocurrency table */}

                <MarketContent
                    key={refreshKey}
                    watchlist={watchlist}
                    toggleWatchlist={toggleWatchlist}
                    toggleForm={toggleForm}
                    search={search}
                    setSearch={setSearch}
                    filter={filter}
                    setFilter={setFilter}
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                    sortOrder={sortOrder}
                    setSortOrder={setSortOrder}
                    isAuthenticated={isAuthenticated}
                    onRefresh={() =>
                        setRefreshKey(
                            (previous) => previous + 1
                        )
                    }
                />

                {/* Application information */}

                <section className={card}>

                    <h2 className={heading}>

                        About CryptoTrack

                    </h2>

                    <p className={`${muted} mt-3 leading-relaxed`}>

                        CryptoTrack is a cryptocurrency portfolio
                        management and market monitoring platform
                        designed to help users explore digital assets,
                        track investment performance, create price
                        alerts and practise virtual trading.

                    </p>

                    <p className={`${muted} mt-3 leading-relaxed`}>

                        The platform also provides statistical
                        portfolio risk analysis and machine learning
                        insights using K-Means Clustering to analyse
                        historical movements in virtual trading holdings.

                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-3">

                        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50">

                            <p className="font-semibold text-gray-900 dark:text-white">

                                Market Data

                            </p>

                            <p className={`${muted} mt-1`}>

                                Cryptocurrency prices provided by CoinGecko.

                            </p>

                        </div>

                        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50">

                            <p className="font-semibold text-gray-900 dark:text-white">

                                Paper Trading

                            </p>

                            <p className={`${muted} mt-1`}>

                                Simulated trading without real financial transactions.

                            </p>

                        </div>

                        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50">

                            <p className="font-semibold text-gray-900 dark:text-white">

                                Intelligent Analysis

                            </p>

                            <p className={`${muted} mt-1`}>

                                Statistical risk assessment and historical movement classification.

                            </p>

                        </div>

                    </div>

                </section>

                {/* Data attribution and disclaimer */}

                <footer className="space-y-3 border-t border-gray-200 py-6 text-center dark:border-gray-700">

                    <p className="text-lg font-bold text-blue-600 dark:text-blue-400">

                        CryptoTrack

                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400">

                        Cryptocurrency Portfolio Management and Market Analytics

                    </p>

                    <CoinGeckoAttribution />

                    <p className="mx-auto max-w-2xl text-xs leading-relaxed text-gray-400">

                        Market data may be delayed or cached.
                        CryptoTrack is intended for educational and
                        informational purposes. Paper Trading uses
                        virtual funds, and risk analysis does not
                        predict future cryptocurrency prices.

                    </p>

                </footer>

            </div>

        </main>

    );
};

export default Home;
