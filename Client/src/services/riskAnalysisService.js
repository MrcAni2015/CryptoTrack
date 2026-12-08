
export function analyzePortfolioRisk(portfolio, coins) {
  const holdings = Object.keys(portfolio).map((coinId) => {
    const coin = coins.find((item) => item.id === coinId);
    const investment = portfolio[coinId].totalInvestment || 0;
    const quantity = portfolio[coinId].coins || 0;
    const currentValue = coin
      ? quantity * coin.current_price
      : 0;

    return {
      coinId,
      name: coin?.name || coinId,
      symbol: coin?.symbol?.toUpperCase() || coinId,
      investment,
      currentValue,
      percentage:
        currentValue > 0 ? 0 : 0,
    };
  });

  const totalValue = holdings.reduce(
    (sum, item) => sum + item.currentValue,
    0
  );

  holdings.forEach((holding) => {
    holding.percentage =
      totalValue > 0
        ? (holding.currentValue / totalValue) * 100
        : 0;
  });

  if (holdings.length === 0 || totalValue === 0) {
    return {
      score: 0,
      level: "No Data",
      totalValue: 0,
      holdings,
      warnings: [],
      suggestions: [
        "Add cryptocurrencies to your portfolio to receive a risk analysis.",
      ],
    };
  }

  // Calculate concentration risk
  const largestHolding = Math.max(
    ...holdings.map((item) => item.percentage)
  );

  let score = 20;
  const warnings = [];
  const suggestions = [];

  if (largestHolding >= 70) {
    score += 40;
    warnings.push(
      "Your portfolio is heavily concentrated in one cryptocurrency."
    );
    suggestions.push(
      "Consider diversifying your portfolio across different cryptocurrencies."
    );
  } else if (largestHolding >= 50) {
    score += 25;
    warnings.push(
      "A large portion of your portfolio is invested in one cryptocurrency."
    );
    suggestions.push(
      "Review your asset allocation to reduce concentration risk."
    );
  } else {
    suggestions.push(
      "Your portfolio does not have a single holding above 50%."
    );
  }

  // Check diversification
  if (holdings.length === 1) {
    score += 25;
    warnings.push(
      "Your portfolio contains only one cryptocurrency."
    );
  } else if (holdings.length === 2) {
    score += 15;
    warnings.push(
      "Your portfolio has limited cryptocurrency diversification."
    );
  }

  // Check for small holdings
  const smallHoldings = holdings.filter(
    (item) => item.percentage < 5
  );

  if (smallHoldings.length > 0) {
    suggestions.push(
      "Review very small holdings to decide whether they meaningfully contribute to diversification."
    );
  }

  score = Math.min(score, 100);

  let level = "Low";

  if (score >= 70) {
    level = "High";
  } else if (score >= 40) {
    level = "Moderate";
  }

  return {
    score,
    level,
    totalValue,
    holdings,
    warnings,
    suggestions,
  };
}
