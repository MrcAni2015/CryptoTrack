
import { useEffect, useState } from "react";
import { riskAnalysisAPI } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";

const card =
    "min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800";

const muted =
    "text-sm text-gray-500 dark:text-gray-400";

const heading =
    "text-xl font-semibold text-gray-900 dark:text-white";

const cell =
    "whitespace-nowrap p-3 text-sm text-gray-700 dark:text-gray-300";

const colours = [
    "#2563EB",
    "#14B8A6",
    "#8B5CF6",
    "#F59E0B",
    "#EC4899",
    "#64748B",
];

const coinNames = {
    bitcoin: "Bitcoin",
    ethereum: "Ethereum",
    solana: "Solana",
    binancecoin: "BNB",
    ripple: "XRP",
    tether: "Tether",
};

const getCoinName = (coinId) =>
    coinNames[coinId] || coinId || "Unknown";

const formatNumber = (value, decimals = 2) =>
    Number.isFinite(value)
        ? value.toFixed(decimals)
        : "N/A";

const formatPercent = (value, decimals = 2) =>
    Number.isFinite(value)
        ? `${value.toFixed(decimals)}%`
        : "N/A";

const clamp = (value, min = 0, max = 100) =>
    Math.min(max, Math.max(min, value));

const formatDate = (value) => {
    if (!value) return "Unavailable";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Unavailable"
        : date.toLocaleString("en-GB");
};

// Determine risk level colours

function getRiskStyle(level) {
    if (level === "HIGH") {
        return {
            colour: "#DC2626",
            text: "text-red-600 dark:text-red-400",
            background:
                "bg-red-100 dark:bg-red-900/30",
            label: "High Risk",
        };
    }

    if (level === "MEDIUM") {
        return {
            colour: "#F59E0B",
            text: "text-yellow-600 dark:text-yellow-400",
            background:
                "bg-yellow-100 dark:bg-yellow-900/30",
            label: "Medium Risk",
        };
    }

    if (level === "LOW") {
        return {
            colour: "#16A34A",
            text: "text-green-600 dark:text-green-400",
            background:
                "bg-green-100 dark:bg-green-900/30",
            label: "Low Risk",
        };
    }

    return {
        colour: "#64748B",
        text: muted,
        background: "bg-gray-100 dark:bg-gray-700",
        label: "Unavailable",
    };
}

// Reusable metric card

function Metric({
    title,
    value,
    description,
    tone = "text-gray-900 dark:text-white",
}) {
    return (
        <div className={card}>

            <p className={muted}>
                {title}
            </p>

            <h3
                className={`mt-2 break-words text-2xl font-bold tabular-nums ${tone}`}
            >
                {value}
            </h3>

            {description && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    {description}
                </p>
            )}

        </div>
    );
}

// Reusable progress indicator

function ProgressMetric({
    title,
    value,
    maximum = 100,
    colour = "#2563EB",
    description,
    suffix = "%",
}) {
    const valid = Number.isFinite(value);

    const percentage = valid
        ? clamp((value / maximum) * 100)
        : 0;

    return (
        <div>

            <div className="mb-2 flex items-center justify-between gap-3">

                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {title}
                </p>

                <p className="font-semibold text-gray-900 dark:text-white">

                    {valid
                        ? `${formatNumber(value)}${suffix}`
                        : "N/A"}

                </p>

            </div>

            <div
                className="h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
                role="meter"
                aria-label={title}
                aria-valuemin={0}
                aria-valuemax={maximum}
                aria-valuenow={
                    valid
                        ? clamp(value, 0, maximum)
                        : undefined
                }
            >

                <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                        width: `${percentage}%`,
                        backgroundColor: colour,
                    }}
                />

            </div>

            {description && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    {description}
                </p>
            )}

        </div>
    );
}

// Circular risk score visualisation

