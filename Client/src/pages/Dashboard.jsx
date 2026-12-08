
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import PaidOutlinedIcon from "@mui/icons-material/PaidOutlined";
import DonutLargeOutlinedIcon from "@mui/icons-material/DonutLargeOutlined";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import { useState } from "react";
import { NavLink } from "react-router-dom";

import Form from "../components/Form";
import PortfolioTable from "../components/PortfolioTable";
import TopCoins from "../components/TopCoins";
import CoinGeckoAttribution from "../components/CoinGeckoAttribution";
import PieChartComponent from "../components/PieChartComponent";
import BarChartComponent from "../components/BarChartComponent";

import { useCurrency } from "../context/CurrencyContext";
import useCoins from "../hooks/useCoins";
import useChart from "../hooks/useChart";

const card =
    "min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800";

const muted =
    "text-sm text-gray-500 dark:text-gray-400";

const heading =
    "text-xl font-semibold text-gray-900 dark:text-white";

// Reusable portfolio summary card

function MetricCard({
    title,
    value,
    description,
    icon,
    tone = "text-gray-900 dark:text-white",
    iconStyle = "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
}) {
    return (
        <div className={card}>

            <div className="flex items-start justify-between gap-3">

                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">

                    {title}

                </p>

                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}>

                    {icon}

                </div>

            </div>

            <h2 className={`mt-3 break-words text-2xl font-bold tabular-nums ${tone}`}>

                {value}

            </h2>

            {description && (

                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">

                    {description}

                </div>

            )}

        </div>
    );
}

// Quick access feature card

