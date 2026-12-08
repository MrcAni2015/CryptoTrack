
const MIN_TRAINING_SAMPLES = 14;
const MAX_ITERATIONS = 50;
const ONE_DAY = 86400000;

const round = (value, decimals = 2) =>
    Number(value.toFixed(decimals));

// K-Means clustering with two clusters

const trainKMeans = (values) => {
    if (values.length < MIN_TRAINING_SAMPLES) {
        return null;
    }

    let centroids = [
        Math.min(...values),
        Math.max(...values),
    ];

    if (centroids[0] === centroids[1]) {
        return null;
    }

    for (let i = 0; i < MAX_ITERATIONS; i++) {
        const clusters = [[], []];

        for (const value of values) {
            const distance1 = Math.abs(
                value - centroids[0]
            );

            const distance2 = Math.abs(
                value - centroids[1]
            );

            const cluster =
                distance1 <= distance2 ? 0 : 1;

            clusters[cluster].push(value);
        }

        if (clusters.some((cluster) => cluster.length === 0)) {
            return null;
        }

        const updatedCentroids = clusters.map(
            (cluster) =>
                cluster.reduce(
                    (sum, value) => sum + value,
                    0
                ) / cluster.length
        );

        const converged = updatedCentroids.every(
            (value, index) =>
                Math.abs(value - centroids[index]) <
                0.00000001
        );

        centroids = updatedCentroids;

        if (converged) {
            break;
        }
    }

    return centroids.sort((a, b) => a - b);
};

// Return a clear message when ML analysis is unavailable

const unavailable = (message) => ({
    available: false,
    method: "K-Means Clustering",
    message,
});

// Analyse historical portfolio market movements

const analyzeMarketRegime = (holdings) => {
    if (!Array.isArray(holdings) || holdings.length === 0) {
        return unavailable(
            "No holdings available for machine learning analysis."
        );
    }

    const today = new Date()
        .toISOString()
        .slice(0, 10);

    const totalWeight = holdings.reduce(
        (sum, holding) => sum + holding.weight,
        0
    );

    if (
        !Number.isFinite(totalWeight) ||
        totalWeight <= 0
    ) {
        return unavailable(
            "Invalid portfolio weights."
        );
    }

    // Prepare historical data for each holding

    const preparedHoldings = [];

    for (const holding of holdings) {
        if (
            !Number.isFinite(holding.weight) ||
            holding.weight <= 0 ||
            !Array.isArray(holding.dailyHistory)
        ) {
            return unavailable(
                "Insufficient historical market data."
            );
        }

        const priceMap = new Map();

        for (const entry of holding.dailyHistory) {
            if (
                typeof entry.date === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
                Number.isFinite(Date.parse(entry.date)) &&
                entry.date < today &&
                Number.isFinite(entry.price) &&
                entry.price > 0
            ) {
                priceMap.set(
                    entry.date,
                    entry.price
                );
            }
        }

        preparedHoldings.push({
            weight: holding.weight / totalWeight,
            prices: priceMap,
        });
    }

    // Find dates shared by all cryptocurrencies

    const commonDates = [
        ...preparedHoldings[0].prices.keys(),
    ]
        .filter((date) =>
            preparedHoldings.every(
                (holding) => holding.prices.has(date)
            )
        )
        .sort();

    const portfolioReturns = [];

    // Calculate historical daily portfolio returns

    for (let i = 1; i < commonDates.length; i++) {
        const previousDate = commonDates[i - 1];
        const currentDate = commonDates[i];

        const dateDifference =
            Date.parse(currentDate) -
            Date.parse(previousDate);

        // Skip missing or non-consecutive days

        if (dateDifference !== ONE_DAY) {
            continue;
        }

        let dailyReturn = 0;

        for (const holding of preparedHoldings) {
            const previousPrice =
                holding.prices.get(previousDate);

            const currentPrice =
                holding.prices.get(currentDate);

            const coinReturn =
                (currentPrice - previousPrice) /
                previousPrice;

            dailyReturn +=
                holding.weight * coinReturn;
        }

        if (Number.isFinite(dailyReturn)) {
            portfolioReturns.push({
                date: currentDate,
                value: dailyReturn,
            });
        }
    }

    if (
        portfolioReturns.length <
        MIN_TRAINING_SAMPLES + 1
    ) {
        return unavailable(
            "Not enough overlapping daily market data to train the model."
        );
    }

    // Keep the latest daily return separate
    // from the machine learning training data

    const latestReturn =
        portfolioReturns[portfolioReturns.length - 1];

    const trainingData = portfolioReturns
        .slice(0, -1)
        .map((entry) => Math.abs(entry.value));

    // Train the K-Means model

    const centroids = trainKMeans(trainingData);

    if (!centroids) {
        return unavailable(
            "Historical price movements could not be separated into two meaningful clusters."
        );
    }

    const lowerMovement = centroids[0];
    const higherMovement = centroids[1];

    const latestMovement = Math.abs(
        latestReturn.value
    );

    // Classify the latest completed daily movement

    const lowerDistance = Math.abs(
        latestMovement - lowerMovement
    );

    const higherDistance = Math.abs(
        latestMovement - higherMovement
    );

    const elevated =
        higherDistance < lowerDistance;

    const marketRegime = elevated
        ? "HIGHER_MOVEMENT"
        : "LOWER_MOVEMENT";

    // Generate an explainable machine learning insight

    const explanation = elevated
        ? "The latest daily portfolio movement is closer to the higher-movement cluster learned from historical data."
        : "The latest daily portfolio movement is closer to the lower-movement cluster learned from historical data.";

    return {
        available: true,

        method: "K-Means Clustering",

        learningType: "Unsupervised Learning",

        numberOfClusters: 2,

        trainingSamples: trainingData.length,

        marketRegime,

        latestReturnDate: latestReturn.date,

        latestDailyReturn: round(
            latestReturn.value * 100
        ),

        lowerMovementCentroid: round(
            lowerMovement * 100
        ),

        higherMovementCentroid: round(
            higherMovement * 100
        ),

        classificationThreshold: round(
            ((lowerMovement + higherMovement) / 2) * 100
        ),

        explanation,

        disclaimer:
            "This model classifies historical market movements using current portfolio weights. It does not predict future cryptocurrency prices.",
    };
};

module.exports = {
    analyzeMarketRegime,
};