function RiskGauge({ score, level }) {
    const risk = getRiskStyle(level);

    const radius = 65;
    const circumference = 2 * Math.PI * radius;

    const valid = Number.isFinite(score);
    const safeScore = valid ? clamp(score) : 0;

    const offset =
        circumference -
        (safeScore / 100) * circumference;

    return (
        <section className={`${card} flex flex-col items-center`}>

            <h2 className={heading}>
                Overall Risk Score
            </h2>

            <svg
                viewBox="0 0 160 160"
                className="my-5 h-48 w-48"
                role="img"
                aria-label={
                    valid
                        ? `Overall risk score ${score} out of 100`
                        : "Risk score unavailable"
                }
            >

                <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-gray-200 dark:text-gray-700"
                />

                <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={risk.colour}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    transform="rotate(-90 80 80)"
                />

                <text
                    x="80"
                    y="82"
                    textAnchor="middle"
                    fontSize="36"
                    fontWeight="bold"
                    fill="currentColor"
                    className="text-gray-900 dark:text-white"
                >
                    {valid ? score : "N/A"}
                </text>

                <text
                    x="80"
                    y="103"
                    textAnchor="middle"
                    fontSize="12"
                    fill="currentColor"
                    className="text-gray-500 dark:text-gray-400"
                >
                    OUT OF 100
                </text>

            </svg>

            <span
                className={`rounded-full px-4 py-2 text-sm font-semibold ${risk.background} ${risk.text}`}
            >
                {risk.label}
            </span>

            <p className={`${muted} mt-4 text-center`}>
                Calculated using asset volatility
                and portfolio concentration.
            </p>

        </section>
    );
}

// Machine learning market insights

