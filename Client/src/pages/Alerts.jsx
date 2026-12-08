
import React, { useState, useEffect, useRef } from "react";

import {
    getAlerts,
    createAlert,
    updateAlert,
    deleteAlert,
} from "../services/alertsService";

import { useCurrency } from "../context/CurrencyContext";
import api from "../services/api";

const MARKET_REFRESH_MS = 60000;
const ALERT_REFRESH_MS = 15000;

const ALERT_COINS = [
    {
        id: "bitcoin",
        name: "Bitcoin",
        symbol: "BTC",
    },
    {
        id: "ethereum",
        name: "Ethereum",
        symbol: "ETH",
    },
    {
        id: "solana",
        name: "Solana",
        symbol: "SOL",
    },
    {
        id: "binancecoin",
        name: "BNB",
        symbol: "BNB",
    },
    {
        id: "tether",
        name: "Tether",
        symbol: "USDT",
    },
    {
        id: "ripple",
        name: "XRP",
        symbol: "XRP",
    },
];

const COIN_COLOURS = {
    bitcoin: "#F7931A",
    ethereum: "#627EEA",
    solana: "#14B8A6",
    binancecoin: "#EAB308",
    tether: "#26A17B",
    ripple: "#64748B",
};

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

// Reusable alert statistics card

function StatCard({ title, value, description, colour }) {
    return (
        <div className={card}>

            <p className={muted}>
                {title}
            </p>

            <h2 className={`mt-2 text-3xl font-bold tabular-nums ${colour}`}>
                {value}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                {description}
            </p>

        </div>
    );
}

// Individual cryptocurrency symbol

function CoinIcon({ coinId, symbol }) {
    return (
        <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{
                backgroundColor:
                    COIN_COLOURS[coinId] || "#2563EB",
            }}
        >
            {symbol || "CR"}
        </div>
    );
}

// Determine alert status

function getAlertStatus(alert) {
    if (alert.isTriggered) {
        return "Triggered";
    }

    if (alert.isActive) {
        return "Active";
    }

    return "Inactive";
}

// Calculate proximity to target

function getTargetProximity(currentPrice, target, condition) {
    if (
        !Number.isFinite(currentPrice) ||
        currentPrice <= 0 ||
        !Number.isFinite(target) ||
        target <= 0
    ) {
        return null;
    }

    const reached =
        condition === "above"
            ? currentPrice >= target
            : currentPrice <= target;

    const percentage =
        condition === "above"
            ? (currentPrice / target) * 100
            : (target / currentPrice) * 100;

    return {
        reached,

        proximity: Math.min(
            100,
            Math.max(0, percentage)
        ),

        difference: target - currentPrice,

        differencePercent:
            ((target - currentPrice) / currentPrice) * 100,
    };
}