function FeatureCard({
    title,
    description,
    icon,
    path,
    colour,
}) {
    return (
        <NavLink
            to={path}
            className={`${card} group flex items-center gap-4 transition-all duration-200 hover:-translate-y-1 hover:border-blue-400 hover:shadow-md`}
        >

            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colour}`}>

                {icon}

            </div>

            <div className="min-w-0 flex-1">

                <h3 className="font-semibold text-gray-900 dark:text-white">

                    {title}

                </h3>

                <p className={`${muted} mt-1`}>

                    {description}

                </p>

            </div>

            <ArrowForwardIcon
                fontSize="small"
                className="shrink-0 text-gray-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-600"
            />

        </NavLink>
    );
}

// Reusable chart loading state

function ChartLoading() {
    return (
        <div
            role="status"
            className="flex h-full flex-col items-center justify-center gap-3"
        >

            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

            <p className={muted}>
                Loading market data...
            </p>

        </div>
    );
}

// Reusable empty chart state

function EmptyChart({ message }) {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-center">

            <DonutLargeOutlinedIcon
                sx={{ fontSize: 48 }}
                className="text-gray-300 dark:text-gray-600"
            />

            <p className={muted}>
                {message}
            </p>

        </div>
    );
}

// Main Dashboard

const Dashboard = ({
    watchlist,
    toggleWatchlist,
    portfolio,
    form,
    addCoin,
    toggleForm,
    removeCoin,
    coinData,
}) => {

    const portfolioCoins = Object.keys(portfolio);

    const [action, setAction] = useState("");

    const {
        currency,
        formatCurrency,
    } = useCurrency();

    const {
        coins,
        loading,
        error,
    } = useCoins(portfolio);

    const chart = useChart(portfolio, coins);

    // Open portfolio management form

    const handleToggleForm = (coin, actionType) => {

        setAction(actionType);
        toggleForm(coin);

    };

    // Calculate total invested capital in USD

    const totalInvestment = portfolioCoins.reduce(
        (acc, coinId) => {

            const investment = Number(
                portfolio[coinId].totalInvestment
            );

            return acc + (
                Number.isFinite(investment)
                    ? investment
                    : 0
            );

        },
        0
    );

    // Prepare portfolio holdings

    const holdings = portfolioCoins.map((coinId) => {

        const marketCoin = coins.find(
            (item) => item.id === coinId
        );

        const quantity = Number(
            portfolio[coinId].coins
        );

        const investment = Number(
            portfolio[coinId].totalInvestment
        );

        const marketPrice = marketCoin?.current_price;

        const priceAvailable =
            Number.isFinite(marketPrice) &&
            marketPrice > 0;

        const currentMarketValue =
            priceAvailable &&
            Number.isFinite(quantity) &&
            quantity >= 0
                ? quantity * marketPrice
                : null;

        return {
            coinId,

            name:
                marketCoin?.name ||
                coinId,

            symbol:
                marketCoin?.symbol?.toUpperCase() ||
                coinId.toUpperCase(),

            image: marketCoin?.image,

            quantity,

            investment,

            currentMarketValue,

            priceAvailable,
        };

    });

    // Calculate current portfolio market value

    const currentValue = holdings.reduce(
        (acc, holding) => {

            return acc + (
                Number.isFinite(
                    holding.currentMarketValue
                )
                    ? holding.currentMarketValue
                    : 0
            );

        },
        0
    );

    // Prevent incorrect valuations when prices are missing

    const missingPrices = holdings.filter(
        (holding) =>
            !Number.isFinite(
                holding.currentMarketValue
            )
    ).length;

    const valuationAvailable =
        portfolioCoins.length === 0 ||
        (
            !loading &&
            !error &&
            missingPrices === 0
        );

    const investmentAvailable = holdings.every(
        (holding) =>
            Number.isFinite(holding.investment) &&
            holding.investment >= 0
    );

    // Calculate profit and loss

    const profitLoss =
        valuationAvailable &&
        investmentAvailable
            ? currentValue - totalInvestment
            : null;

    const profit =
        profitLoss !== null &&
        totalInvestment > 0
            ? (
                profitLoss /
                totalInvestment
            ) * 100
            : null;

    // Format USD monetary values in selected currency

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

    // Format signed profit and loss

    const formatSignedMoney = (value) => {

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

    // Format percentage return

    const formatPercentage = (value) => {

        if (!Number.isFinite(value)) {
            return "N/A";
        }

        return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;

    };

    // Profit and loss colours

    const profitColour =
        profitLoss === null ||
        profitLoss === 0
            ? "text-gray-900 dark:text-white"
            : profitLoss < 0
            ? "text-red-600 dark:text-red-400"
            : "text-green-600 dark:text-green-400";

    // Calculate largest portfolio holding

    const sortedHoldings = holdings
        .filter(
            (holding) =>
                Number.isFinite(
                    holding.currentMarketValue
                ) &&
                holding.currentMarketValue > 0
        )
        .sort(
            (a, b) =>
                b.currentMarketValue -
                a.currentMarketValue
        );

    const largestHolding =
        sortedHoldings[0];

    const largestHoldingWeight =
        valuationAvailable &&
        largestHolding &&
        currentValue > 0
            ? (
                largestHolding.currentMarketValue /
                currentValue
            ) * 100
            : null;

    // Portfolio concentration classification

    const concentrationLabel =
        largestHoldingWeight === null
            ? "Unavailable"
            : portfolioCoins.length === 1
            ? "Single Asset"
            : largestHoldingWeight >= 75
            ? "Highly Concentrated"
            : largestHoldingWeight >= 50
            ? "Concentrated"
            : "More Evenly Distributed";

    const concentrationColour =
        largestHoldingWeight === null
            ? "text-gray-500 dark:text-gray-400"
            : largestHoldingWeight >= 75
            ? "text-red-600 dark:text-red-400"
            : largestHoldingWeight >= 50
            ? "text-orange-600 dark:text-orange-400"
            : "text-blue-600 dark:text-blue-400";

    // Preserve existing Add/Remove portfolio form

    if (form) {
        return (
            <Form
                title={
                    action === "add"
                        ? "Add to Portfolio"
                        : "Remove from Portfolio"
                }

                buttonText={
                    action === "add"
                        ? "Add"
                        : "Remove"
                }

                coinData={coinData}

                toggleForm={toggleForm}

                action={
                    action === "add"
                        ? addCoin
                        : removeCoin
                }

                portfolio={portfolio}
            />
        );
    }

    return (

        <main className="min-h-screen w-full bg-gray-50 px-4 py-6 sm:py-8 dark:bg-gray-900 dark:text-white">

            <div className="mx-auto max-w-7xl space-y-6">

                {/* Dashboard heading */}

                <header className="flex flex-wrap items-start justify-between gap-4">

                    <div>

                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">

                            Portfolio Management

                        </p>

                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">

                            Portfolio Dashboard

                        </h1>

                        <p className={`${muted} mt-2`}>

                            Track, manage and analyse your
                            cryptocurrency investments.

                        </p>

                        <p className={`${muted} mt-1`}>

                            Display currency: {currency[0]}

                        </p>

                    </div>

                    <NavLink
                        to="/"
                        className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >

                        Explore Cryptocurrencies

                    </NavLink>

                </header>

                {/* Market data status */}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">

                    <div className="flex items-center gap-2">

                        <span className={`h-2.5 w-2.5 rounded-full ${
                            loading
                                ? "animate-pulse bg-blue-500"
                                : error || missingPrices > 0
                                ? "bg-orange-500"
                                : portfolioCoins.length === 0
                                ? "bg-gray-400"
                                : "bg-green-500"
                        }`} />

                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">

                            {loading
                                ? "Loading portfolio prices..."
                                : error
                                ? "Market data unavailable"
                                : missingPrices > 0
                                ? "Incomplete market data"
                                : portfolioCoins.length === 0
                                ? "No portfolio holdings"
                                : "Portfolio market prices loaded"}

                        </span>

                    </div>

                    <span className={muted}>

                        Market data provided by CoinGecko

                    </span>

                </div>

                {/* Market data error */}

                {error && (

                    <div
                        role="alert"
                        className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    >

                        {typeof error === "string"
                            ? error
                            : error.message ||
                                "Unable to retrieve market prices."}

                        <p className="mt-1">

                            Portfolio valuations may be unavailable
                            until market data is restored.

                        </p>

                    </div>

                )}

                {/* Incomplete valuation warning */}

                {!loading &&
                !error &&
                missingPrices > 0 && (

                    <div
                        role="status"
                        className="rounded-xl bg-yellow-100 p-4 text-sm text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    >

                        Market prices are unavailable for{" "}

                        {missingPrices}{" "}

                        portfolio asset(s).

                        Complete portfolio valuations and
                        profit/loss cannot currently be calculated.

                    </div>

                )}

                {/* Portfolio summary cards */}

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <MetricCard
                        title="Current Portfolio Value"

                        value={
                            valuationAvailable
                                ? formatMoney(currentValue)
                                : "Unavailable"
                        }

                        description="Combined market value of your holdings"

                        icon={
                            <AccountBalanceWalletOutlinedIcon />
                        }
                    />

                    <MetricCard
                        title="Total Investment"

                        value={
                            investmentAvailable
                                ? formatMoney(totalInvestment)
                                : "Unavailable"
                        }

                        description="Total invested capital"

                        icon={
                            <PaidOutlinedIcon />
                        }

                        iconStyle="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
                    />

                    <MetricCard
                        title="Total Profit / Loss"

                        value={
                            formatSignedMoney(profitLoss)
                        }

                        tone={profitColour}

                        icon={
                            profitLoss !== null &&
                            profitLoss < 0
                                ? <TrendingDownIcon />
                                : <TrendingUpIcon />
                        }

                        iconStyle={
                            profitLoss === null ||
                            profitLoss === 0
                                ? "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                                : profitLoss < 0
                                ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                                : "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                        }

                        description={
                            <span className={profitColour}>

                                {formatPercentage(profit)}

                                {" "}overall return

                            </span>
                        }
                    />

                    <MetricCard
                        title="Cryptocurrencies Held"

                        value={portfolioCoins.length}

                        description="Different assets in your portfolio"

                        icon={
                            <DonutLargeOutlinedIcon />
                        }

                        iconStyle="bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400"
                    />

                </section>

                {/* Quick access features */}

                <section>

                    <h2 className={`${heading} mb-4`}>

                        Quick Access

                    </h2>

                    <div className="grid gap-4 lg:grid-cols-3">

                        <FeatureCard
                            title="Price Alerts"

                            description="Monitor cryptocurrency price targets"

                            icon={
                                <NotificationsNoneIcon />
                            }

                            path="/alerts"

                            colour="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                        />

                        <FeatureCard
                            title="Paper Trading"

                            description="Practise trading with virtual money"

                            icon={
                                <ShowChartIcon />
                            }

                            path="/paper-trading"

                            colour="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                        />

                        <FeatureCard
                            title="AI Risk Analysis"

                            description="Analyse your virtual trading holdings"

                            icon={
                                <PsychologyOutlinedIcon />
                            }

                            path="/risk-analysis"

                            colour="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
                        />

                    </div>

                </section>

                {/* Portfolio allocation and market movers */}

                <div className="grid items-stretch gap-6 lg:grid-cols-2">

                    {/* Portfolio allocation */}

                    <section className={card}>

                        <h2 className={heading}>

                            Portfolio Allocation

                        </h2>

                        <p className={`${muted} mt-1`}>

                            Distribution of your cryptocurrency
                            holdings by market value.

                        </p>

                        <div className="mt-4 h-64 w-full">

                            {loading &&
                            portfolioCoins.length > 0 ? (

                                <ChartLoading />

                            ) : error ||
                            !valuationAvailable ? (

                                <EmptyChart
                                    message="Portfolio allocation is currently unavailable."
                                />

                            ) : chart.length > 0 ? (

                                <PieChartComponent
                                    chart={chart}
                                />

                            ) : (

                                <EmptyChart
                                    message="Add cryptocurrencies to view portfolio allocation."
                                />

                            )}

                        </div>

                        {/* Largest holding information */}

                        {valuationAvailable &&
                        largestHolding &&
                        largestHoldingWeight !== null && (

                            <div className="mt-5 grid gap-3 border-t border-gray-200 pt-5 sm:grid-cols-2 dark:border-gray-700">

                                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50">

                                    <p className={muted}>

                                        Largest Holding

                                    </p>

                                    <div className="mt-2 flex items-center gap-2">

                                        {largestHolding.image && (

                                            <img
                                                src={
                                                    largestHolding.image
                                                }
                                                alt=""
                                                className="h-7 w-7 rounded-full"
                                            />

                                        )}

                                        <p className="font-semibold text-gray-900 dark:text-white">

                                            {largestHolding.name}

                                        </p>

                                    </div>

                                    <p className="mt-2 text-sm font-semibold text-blue-600 dark:text-blue-400">

                                        {largestHoldingWeight.toFixed(2)}%

                                        {" "}of portfolio

                                    </p>

                                </div>

                                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50">

                                    <p className={muted}>

                                        Portfolio Concentration

                                    </p>

                                    <p className={`mt-2 font-semibold ${concentrationColour}`}>

                                        {concentrationLabel}

                                    </p>

                                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">

                                        Based on the weight
                                        of your largest asset.

                                    </p>

                                </div>

                            </div>

                        )}

                    </section>

                    {/* Existing Top Gainers and Losers */}

                    <div className="min-w-0 [&>div]:!mt-0">

                        <TopCoins
                            coins={coins}
                            loading={loading}
                            error={error}
                            portfolio={portfolio}
                        />

                    </div>

                </div>

                {/* Portfolio investment comparison */}

                <section className={card}>

                    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">

                        <div>

                            <h2 className={heading}>

                                Investment vs Current Value

                            </h2>

                            <p className={`${muted} mt-1`}>

                                Compare your original investment
                                with current market valuations.

                            </p>

                        </div>

                        {profit !== null && (

                            <div className={`rounded-lg bg-gray-50 px-4 py-2 text-sm font-semibold dark:bg-gray-700 ${profitColour}`}>

                                {formatPercentage(profit)}

                                {" "}total return

                            </div>

                        )}

                    </div>

                    <div className="h-[420px] w-full sm:h-80">

                        {loading &&
                        portfolioCoins.length > 0 ? (

                            <ChartLoading />

                        ) : error ||
                        !valuationAvailable ? (

                            <EmptyChart
                                message="Investment comparison is currently unavailable."
                            />

                        ) : chart.length > 0 ? (

                            <BarChartComponent
                                chart={chart}
                            />

                        ) : (

                            <EmptyChart
                                message="No portfolio investment data to display."
                            />

                        )}

                    </div>

                </section>

                {/* Portfolio holdings table */}

                <section className={card}>

                    <div className="mb-5">

                        <h2 className={heading}>

                            My Cryptocurrency Holdings

                        </h2>

                        <p className={`${muted} mt-1`}>

                            Manage your investments, track
                            asset performance and export
                            your portfolio data.

                        </p>

                    </div>

                    {!valuationAvailable &&
                    portfolioCoins.length > 0 && (

                        <p className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">

                            Market data is incomplete.
                            Portfolio table values and exports
                            may be incomplete until prices
                            are available.

                        </p>

                    )}

                    <div className="overflow-x-auto">

                        <PortfolioTable
                            loading={loading}

                            error={error}

                            coins={coins}

                            toggleWatchlist={
                                toggleWatchlist
                            }

                            watchlist={watchlist}

                            portfolio={portfolio}

                            message={
                                portfolioCoins.length !== 0
                                    ? ""
                                    : "No Coins Added To Portfolio"
                            }

                            toggleForm={
                                handleToggleForm
                            }

                            totalInvestment={
                                totalInvestment
                            }

                            currentValue={
                                currentValue
                            }
                        />

                    </div>

                </section>

                {/* Portfolio information */}

                <details className={card}>

                    <summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">

                        How Portfolio Performance Is Calculated

                    </summary>

                    <div className={`${muted} mt-4 space-y-3`}>

                        <p>

                            <strong>Current Portfolio Value:</strong>

                            {" "}The combined market value of
                            all cryptocurrencies in your portfolio.

                        </p>

                        <p>

                            <strong>Total Investment:</strong>

                            {" "}The total capital invested
                            in your current portfolio holdings.

                        </p>

                        <p>

                            <strong>Profit / Loss:</strong>

                            {" "}Current portfolio value
                            minus total investment.

                        </p>

                        <p>

                            <strong>Return Percentage:</strong>

                            {" "}(Profit or loss divided by
                            total investment) multiplied by 100.

                        </p>

                        <p>

                            <strong>Portfolio Concentration:</strong>

                            {" "}The percentage of your portfolio
                            represented by your largest holding.
                            This is a simple concentration
                            indicator, not a complete risk assessment.

                        </p>

                        <p>

                            Portfolio monetary values are calculated
                            using USD market prices and converted
                            into your selected display currency.

                        </p>

                        <p>

                            Your main portfolio is separate from
                            your virtual Paper Trading account.
                            AI Risk Analysis currently evaluates
                            Paper Trading holdings.

                        </p>

                    </div>

                </details>

                {/* Data attribution */}

                <footer className="py-3 text-center">

                    <CoinGeckoAttribution />

                </footer>

            </div>

        </main>

    );
};

export default Dashboard;