function AIMarketInsights({ insights }) {

    if (!insights || !insights.available) {
        return (
            <section className={card}>

                <h2 className={heading}>
                    AI Market Insights
                </h2>

                <p className={`${muted} mt-3`}>

                    {insights?.message ||
                        "Machine learning insights are currently unavailable."}

                </p>

            </section>
        );
    }

    const elevated =
        insights.marketRegime === "HIGHER_MOVEMENT";

    const lower = insights.lowerMovementCentroid;
    const higher = insights.higherMovementCentroid;
    const threshold = insights.classificationThreshold;
    const latest = Math.abs(insights.latestDailyReturn);

    const chartReady = [
        lower,
        higher,
        threshold,
        latest,
    ].every(Number.isFinite);

    const chartMax = chartReady
        ? Math.max(higher, latest, threshold, 1) * 1.2
        : 1;

    const position = (value) =>
        `${clamp((value / chartMax) * 100)}%`;

    return (
        <section className={card}>

            {/* AI heading */}

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <div>

                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                        Machine Learning
                    </p>

                    <h2 className={heading}>
                        AI Market Insights
                    </h2>

                    <p className={`${muted} mt-1`}>
                        Powered by K-Means Clustering
                    </p>

                </div>

                <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                    Unsupervised Learning
                </span>

            </div>

            {/* Stale market data warning */}

            {insights.marketDataStale && (

                <div
                    role="status"
                    className="mb-5 rounded-lg bg-yellow-100 p-3 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                >
                    AI insights use potentially outdated
                    historical market data.
                </div>

            )}

            {/* Market movement classification */}

            <div
                className={`mb-5 rounded-xl p-5 ${
                    elevated
                        ? "bg-orange-50 dark:bg-orange-900/20"
                        : "bg-green-50 dark:bg-green-900/20"
                }`}
            >

                <p className={muted}>
                    Detected Market Movement
                </p>

                <h3
                    className={`mt-2 text-2xl font-bold ${
                        elevated
                            ? "text-orange-600 dark:text-orange-400"
                            : "text-green-600 dark:text-green-400"
                    }`}
                >

                    {elevated
                        ? "Higher Movement"
                        : "Lower Movement"}

                </h3>

                <p className={`${muted} mt-2`}>
                    Latest completed daily movement
                    compared with historical clusters.
                </p>

            </div>

            {/* Machine learning metrics */}

            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">

                {[
                    {
                        title: "Training Samples",
                        value: insights.trainingSamples ?? "N/A",
                        colour:
                            "text-gray-900 dark:text-white",
                    },
                    {
                        title: "Latest Daily Return",
                        value: formatPercent(
                            insights.latestDailyReturn
                        ),
                        colour:
                            insights.latestDailyReturn < 0
                                ? "text-red-600 dark:text-red-400"
                                : "text-green-600 dark:text-green-400",
                    },
                    {
                        title: "Lower Centroid",
                        value: formatPercent(lower),
                        colour:
                            "text-green-600 dark:text-green-400",
                    },
                    {
                        title: "Higher Centroid",
                        value: formatPercent(higher),
                        colour:
                            "text-orange-600 dark:text-orange-400",
                    },
                ].map((metric) => (

                    <div
                        key={metric.title}
                        className="min-w-0 rounded-xl bg-gray-50 p-4 dark:bg-gray-700"
                    >

                        <p className={muted}>
                            {metric.title}
                        </p>

                        <p
                            className={`mt-2 break-words text-xl font-bold ${metric.colour}`}
                        >
                            {metric.value}
                        </p>

                    </div>

                ))}

            </div>

            {/* Machine learning classification chart */}

            {chartReady && (

                <div className="mb-6 rounded-xl border border-gray-200 p-4 dark:border-gray-700">

                    <h3 className="font-semibold text-gray-900 dark:text-white">
                        Machine Learning Classification
                    </h3>

                    <p className={`${muted} mt-1`}>
                        Absolute daily portfolio movement
                    </p>

                    <div className="relative mb-4 mt-10 h-5 rounded-full bg-gray-200 dark:bg-gray-700">

                        {/* Lower movement range */}

                        <div
                            className="absolute inset-y-0 left-0 rounded-l-full bg-green-500"
                            style={{
                                width: position(threshold),
                            }}
                        />

                        {/* Higher movement range */}

                        <div
                            className="absolute inset-y-0 right-0 rounded-r-full bg-orange-500"
                            style={{
                                left: position(threshold),
                            }}
                        />

                        {/* Classification threshold */}

                        <div
                            className="absolute -top-2 h-9 border-l-2 border-dashed border-gray-500"
                            style={{
                                left: position(threshold),
                            }}
                            title={`Classification threshold: ${formatPercent(threshold)}`}
                        />

                        {/* Latest market movement */}

                        <div
                            className="absolute -top-3 h-11 w-1 rounded bg-gray-900 dark:bg-white"
                            style={{
                                left: position(latest),
                                transform:
                                    "translateX(-50%)",
                            }}
                            title={`Latest movement: ${formatPercent(latest)}`}
                        />

                    </div>

                    <div className="flex justify-between gap-2 text-xs font-medium">

                        <span className="text-green-600 dark:text-green-400">
                            Lower Movement
                        </span>

                        <span className="text-orange-600 dark:text-orange-400">
                            Higher Movement
                        </span>

                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">

                        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700">

                            <p className={muted}>
                                Latest Movement
                            </p>

                            <p className="font-semibold text-gray-900 dark:text-white">
                                {formatPercent(latest)}
                            </p>

                        </div>

                        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700">

                            <p className={muted}>
                                Classification Threshold
                            </p>

                            <p className="font-semibold text-gray-900 dark:text-white">
                                {formatPercent(threshold)}
                            </p>

                        </div>

                    </div>

                </div>

            )}

            {/* Explainable AI */}

            <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-900/20">

                <h3 className="font-semibold text-blue-700 dark:text-blue-400">
                    AI Explanation
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                    {insights.explanation}
                </p>

            </div>

            {/* Model information */}

            <details className="mt-5">

                <summary className="cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
                    View Machine Learning Model Details
                </summary>

                <div className={`${muted} mt-3 space-y-2`}>

                    <p>
                        Algorithm: {insights.method}
                    </p>

                    <p>
                        Learning type: {insights.learningType}
                    </p>

                    <p>
                        Number of clusters:{" "}
                        {insights.numberOfClusters}
                    </p>

                    <p>
                        Training samples:{" "}
                        {insights.trainingSamples}
                    </p>

                    <p>
                        Analysis date:{" "}
                        {insights.latestReturnDate}
                    </p>

                    <p>
                        {insights.disclaimer}
                    </p>

                </div>

            </details>

        </section>
    );
}

// Main Risk Analysis page