export default function Alerts() {

    const {
        currency,
        formatCurrency,
        formatFromGBP,
        convertFromGBP,
        convertToGBP,
    } = useCurrency();

    // Alert state

    const [alerts, setAlerts] = useState([]);
    const [coin, setCoin] = useState("bitcoin");
    const [condition, setCondition] = useState("above");
    const [targetPrice, setTargetPrice] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [filter, setFilter] = useState("ALL");

    // Application state

    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loadError, setLoadError] = useState("");

    // Market data state

    const [marketPrices, setMarketPrices] = useState({});
    const [marketLoading, setMarketLoading] = useState(true);
    const [marketError, setMarketError] = useState("");
    const [marketUpdated, setMarketUpdated] = useState(null);

    const formRef = useRef(null);
    const actionInProgress = useRef(false);
    const requestVersion = useRef(0);

    const coins = ALERT_COINS;

    // Retrieve cryptocurrency market prices

    useEffect(() => {

        let active = true;
        let fetching = false;

        const controller = new AbortController();

        const loadPrices = async () => {

            if (fetching) return;

            fetching = true;

            try {

                const response = await api.get(
                    "/market/coins",
                    {
                        params: {
                            ids: ALERT_COINS.map(
                                (item) => item.id
                            ).sort().join(","),
                        },
                        signal: controller.signal,
                        timeout: 20000,
                    }
                );

                if (!Array.isArray(response.data)) {
                    throw new Error("Invalid market data.");
                }

                const prices = {};

                for (const item of response.data) {
                    if (
                        Number.isFinite(item.current_price) &&
                        item.current_price > 0
                    ) {
                        prices[item.id] =
                            item.current_price;
                    }
                }

                if (active) {
                    setMarketPrices(prices);
                    setMarketUpdated(new Date());
                    setMarketError("");
                }

            } catch (err) {

                if (active) {
                    setMarketError(
                        "Market price refresh failed. Retrying automatically."
                    );
                }

            } finally {

                fetching = false;

                if (active) {
                    setMarketLoading(false);
                }
            }
        };

        loadPrices();

        const interval = setInterval(
            loadPrices,
            MARKET_REFRESH_MS
        );

        return () => {
            active = false;
            clearInterval(interval);
            controller.abort();
        };

    }, []);

    // Convert USD market prices into selected display currency

    const getCurrentPrice = (coinId) => {

        const usdPrice = marketPrices[coinId];
        const exchangeRate = currency[1];

        if (
            !Number.isFinite(usdPrice) ||
            usdPrice <= 0 ||
            !Number.isFinite(exchangeRate) ||
            exchangeRate <= 0
        ) {
            return null;
        }

        return usdPrice * exchangeRate;
    };

    const formatMarketPrice = (value) =>
        Number.isFinite(value)
            ? formatCurrency(value, 8)
            : "Unavailable";

    const currentPrice = getCurrentPrice(coin);

    const enteredTarget = Number(targetPrice);

    // Compare the selected market price with entered target

    const formComparison =
        !marketError
            ? getTargetProximity(
                currentPrice,
                enteredTarget,
                condition
            )
            : null;

    // Retrieve saved alerts every 15 seconds

    useEffect(() => {

        if (processing) return;

        let active = true;
        let fetching = false;

        const loadAlerts = async () => {

            if (
                fetching ||
                actionInProgress.current
            ) {
                return;
            }

            fetching = true;

            const version = ++requestVersion.current;

            try {

                const data = await getAlerts();

                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setAlerts(data);
                    setLoadError("");
                }

            } catch (err) {

                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setLoadError(
                        err.response?.data?.details ||
                        err.response?.data?.error ||
                        "Unable to retrieve price alerts."
                    );
                }

            } finally {

                fetching = false;

                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setLoading(false);
                }
            }
        };

        loadAlerts();

        const interval = setInterval(
            loadAlerts,
            ALERT_REFRESH_MS
        );

        return () => {
            active = false;
            clearInterval(interval);
        };

    }, [processing]);

    // Clear target input when currency changes

    useEffect(() => {

        setTargetPrice("");
        setEditingId(null);
        setMessage("");
        setError("");

    }, [currency[0]]);

    // Start editing an existing alert

    const handleEditAlert = (alert) => {

        if (
            processing ||
            actionInProgress.current
        ) return;

        const convertedPrice = convertFromGBP(
            alert.targetPrice
        );

        if (
            !Number.isFinite(convertedPrice) ||
            convertedPrice <= 0
        ) {
            setError("Exchange rates are unavailable.");
            return;
        }

        setEditingId(alert.id);
        setCoin(alert.coinId);
        setCondition(alert.condition);
        setTargetPrice(String(convertedPrice));

        setMessage("");
        setError("");

        formRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    // Cancel alert editing

    const handleCancelEdit = () => {

        setEditingId(null);
        setCoin("bitcoin");
        setCondition("above");
        setTargetPrice("");
        setMessage("");
        setError("");
    };

    // Create or update an existing alert

    const handleCreateAlert = async (e) => {

        e.preventDefault();

        if (
            processing ||
            actionInProgress.current
        ) return;

        setMessage("");
        setError("");

        const enteredPrice = Number(targetPrice);

        if (
            !Number.isFinite(enteredPrice) ||
            enteredPrice <= 0
        ) {
            setError(
                "Please enter a valid target price."
            );
            return;
        }

        // Convert selected currency into GBP

        const targetPriceGBP =
            convertToGBP(enteredPrice);

        if (
            !Number.isFinite(targetPriceGBP) ||
            targetPriceGBP <= 0
        ) {
            setError("Exchange rates are unavailable.");
            return;
        }

        const selectedCoin = coins.find(
            (item) => item.id === coin
        );

        if (!selectedCoin) {
            setError(
                "Please select a cryptocurrency."
            );
            return;
        }

        try {

            actionInProgress.current = true;
            requestVersion.current += 1;

            setProcessing(true);

            const alertData = {
                coinId: selectedCoin.id,
                condition,
                targetPrice: targetPriceGBP,
            };

            if (editingId) {

                // Update existing alert

                const updatedAlert =
                    await updateAlert(
                        editingId,
                        alertData
                    );

                setAlerts((previous) =>
                    previous.map((alert) =>
                        alert.id === editingId
                            ? updatedAlert
                            : alert
                    )
                );

                setMessage(
                    "Price alert updated successfully."
                );

            } else {

                // Create new alert

                const newAlert =
                    await createAlert(alertData);

                setAlerts((previous) => [
                    newAlert,
                    ...previous,
                ]);

                setMessage(
                    `${selectedCoin.name} price alert created successfully.`
                );
            }

            setEditingId(null);
            setTargetPrice("");
            setFilter("ALL");

        } catch (err) {

            setError(
                err.response?.data?.details ||
                err.response?.data?.error ||
                "Unable to save price alert."
            );

        } finally {

            actionInProgress.current = false;
            setProcessing(false);
        }
    };

    // Delete an existing alert

    const handleDeleteAlert = async (id) => {

        if (
            processing ||
            actionInProgress.current
        ) return;

        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this price alert?"
        );

        if (!confirmed) return;

        try {

            actionInProgress.current = true;
            requestVersion.current += 1;

            setProcessing(true);
            setError("");
            setMessage("");

            const updatedAlerts =
                await deleteAlert(id);

            setAlerts(updatedAlerts);

            if (editingId === id) {
                setEditingId(null);
                setTargetPrice("");
            }

            setMessage(
                "Price alert deleted successfully."
            );

        } catch (err) {

            setError(
                err.response?.data?.details ||
                err.response?.data?.error ||
                "Unable to delete or refresh alerts."
            );

        } finally {

            actionInProgress.current = false;
            setProcessing(false);
        }
    };

    // Alert statistics

    const activeAlerts = alerts.filter(
        (alert) =>
            alert.isActive &&
            !alert.isTriggered
    ).length;

    const triggeredAlerts = alerts.filter(
        (alert) => alert.isTriggered
    ).length;

    const inactiveAlerts = alerts.filter(
        (alert) =>
            !alert.isActive &&
            !alert.isTriggered
    ).length;

    const filteredAlerts = alerts.filter(
        (alert) => {

            if (filter === "ACTIVE") {
                return (
                    alert.isActive &&
                    !alert.isTriggered
                );
            }

            if (filter === "TRIGGERED") {
                return alert.isTriggered;
            }

            if (filter === "INACTIVE") {
                return (
                    !alert.isActive &&
                    !alert.isTriggered
                );
            }

            return true;
        }
    );

    const showCount = (count) =>
        loading || loadError
            ? "N/A"
            : count;

    return (

        <main className="min-h-screen bg-gray-50 px-4 py-6 sm:py-8 dark:bg-gray-900">

            <div className="mx-auto max-w-6xl space-y-6">

                {/* Page heading */}

                <header>

                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Cryptocurrency Monitoring
                    </p>

                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Price Alerts
                    </h1>

                    <p className={`${muted} mt-2`}>
                        Create personalised cryptocurrency alerts
                        and receive notifications when your
                        price targets are reached.
                    </p>

                    <p className={`${muted} mt-1`}>
                        Display currency: {currency[0]}
                    </p>

                </header>

                {/* Alert summary cards */}

                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

                    <StatCard
                        title="Total Alerts"
                        value={showCount(alerts.length)}
                        description="All saved cryptocurrency alerts"
                        colour="text-gray-900 dark:text-white"
                    />

                    <StatCard
                        title="Active Alerts"
                        value={showCount(activeAlerts)}
                        description="Currently being monitored"
                        colour="text-green-600 dark:text-green-400"
                    />

                    <StatCard
                        title="Triggered Alerts"
                        value={showCount(triggeredAlerts)}
                        description="Price targets reached"
                        colour="text-orange-500 dark:text-orange-400"
                    />

                    <StatCard
                        title="Inactive Alerts"
                        value={showCount(inactiveAlerts)}
                        description="Alerts not being monitored"
                        colour="text-gray-500 dark:text-gray-400"
                    />

                </section>

                {/* Monitoring information */}

                <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm dark:border-gray-700 dark:bg-gray-800"
                >

                    <div className="flex items-center gap-2">

                        <span
                            className={`h-2.5 w-2.5 rounded-full ${
                                marketError
                                    ? "bg-orange-500"
                                    : marketLoading
                                    ? "animate-pulse bg-blue-500"
                                    : "bg-green-500"
                            }`}
                        />

                        <span className="font-medium text-gray-700 dark:text-gray-300">

                            {marketLoading
                                ? "Loading market prices..."
                                : marketError
                                ? "Market data interrupted"
                                : "Market prices loaded"}

                        </span>

                    </div>

                    <span className={muted}>
                        Monitoring interval: 60 seconds
                    </span>

                </div>

                {/* Market data warning */}

                {marketError && (

                    <div
                        role="alert"
                        className="rounded-xl bg-yellow-100 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    >

                        {marketError}

                        {marketUpdated && (
                            <p className="mt-1">
                                Previously retrieved prices
                                may be outdated.
                            </p>
                        )}

                    </div>

                )}

                {/* Create and edit price alert */}

                <section
                    ref={formRef}
                    className={`${card} scroll-mt-24`}
                >

                    <h2 className={heading}>

                        {editingId
                            ? "Edit Price Alert"
                            : "Create Price Alert"}

                    </h2>

                    <p className={`${muted} mt-1 mb-5`}>
                        Choose a cryptocurrency, condition
                        and target price.
                    </p>

                    {/* Editing information */}

                    {editingId && (

                        <div className="mb-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">

                            You are editing an existing alert.
                            Saving changes will reactivate it
                            for automatic monitoring.

                        </div>

                    )}

                    <form
                        onSubmit={handleCreateAlert}
                        className="grid gap-5 md:grid-cols-2"
                    >

                        {/* Cryptocurrency selector */}

                        <div>

                            <label
                                htmlFor="alert-coin"
                                className={label}
                            >
                                Cryptocurrency
                            </label>

                            <select
                                id="alert-coin"
                                value={coin}
                                disabled={processing}
                                onChange={(e) =>
                                    setCoin(e.target.value)
                                }
                                className={input}
                            >

                                {coins.map((item) => (

                                    <option
                                        key={item.id}
                                        value={item.id}
                                    >

                                        {item.name} ({item.symbol})

                                    </option>

                                ))}

                            </select>

                        </div>

                        {/* Current market price */}

                        <div>

                            <p className={label}>
                                Current Market Price
                            </p>

                            <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-700">

                                <p className="break-words text-xl font-bold text-gray-900 dark:text-white">

                                    {marketLoading
                                        ? "Loading..."
                                        : formatMarketPrice(
                                            currentPrice
                                        )}

                                </p>

                                {marketUpdated &&
                                currentPrice !== null && (

                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-300">

                                        {marketError
                                            ? "Last available price"
                                            : "Last retrieved"}

                                        :{" "}

                                        {marketUpdated.toLocaleTimeString()}

                                    </p>

                                )}

                            </div>

                        </div>

                        {/* Alert condition buttons */}

                        <div>

                            <p className={label}>
                                Alert Condition
                            </p>

                            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-700">

                                <button
                                    type="button"
                                    aria-pressed={
                                        condition === "above"
                                    }
                                    disabled={processing}
                                    onClick={() =>
                                        setCondition("above")
                                    }
                                    className={`rounded-lg p-3 text-sm font-semibold disabled:opacity-50 ${
                                        condition === "above"
                                            ? "bg-green-600 text-white"
                                            : "text-gray-600 dark:text-gray-300"
                                    }`}
                                >

                                    ↑ Above

                                </button>

                                <button
                                    type="button"
                                    aria-pressed={
                                        condition === "below"
                                    }
                                    disabled={processing}
                                    onClick={() =>
                                        setCondition("below")
                                    }
                                    className={`rounded-lg p-3 text-sm font-semibold disabled:opacity-50 ${
                                        condition === "below"
                                            ? "bg-red-600 text-white"
                                            : "text-gray-600 dark:text-gray-300"
                                    }`}
                                >

                                    ↓ Below

                                </button>

                            </div>

                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">

                                {condition === "above"
                                    ? "Trigger when the price reaches or exceeds your target."
                                    : "Trigger when the price reaches or falls below your target."}

                            </p>

                        </div>

                        {/* Target price input */}

                        <div>

                            <label
                                htmlFor="target-price"
                                className={label}
                            >

                                Target Price ({currency[0]})

                            </label>

                            <input
                                id="target-price"
                                type="number"
                                min="0"
                                step="any"
                                value={targetPrice}
                                disabled={processing}
                                onChange={(e) =>
                                    setTargetPrice(
                                        e.target.value
                                    )
                                }
                                placeholder={`Enter target price in ${currency[0]}`}
                                className={input}
                                required
                            />

                        </div>

                        {/* Target price comparison */}

                        {formComparison && (

                            <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-700 md:col-span-2 dark:bg-gray-700 dark:text-gray-300">

                                <p className="font-semibold">
                                    Target Price Comparison
                                </p>

                                <p className="mt-2">

                                    {formComparison.difference === 0
                                        ? "Your target matches the displayed market price."
                                        : `${formatCurrency(
                                            Math.abs(
                                                formComparison.difference
                                            ),
                                            8
                                        )} (${Math.abs(
                                            formComparison.differencePercent
                                        ).toFixed(2)}%) ${
                                            formComparison.difference > 0
                                                ? "above"
                                                : "below"
                                        } the displayed market price.`}

                                </p>

                                {formComparison.reached && (

                                    <p className="mt-2 font-medium text-orange-600 dark:text-orange-400">

                                        The displayed price already
                                        satisfies your chosen condition.
                                        This alert may trigger during
                                        the next monitoring cycle.

                                    </p>

                                )}

                            </div>

                        )}

                        {/* Submit and cancel buttons */}

                        <div className="flex flex-wrap gap-3 md:col-span-2">

                            <button
                                type="submit"
                                disabled={
                                    processing || loading
                                }
                                className="flex-1 rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >

                                {processing
                                    ? "Processing..."
                                    : editingId
                                    ? "Save Changes"
                                    : "Create Alert"}

                            </button>

                            {editingId && (

                                <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    disabled={processing}
                                    className="rounded-lg bg-gray-200 px-6 py-3 font-medium text-gray-700 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-700 dark:text-white"
                                >

                                    Cancel

                                </button>

                            )}

                        </div>

                    </form>

                    {/* Operation feedback */}

                    <div aria-live="polite">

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

                    </div>

                </section>

                {/* Saved price alerts */}

                <section className={card}>

                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className={heading}>
                                My Price Alerts
                            </h2>

                            <p className={`${muted} mt-1`}>

                                {filteredAlerts.length} of{" "}
                                {alerts.length} saved alerts

                            </p>

                        </div>

                    </div>

                    {/* Alert filters */}

                    <div className="mb-6 flex flex-wrap gap-2">

                        {[
                            {
                                id: "ALL",
                                name: "All",
                                count: alerts.length,
                            },
                            {
                                id: "ACTIVE",
                                name: "Active",
                                count: activeAlerts,
                            },
                            {
                                id: "TRIGGERED",
                                name: "Triggered",
                                count: triggeredAlerts,
                            },
                            {
                                id: "INACTIVE",
                                name: "Inactive",
                                count: inactiveAlerts,
                            },
                        ].map((item) => (

                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={
                                    filter === item.id
                                }
                                onClick={() =>
                                    setFilter(item.id)
                                }
                                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                                    filter === item.id
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                                }`}
                            >

                                {item.name} ({item.count})

                            </button>

                        ))}

                    </div>

                    {/* Alert retrieval error */}

                    {loadError && (

                        <div
                            role="alert"
                            className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        >

                            {loadError}

                            <p className="mt-1">
                                Retrying automatically.
                                Previously loaded alert
                                statuses may be outdated.
                            </p>

                        </div>

                    )}

                    {/* Loading indicator */}

                    {loading ? (

                        <div
                            role="status"
                            className="flex flex-col items-center justify-center gap-4 py-12"
                        >

                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                            <p className={muted}>
                                Loading your price alerts...
                            </p>

                        </div>

                    ) : filteredAlerts.length === 0 ? (

                        /* Empty alert state */

                        <div className="rounded-xl bg-gray-50 py-12 text-center dark:bg-gray-700/40">

                            <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">

                                {loadError
                                    ? "Alerts unavailable"
                                    : "No alerts found"}

                            </p>

                            <p className={`${muted} mt-2`}>

                                {loadError
                                    ? "Unable to retrieve your saved alerts."
                                    : alerts.length === 0
                                    ? "Create your first cryptocurrency price alert above."
                                    : "No alerts match your selected filter."}

                            </p>

                        </div>

                    ) : (

                        /* Individual alert cards */

                        <div className="grid gap-4 lg:grid-cols-2">

                            {filteredAlerts.map((alert) => {

                                const status =
                                    getAlertStatus(alert);

                                const livePrice =
                                    getCurrentPrice(
                                        alert.coinId
                                    );

                                const displayTarget =
                                    convertFromGBP(
                                        alert.targetPrice
                                    );

                                const comparison =
                                    !marketError
                                        ? getTargetProximity(
                                            livePrice,
                                            displayTarget,
                                            alert.condition
                                        )
                                        : null;

                                const statusColour =
                                    alert.isTriggered
                                        ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                                        : alert.isActive
                                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                        : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300";

                                return (

                                    <article
                                        key={alert.id}
                                        className={`min-w-0 rounded-xl border p-4 ${
                                            editingId === alert.id
                                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                                : alert.isTriggered
                                                ? "border-orange-200 bg-orange-50/50 dark:border-orange-900/50 dark:bg-orange-900/10"
                                                : "border-gray-200 dark:border-gray-700"
                                        }`}
                                    >

                                        {/* Cryptocurrency information */}

                                        <div className="flex flex-wrap items-center justify-between gap-3">

                                            <div className="flex min-w-0 items-center gap-3">

                                                <CoinIcon
                                                    coinId={
                                                        alert.coinId
                                                    }
                                                    symbol={
                                                        alert.symbol
                                                    }
                                                />

                                                <div>

                                                    <h3 className="font-bold text-gray-900 dark:text-white">

                                                        {alert.coinName ||
                                                            alert.coinId}

                                                    </h3>

                                                    <p className={muted}>
                                                        {alert.symbol}
                                                    </p>

                                                </div>

                                            </div>

                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColour}`}>

                                                {status}

                                            </span>

                                        </div>

                                        {/* Alert condition */}

                                        <p className={`${muted} mt-4`}>

                                            Trigger when price is{" "}

                                            <span className={`font-semibold ${
                                                alert.condition === "above"
                                                    ? "text-green-600 dark:text-green-400"
                                                    : "text-red-600 dark:text-red-400"
                                            }`}>

                                                {alert.condition === "above"
                                                    ? "at or above"
                                                    : "at or below"}

                                            </span>

                                            {" "}the target.

                                        </p>

                                        {/* Market price and target */}

                                        <div className="mt-4 grid grid-cols-2 gap-3">

                                            <div className="min-w-0 rounded-lg bg-gray-50 p-3 dark:bg-gray-700">

                                                <p className="text-xs text-gray-500 dark:text-gray-400">

                                                    Current Price

                                                </p>

                                                <p className="mt-1 break-words text-base font-bold text-gray-900 dark:text-white">

                                                    {marketLoading
                                                        ? "Loading..."
                                                        : formatMarketPrice(
                                                            livePrice
                                                        )}

                                                </p>

                                                {marketError &&
                                                livePrice !== null && (

                                                    <p className="mt-1 text-xs text-orange-500">
                                                        Last available price
                                                    </p>

                                                )}

                                            </div>

                                            <div className="min-w-0 rounded-lg bg-gray-50 p-3 dark:bg-gray-700">

                                                <p className="text-xs text-gray-500 dark:text-gray-400">

                                                    Target Price

                                                </p>

                                                <p className="mt-1 break-words text-base font-bold text-blue-600 dark:text-blue-400">

                                                    {formatFromGBP(
                                                        alert.targetPrice,
                                                        8
                                                    )}

                                                </p>

                                            </div>

                                        </div>

                                        {/* Target proximity indicator */}

                                        {alert.isActive &&
                                        !alert.isTriggered &&
                                        comparison && (

                                            <div className="mt-5">

                                                <div className="mb-2 flex items-center justify-between gap-2">

                                                    <p className={muted}>
                                                        Target proximity
                                                    </p>

                                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">

                                                        {comparison.proximity.toFixed(1)}%

                                                    </p>

                                                </div>

                                                <div
                                                    role="meter"
                                                    aria-label="Target proximity"
                                                    aria-valuemin={0}
                                                    aria-valuemax={100}
                                                    aria-valuenow={
                                                        comparison.proximity
                                                    }
                                                    className="h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
                                                >

                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                            comparison.reached
                                                                ? "bg-green-500"
                                                                : "bg-blue-500"
                                                        }`}
                                                        style={{
                                                            width: `${comparison.proximity}%`,
                                                        }}
                                                    />

                                                </div>

                                                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">

                                                    {comparison.reached
                                                        ? "Displayed price satisfies the target condition. Awaiting backend confirmation."
                                                        : `Target is ${Math.abs(
                                                            comparison.differencePercent
                                                        ).toFixed(2)}% ${
                                                            comparison.difference > 0
                                                                ? "above"
                                                                : "below"
                                                        } the displayed price.`}

                                                </p>

                                            </div>

                                        )}

                                        {alert.isActive &&
                                        !alert.isTriggered &&
                                        !comparison && (

                                            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                                                Target proximity is
                                                currently unavailable.
                                            </p>

                                        )}

                                        {/* Triggered alert details */}

                                        {alert.isTriggered && (

                                            <div className="mt-4 rounded-lg bg-orange-100 p-3 dark:bg-orange-900/20">

                                                <p className="text-sm font-semibold text-orange-700 dark:text-orange-400">

                                                    Price target reached!

                                                </p>

                                                {alert.triggeredPrice != null && (

                                                    <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">

                                                        Triggered price:{" "}

                                                        {formatFromGBP(
                                                            alert.triggeredPrice,
                                                            8
                                                        )}

                                                    </p>

                                                )}

                                                {alert.triggeredAt && (

                                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">

                                                        Triggered at:{" "}

                                                        {new Date(
                                                            alert.triggeredAt
                                                        ).toLocaleString("en-GB")}

                                                    </p>

                                                )}

                                            </div>

                                        )}

                                        {/* Alert management buttons */}

                                        <div className="mt-5 flex gap-2 border-t border-gray-200 pt-4 dark:border-gray-700">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleEditAlert(
                                                        alert
                                                    )
                                                }
                                                disabled={processing}
                                                className="flex-1 rounded-lg bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:bg-blue-900/30 dark:text-blue-400"
                                            >

                                                {alert.isTriggered
                                                    ? "Edit / Reactivate"
                                                    : "Edit"}

                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDeleteAlert(
                                                        alert.id
                                                    )
                                                }
                                                disabled={processing}
                                                className="rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:bg-red-900/30 dark:text-red-400"
                                            >

                                                Delete

                                            </button>

                                        </div>

                                    </article>

                                );
                            })}

                        </div>

                    )}

                </section>

                {/* Monitoring information */}

                <details className={card}>

                    <summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">

                        How Automatic Price Monitoring Works

                    </summary>

                    <div className={`${muted} mt-4 space-y-3`}>

                        <p>
                            The backend checks active cryptocurrency
                            price alerts approximately every
                            60 seconds while the server is running.
                        </p>

                        <p>
                            Alert statuses are refreshed every
                            15 seconds on this page.
                            Market prices are requested every
                            60 seconds.
                        </p>

                        <p>
                            When a target is reached, the backend
                            marks the alert as triggered and
                            stops monitoring that alert.
                        </p>

                        <p>
                            Editing and saving a triggered alert
                            will reactivate it for automatic
                            monitoring.
                        </p>

                        <p>
                            Target prices are stored in GBP
                            and converted into your selected
                            display currency.
                        </p>

                        <p>
                            Displayed market prices are converted
                            from USD. The backend scheduler uses
                            GBP market quotes directly, so displayed
                            prices and trigger prices may differ
                            slightly.
                        </p>

                        <p>
                            Target proximity indicates the ratio
                            between the displayed price and your
                            target. It does not predict when a
                            target will be reached.
                        </p>

                        <p>
                            Market data may be delayed or
                            unavailable during API interruptions.
                            In-app notifications require an active,
                            authenticated application session.
                        </p>

                    </div>

                </details>

            </div>

        </main>

    );
}