export default function RiskAnalysis() {

    const {
        currency,
        formatFromGBP,
    } = useCurrency();

    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    // Formatting functions

    const formatMoney = (value, decimals = 2) =>
        Number.isFinite(value)
            ? formatFromGBP(value, decimals)
            : "Unavailable";

    const formatQuantity = (value) =>
        value != null &&
        Number.isFinite(Number(value))
            ? Number(value).toLocaleString("en-GB", {
                maximumFractionDigits: 12,
            })
            : "Unavailable";

    // Retrieve risk analysis from the backend

    useEffect(() => {

        let active = true;

        const fetchAnalysis = async () => {

            try {

                setLoading(true);
                setError("");

                const data =
                    await riskAnalysisAPI.get();

                if (active) {

                    if (
                        !data?.analysis ||
                        typeof data.analysis !== "object"
                    ) {
                        throw new Error(
                            "Invalid risk analysis response."
                        );
                    }

                    setAnalysis(data.analysis);
                }

            } catch (err) {

                console.error(
                    "Risk analysis error:",
                    err
                );

                if (active) {

                    setError(
                        err.response?.data?.details ||
                        err.response?.data?.error ||
                        "Unable to load risk analysis. Please try again."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchAnalysis();

        return () => {
            active = false;
        };

    }, [retry]);

    const summary = analysis?.summary;
    const holdings = analysis?.holdings || [];

    const riskStyle = getRiskStyle(
        summary?.riskLevel
    );

    const hasHoldings =
        Boolean(summary) &&
        holdings.length > 0;

    const marketDataStale =
        analysis?.marketDataStale ||
        summary?.marketDataStale;

    const allocationReady =
        holdings.length > 0 &&
        holdings.every(
            (holding) =>
                Number.isFinite(
                    holding.portfolioWeight
                ) &&
                holding.portfolioWeight >= 0
        );

    // Initial loading screen

    if (loading && !analysis) {

        return (
            <div
                role="status"
                className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-4 text-center dark:bg-gray-900 dark:text-white"
            >

                <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                <h2 className="text-xl font-semibold">
                    Analysing Your Portfolio
                </h2>

                <p className={muted}>
                    Retrieving historical prices
                    and generating risk insights...
                </p>

            </div>
        );

    }

    return (

        <main className="min-h-screen bg-gray-50 px-4 py-6 sm:py-8 dark:bg-gray-900">

            <div className="mx-auto max-w-6xl space-y-6">

                {/* Page heading */}

                <header className="flex flex-wrap items-start justify-between gap-4">

                    <div>

                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            Intelligent Portfolio Analytics
                        </p>

                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            Portfolio Risk Analysis
                        </h1>

                        <p className={`${muted} mt-2`}>

                            Understand your cryptocurrency
                            portfolio's risk, volatility,
                            diversification and historical
                            market movements.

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
                        disabled={loading}
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
                    >

                        {loading
                            ? "Analysing..."
                            : "Refresh Analysis"}

                    </button>

                </header>

                {/* Refresh status */}

                {loading && analysis && (

                    <div
                        role="status"
                        className="rounded-lg bg-blue-50 p-4 text-sm text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                    >

                        Updating your risk analysis.
                        Previous results remain visible
                        until new data is available.

                    </div>

                )}

                {/* Error message */}

                {error && (

                    <div
                        role="alert"
                        className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    >

                        <p className="font-semibold">
                            Risk analysis refresh failed
                        </p>

                        <p className="mt-2">
                            {error}
                        </p>

                        {analysis && (

                            <p className="mt-1">
                                Showing the previous analysis.
                                Results may be outdated.
                            </p>

                        )}

                        <button
                            type="button"
                            onClick={() =>
                                setRetry(
                                    (value) => value + 1
                                )
                            }
                            disabled={loading}
                            className="mt-4 rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-50"
                        >
                            Try Again
                        </button>

                    </div>

                )}

                {/* Historical market data warning */}

                {marketDataStale && (

                    <div
                        role="status"
                        className="rounded-xl bg-yellow-100 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    >

                        Some historical market prices
                        are outdated. Risk scores and
                        machine learning results may
                        not reflect recent movements.

                    </div>

                )}

                {/* Market data retrieval timestamp */}

                {analysis?.marketDataUpdatedAt && (

                    <p className={muted}>

                        Oldest historical data retrieval:{" "}

                        {formatDate(
                            analysis.marketDataUpdatedAt
                        )}

                    </p>

                )}

                {/* Empty portfolio */}

                {analysis && !hasHoldings && (

                    <section className={`${card} py-12 text-center`}>

                        <h2 className={heading}>
                            No Holdings to Analyse
                        </h2>

                        <p className={`${muted} mx-auto mt-3 max-w-md`}>

                            Purchase cryptocurrencies
                            using your Paper Trading
                            account to generate portfolio
                            risk scores and AI insights.

                        </p>

                        <a
                            href="/paper-trading"
                            className="mt-5 inline-block rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
                        >
                            Go to Paper Trading
                        </a>

                    </section>

                )}

                {hasHoldings && (

                    <>

                        {/* Overall risk overview */}

                        <div className="grid gap-4 lg:grid-cols-3">

                            <RiskGauge
                                score={
                                    summary.overallRiskScore
                                }
                                level={summary.riskLevel}
                            />

                            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">

                                <Metric
                                    title="Risk Level"
                                    value={
                                        riskStyle.label
                                    }
                                    tone={
                                        riskStyle.text
                                    }
                                    description="Combined concentration and volatility risk"
                                />

                                <Metric
                                    title="Holdings Market Value"
                                    value={formatMoney(
                                        summary.totalMarketValue
                                    )}
                                    description="Cryptocurrency holdings, excluding available cash"
                                />

                                <Metric
                                    title="Diversification Score"
                                    value={formatPercent(
                                        summary.diversificationScore
                                    )}
                                    tone="text-blue-600 dark:text-blue-400"
                                    description="Distribution across cryptocurrency assets"
                                />

                                <Metric
                                    title="Assets Analysed"
                                    value={
                                        summary.numberOfAssets ??
                                        holdings.length
                                    }
                                    description="Different cryptocurrencies in your paper portfolio"
                                />

                            </div>

                        </div>

                        {/* Risk score breakdown */}

                        <section className={card}>

                            <h2 className={heading}>
                                Risk Score Breakdown
                            </h2>

                            <p className={`${muted} mt-1 mb-6`}>

                                The overall statistical
                                risk score combines
                                concentration and
                                volatility risk.

                            </p>

                            <div className="grid gap-6 md:grid-cols-2">

                                <ProgressMetric
                                    title="Concentration Risk"
                                    value={
                                        summary.concentrationRiskScore
                                    }
                                    maximum={50}
                                    suffix="/50"
                                    colour="#F59E0B"
                                    description="Risk associated with concentrating investments in fewer assets."
                                />

                                <ProgressMetric
                                    title="Volatility Risk"
                                    value={
                                        summary.volatilityRiskScore
                                    }
                                    maximum={50}
                                    suffix="/50"
                                    colour="#DC2626"
                                    description="Risk associated with historical asset price fluctuations."
                                />

                                <ProgressMetric
                                    title="Diversification Score"
                                    value={
                                        summary.diversificationScore
                                    }
                                    colour="#2563EB"
                                    description="Higher scores indicate a more evenly distributed portfolio."
                                />

                                <ProgressMetric
                                    title="Largest Holding Weight"
                                    value={
                                        summary.largestHoldingWeight
                                    }
                                    colour="#8B5CF6"
                                    description={`Largest asset: ${getCoinName(
                                        summary.largestHolding
                                    )}`}
                                />

                            </div>

                        </section>

                        {/* AI market insights */}

                        <AIMarketInsights
                            insights={
                                analysis?.aiInsights
                            }
                        />

                        {/* Portfolio allocation and overview */}

                        <div className="grid items-start gap-6 lg:grid-cols-2">

                            {/* Portfolio overview */}

                            <section className={card}>

                                <h2 className={heading}>
                                    Portfolio Overview
                                </h2>

                                <div className="mt-5 space-y-5">

                                    <div>

                                        <p className={muted}>
                                            Number of Assets
                                        </p>

                                        <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">

                                            {summary.numberOfAssets ??
                                                holdings.length}

                                        </p>

                                    </div>

                                    <div>

                                        <p className={muted}>
                                            Largest Holding
                                        </p>

                                        <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">

                                            {getCoinName(
                                                summary.largestHolding
                                            )}

                                            {" ("}

                                            {formatPercent(
                                                summary.largestHoldingWeight
                                            )}

                                            {")"}

                                        </p>

                                    </div>

                                    <div>

                                        <p className={muted}>

                                            Weighted Annualised
                                            Asset Volatility

                                        </p>

                                        <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">

                                            {formatPercent(
                                                summary.weightedAnnualisedVolatility
                                            )}

                                        </p>

                                        <p className={`${muted} mt-1`}>

                                            Weighted average
                                            of individual asset
                                            volatilities.

                                        </p>

                                    </div>

                                    <div>

                                        <p className={muted}>
                                            Concentration Index
                                        </p>

                                        <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">

                                            {formatNumber(
                                                summary.concentrationIndex,
                                                4
                                            )}

                                        </p>

                                    </div>

                                </div>

                            </section>

                            {/* Asset allocation */}

                            <section className={card}>

                                <h2 className={heading}>
                                    Asset Allocation
                                </h2>

                                <p className={`${muted} mt-1`}>
                                    Distribution of holdings
                                    by market value.
                                </p>

                                {allocationReady ? (

                                    <>

                                        {/* Stacked allocation chart */}

                                        <div className="mt-6 flex h-5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">

                                            {holdings.map(
                                                (holding, index) => (

                                                    <div
                                                        key={holding.coinId}
                                                        title={`${getCoinName(
                                                            holding.coinId
                                                        )}: ${formatPercent(
                                                            holding.portfolioWeight
                                                        )}`}
                                                        style={{
                                                            width: `${clamp(
                                                                holding.portfolioWeight
                                                            )}%`,
                                                            backgroundColor:
                                                                colours[
                                                                    index %
                                                                    colours.length
                                                                ],
                                                        }}
                                                    />

                                                )
                                            )}

                                        </div>

                                        {/* Allocation legend */}

                                        <div className="mt-6 space-y-5">

                                            {holdings.map(
                                                (holding, index) => (

                                                    <div
                                                        key={holding.coinId}
                                                    >

                                                        <div className="mb-2 flex justify-between gap-3">

                                                            <div className="flex items-center gap-2">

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

                                                                <span className="font-medium text-gray-700 dark:text-gray-300">

                                                                    {getCoinName(
                                                                        holding.coinId
                                                                    )}

                                                                </span>

                                                            </div>

                                                            <span className="font-semibold text-gray-900 dark:text-white">

                                                                {formatPercent(
                                                                    holding.portfolioWeight
                                                                )}

                                                            </span>

                                                        </div>

                                                        <div className="h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">

                                                            <div
                                                                className="h-full rounded-full"
                                                                style={{
                                                                    width: `${clamp(
                                                                        holding.portfolioWeight
                                                                    )}%`,
                                                                    backgroundColor:
                                                                        colours[
                                                                            index %
                                                                            colours.length
                                                                        ],
                                                                }}
                                                            />

                                                        </div>

                                                        <p className={`${muted} mt-2`}>

                                                            Market value:{" "}

                                                            {formatMoney(
                                                                holding.currentValue
                                                            )}

                                                        </p>

                                                    </div>

                                                )
                                            )}

                                        </div>

                                    </>

                                ) : (

                                    <p className={`${muted} py-8 text-center`}>

                                        Asset allocation
                                        is currently unavailable.

                                    </p>

                                )}

                            </section>

                        </div>

                        {/* Individual asset risk */}

                        <section className={card}>

                            <h2 className={heading}>
                                Individual Asset Risk
                            </h2>

                            <p className={`${muted} mt-1 mb-5`}>

                                Review market prices,
                                portfolio weights and
                                historical volatility
                                for each cryptocurrency.

                            </p>

                            <div className="overflow-x-auto">

                                <table className="w-full min-w-[750px] text-left">

                                    <thead className="bg-gray-50 text-sm text-gray-500 dark:bg-gray-700 dark:text-gray-300">

                                        <tr>

                                            {[
                                                "Cryptocurrency",
                                                "Quantity",
                                                `Current Price (${currency[0]})`,
                                                "Market Value",
                                                "Portfolio Weight",
                                                "Annualised Volatility",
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

                                        {holdings.map(
                                            (holding) => (

                                                <tr
                                                    key={holding.coinId}
                                                    className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/50"
                                                >

                                                    <td className={`${cell} font-semibold`}>

                                                        {getCoinName(
                                                            holding.coinId
                                                        )}

                                                    </td>

                                                    <td className={cell}>

                                                        {formatQuantity(
                                                            holding.quantity
                                                        )}

                                                    </td>

                                                    <td className={cell}>

                                                        {formatMoney(
                                                            holding.currentPrice,
                                                            8
                                                        )}

                                                        {holding.stale && (

                                                            <p className="mt-1 text-xs text-orange-500">
                                                                Cached price
                                                            </p>

                                                        )}

                                                    </td>

                                                    <td className={`${cell} font-semibold`}>

                                                        {formatMoney(
                                                            holding.currentValue
                                                        )}

                                                    </td>

                                                    <td className={cell}>

                                                        {formatPercent(
                                                            holding.portfolioWeight
                                                        )}

                                                    </td>

                                                    <td className={`${cell} font-semibold`}>

                                                        {formatPercent(
                                                            holding.annualisedVolatility
                                                        )}

                                                    </td>

                                                </tr>

                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                        </section>

                        {/* Risk factors */}

                        <section className={card}>

                            <h2 className={heading}>
                                Risk Factors
                            </h2>

                            <p className={`${muted} mt-1 mb-5`}>

                                Factors identified by the
                                statistical portfolio
                                risk assessment.

                            </p>

                            <div className="space-y-3">

                                {(summary.riskFactors || []).length > 0 ? (

                                    summary.riskFactors.map(
                                        (factor, index) => (

                                            <div
                                                key={index}
                                                className="flex items-start gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50"
                                            >

                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">

                                                    {index + 1}

                                                </span>

                                                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                                                    {factor}
                                                </p>

                                            </div>

                                        )
                                    )

                                ) : (

                                    <p className={muted}>
                                        No risk factors were returned
                                        by the analysis.
                                    </p>

                                )}

                            </div>

                        </section>

                        {/* Risk methodology */}

                        <details className={card}>

                            <summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">

                                How Portfolio Risk Is Calculated

                            </summary>

                            <div className={`${muted} mt-4 space-y-3`}>

                                <p>

                                    <strong>
                                        Overall Risk Score:
                                    </strong>

                                    {" "}Concentration risk
                                    plus volatility risk,
                                    producing a score
                                    between 0 and 100.

                                </p>

                                <p>

                                    <strong>
                                        Concentration Risk:
                                    </strong>

                                    {" "}Calculated using the
                                    Herfindahl-Hirschman Index,
                                    based on the distribution
                                    of portfolio weights.

                                </p>

                                <p>

                                    <strong>
                                        Volatility Risk:
                                    </strong>

                                    {" "}Calculated using historical
                                    cryptocurrency price returns
                                    and annualised asset volatility.

                                </p>

                                <p>

                                    <strong>
                                        Diversification Score:
                                    </strong>

                                    {" "}Measures how evenly
                                    cryptocurrency investments
                                    are distributed.

                                </p>

                                <p>

                                    <strong>
                                        AI Market Insights:
                                    </strong>

                                    {" "}Uses K-Means Clustering
                                    to learn lower and higher
                                    movement patterns from
                                    historical portfolio returns.

                                </p>

                                <p>

                                    The machine learning
                                    classification is supplementary
                                    and does not change the
                                    statistical risk score.

                                </p>

                            </div>

                        </details>

                    </>

                )}

                {/* Risk disclaimer */}

                <section className="rounded-xl bg-blue-50 p-5 dark:bg-blue-900/20">

                    <h3 className="font-semibold text-blue-700 dark:text-blue-400">

                        Important Information

                    </h3>

                    <div className={`${muted} mt-3 space-y-2`}>

                        <p>

                            Risk analysis uses approximately
                            30 days of historical
                            cryptocurrency prices.

                        </p>

                        <p>

                            The machine learning model
                            classifies historical market
                            movements using current
                            portfolio weights. It does not
                            predict future prices.

                        </p>

                        <p>

                            Weighted asset volatility does
                            not account for all correlations
                            between cryptocurrencies.

                        </p>

                        <p>

                            Monetary values are calculated
                            in GBP and converted into your
                            selected display currency.
                            Changing currency does not
                            change the underlying risk
                            calculations.

                        </p>

                        <p>

                            This analysis applies to your
                            virtual Paper Trading holdings.
                            It is intended for educational
                            and simulation purposes.

                        </p>

                    </div>

                </section>

            </div>

        </main>

    );
}
