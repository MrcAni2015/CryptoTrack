
# CryptoTrack

A full-stack cryptocurrency portfolio management, market monitoring,
paper trading and intelligent risk analysis platform.

## Table of Contents

- [Description](#description)
- [Live Demo](#live-demo)
- [Features](#features)
- [AI-Based Portfolio Risk Analysis](#ai-based-portfolio-risk-analysis)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Endpoints](#api-endpoints)
- [Screenshots](#screenshots)
- [Testing](#testing)
- [Limitations](#limitations)
- [Future Enhancements](#future-enhancements)
- [Attributions](#attributions)
- [Contact](#contact)

## Description

CryptoTrack is a full-stack web application designed to help users
monitor cryptocurrency markets, manage personal investment portfolios,
create custom price alerts and practise cryptocurrency trading using
virtual funds.

The platform combines cryptocurrency market data, portfolio analytics,
statistical risk assessment and unsupervised machine learning to
provide users with an integrated cryptocurrency management experience.

The original CryptoTrack application was developed as part of an
internship at Ultimez Technology Pvt Ltd.

The application was subsequently extended as part of an MSc Computer
Science group project at the University of East London.

The major extensions include:

- Custom Cryptocurrency Price Alerts
- Paper Trading Simulation
- AI-Based Portfolio Risk Analysis
- K-Means Clustering
- Centralised Market Data Caching
- Redesigned User Interfaces
- Improved Error Handling and Data Visualisation

## Live Demo

Original deployment addresses:

- Frontend (Vercel):
  https://cryptotrack-ultimez.vercel.app/

- Backend (Render):
  https://cryptotrack-rhun.onrender.com

Note: These addresses belong to the original deployment.
The latest extended version may require redeployment.

The Render backend may experience initial startup delays
when hosted on a free instance.

## Features

### 1. Cryptocurrency Market Explorer

- Cryptocurrency market data provided by CoinGecko.
- Featured cryptocurrency overview cards.
- Cryptocurrency search by name and symbol.
- Market ranking and price sorting.
- Market capitalisation information.
- Gainers and losers filters.
- Market performance distribution.
- Manual market data refresh.
- Market data retrieval timestamps.
- Loading and error handling.

### 2. User Authentication

- User registration.
- Secure login and logout.
- JWT-based authentication.
- Passport.js authentication strategies.
- Protected user-specific API endpoints.
- Persistent user information stored in MongoDB.

### 3. Portfolio Dashboard

- Add and remove cryptocurrency holdings.
- Calculate total portfolio investment.
- Calculate current portfolio market value.
- Monitor profit and loss.
- Portfolio allocation analysis.
- Interactive doughnut and bar charts.
- Market gainers and losers.
- Search and sort portfolio holdings.
- Export portfolio reports in PDF and CSV formats.

### 4. Cryptocurrency Watchlist

- Add favourite cryptocurrencies to a personal watchlist.
- Remove cryptocurrencies from the watchlist.
- Monitor current market prices.
- Monitor 24-hour percentage changes.
- Best and worst performer summaries.
- Search, sorting and performance filters.
- Table and card display modes.
- Automatic market refresh every 60 seconds.
- Manual market refresh.
- Direct price alert creation for supported cryptocurrencies.

### 5. Custom Cryptocurrency Price Alerts

Users can create personalised price alerts for supported
cryptocurrencies.

Supported features:

- Select a cryptocurrency.
- Enter a custom target price.
- Choose an ABOVE or BELOW price condition.
- Create, edit and delete alerts.
- View active and triggered alerts.
- Automatically monitor cryptocurrency prices.
- Receive in-app notifications when targets are reached.
- Display the current market price.
- Monitor progress towards target prices.

The backend scheduler attempts to monitor active price alerts
every 60 seconds.

Alerts are stored in MongoDB and associated with authenticated users.

Price alerts are stored internally in GBP and converted into the
selected display currency when presented to users.

### 6. Paper Trading Simulation

Paper Trading allows users to practise cryptocurrency trading
without risking real money.

Each user receives an initial virtual balance of GBP 10,000.

Features include:

- Virtual trading account.
- Simulated cryptocurrency purchases.
- Simulated cryptocurrency sales.
- Market-based transaction prices.
- Available virtual cash balance.
- Cryptocurrency holdings.
- Transaction history.
- Portfolio valuation.
- Profit and loss calculations.
- Portfolio allocation.
- Account reset functionality.
- Persistent trading records in MongoDB.

All transactions are simulated. No real cryptocurrency or money
is transferred.

### 7. AI-Based Portfolio Risk Analysis

The Risk Analysis feature evaluates the user's Paper Trading
holdings using statistical methods and machine learning.

Features include:

- Overall portfolio risk score.
- Low, medium and high risk classifications.
- Portfolio concentration analysis.
- Annualised volatility calculations.
- Diversification assessment.
- Individual cryptocurrency risk information.
- Largest holding identification.
- Risk factor explanations.
- Historical market movement classification.
- K-Means unsupervised machine learning insights.

### 8. Multi-Currency Support

Cryptocurrency values can be displayed in supported fiat currencies.

Currency exchange rates are obtained using the Frankfurter API.

Paper Trading and Price Alerts use GBP as their internal base
currency.

CoinGecko market data is retrieved in USD and converted into
the selected display currency where appropriate.

### 9. Responsive Interface and Dark Mode

- Modern cryptocurrency market homepage.
- Redesigned portfolio dashboard.
- Responsive watchlist.
- Dedicated Price Alerts interface.
- Dedicated Paper Trading interface.
- Dedicated Risk Analysis interface.
- Light and dark themes.
- Responsive navigation.
- Mobile-friendly layouts.
- Consistent interface components.

### 10. Centralised Market Data Management

A shared backend market data service manages requests to CoinGecko.

The service includes:

- Request caching.
- Duplicate request prevention.
- Request queue management.
- Request spacing.
- API timeout handling.
- Rate limit detection.
- Temporary cooldown handling.
- Cached market data retrieval.

This architecture reduces unnecessary external API requests and
improves resilience against temporary market data interruptions.

## AI-Based Portfolio Risk Analysis

The risk analysis system combines statistical portfolio evaluation
with unsupervised machine learning.

### Portfolio Concentration

Portfolio concentration is calculated using the
Herfindahl-Hirschman Index (HHI).

HHI = sum of squared portfolio asset weights.

A portfolio concentrated in a small number of cryptocurrencies
has a higher concentration index.

### Annualised Volatility

Historical cryptocurrency prices are used to calculate
daily logarithmic returns.

Daily Return = ln(Current Price / Previous Price)

Annualised Volatility = Standard Deviation of Daily Returns x sqrt(365)

The weighted annualised volatility is calculated using the
individual asset volatility and corresponding portfolio weights.

This is a simplified volatility measure and does not incorporate
asset covariance.

### Overall Risk Score

The statistical risk score combines portfolio concentration
and weighted annualised volatility.

The score ranges from 0 to 100.

Concentration Risk:

Concentration Index x 50

Volatility Risk:

min(50, Weighted Annualised Volatility / 1.5 x 50)

Overall Risk Score:

Concentration Risk + Volatility Risk

### Risk Classification

| Risk Score | Classification |
|------------|----------------|
| 0 to below 35 | Low Risk |
| 35 to below 65 | Medium Risk |
| 65 to 100 | High Risk |

These thresholds are application-defined heuristics rather than
professionally validated financial risk standards.

### Diversification Score

The diversification score is calculated using:

Diversification Score = (1 - HHI) x 100

A higher score represents greater diversification according
to the distribution of portfolio asset weights.

### K-Means Clustering

The machine learning component uses K-Means Clustering,
an unsupervised learning algorithm.

The algorithm analyses historical portfolio return movements
to identify two market movement clusters:

- Lower-movement market regime.
- Higher-movement market regime.

The process consists of:

1. Retrieve historical cryptocurrency price data.
2. Calculate daily cryptocurrency returns.
3. Construct historical portfolio returns using asset weights.
4. Calculate absolute portfolio return movements.
5. Train a two-cluster K-Means model.
6. Calculate the cluster centroids.
7. Classify the latest completed daily return movement.
8. Generate an explanatory machine learning insight.

The model separates historical movements according to
their magnitude.

The K-Means result is presented alongside the statistical
portfolio risk score.

It does not predict future cryptocurrency prices or guarantee
future investment performance.

Machine learning insights may be unavailable when insufficient
historical market data exists.

## System Architecture

The application follows a client-server architecture.

```mermaid
flowchart TD
    A[React Frontend] --> B[Express REST API]
    B --> C[JWT and Passport Authentication]
    B --> D[MongoDB Database]
    B --> E[Market Data Service]
    B --> F[Paper Trading Service]
    B --> G[Price Alert Service]
    B --> H[Portfolio Risk Analysis]
    E --> I[CoinGecko API]
    G --> J[Price Alert Scheduler]
    H --> K[K-Means Clustering]
    F --> D
    G --> D
    H --> E
    F --> E
    G --> E
    A --> L[Frankfurter API]
```

### Frontend

The frontend is responsible for:

- User interface rendering.
- Authentication state management.
- User interaction.
- Cryptocurrency data presentation.
- Portfolio visualisation.
- Currency conversion.
- Form validation.
- Communication with backend REST APIs.
- In-app notifications.

### Backend

The backend is responsible for:

- User authentication.
- Database operations.
- Portfolio and watchlist management.
- Market data retrieval and caching.
- Price alert management.
- Automatic price monitoring.
- Paper Trading transactions.
- Statistical portfolio risk analysis.
- K-Means market movement classification.

### Database

MongoDB stores:

- User accounts.
- Personal cryptocurrency portfolios.
- Personal watchlists.
- Price alerts.
- Paper Trading accounts.
- Paper Trading holdings.
- Paper Trading transaction records.

## Tech Stack

### Frontend

- React
- Vite
- JavaScript
- Tailwind CSS
- Material UI
- React Router
- Axios
- Recharts
- React Toastify
- Framer Motion
- jsPDF
- jsPDF AutoTable

### Backend

- Node.js
- Express.js
- Passport.js
- JSON Web Token (JWT)
- bcrypt
- dotenv
- CORS

### Database

- MongoDB
- Mongoose

### External APIs

- CoinGecko API
- Frankfurter API

### Machine Learning and Analytics

- K-Means Clustering
- Historical return analysis
- Annualised volatility
- Herfindahl-Hirschman Index
- Weighted portfolio analysis
- Statistical risk scoring

### Development Tools

- Visual Studio Code
- Git
- GitHub
- npm
- MongoDB Compass

## Project Structure

The main project directories and selected files are shown below.

```text
CryptoTrack/
|
|-- Client/
|   |-- src/
|   |   |-- components/
|   |   |   |-- Header.jsx
|   |   |   |-- Menu.jsx
|   |   |   |-- CoinRow.jsx
|   |   |   |-- PortfolioTable.jsx
|   |   |   |-- PortfolioCoinRow.jsx
|   |   |   |-- PieChartComponent.jsx
|   |   |   |-- BarChartComponent.jsx
|   |   |   |-- PriceAlertNotifications.jsx
|   |   |
|   |   |-- context/
|   |   |   |-- AuthContext.jsx
|   |   |   |-- CurrencyContext.jsx
|   |   |
|   |   |-- hooks/
|   |   |   |-- useCoins.js
|   |   |   |-- useTopCoins.js
|   |   |   |-- useCurrencyData.js
|   |   |
|   |   |-- pages/
|   |   |   |-- Home.jsx
|   |   |   |-- Dashboard.jsx
|   |   |   |-- Watchlist.jsx
|   |   |   |-- Alerts.jsx
|   |   |   |-- PaperTrading.jsx
|   |   |   |-- RiskAnalysis.jsx
|   |   |
|   |   |-- services/
|   |   |   |-- api.js
|   |   |   |-- alertsService.js
|   |   |   |-- paperTradingService.js
|   |   |   |-- riskAnalysisService.js
|   |   |
|   |   |-- App.jsx
|   |
|   |-- package.json
|   |-- package-lock.json
|   |-- .gitignore
|
|-- Server/
|   |-- models/
|   |   |-- Users.js
|   |   |-- PriceAlert.js
|   |   |-- PaperTradingAccount.js
|   |   |-- PaperHolding.js
|   |   |-- PaperTransaction.js
|   |
|   |-- services/
|   |   |-- coinGeckoService.js
|   |   |-- paperTradingService.js
|   |   |-- portfolioRiskService.js
|   |   |-- riskInsightService.js
|   |   |-- priceAlertService.js
|   |   |-- priceAlertScheduler.js
|   |
|   |-- server.js
|   |-- auth.js
|   |-- db.js
|   |-- package.json
|   |-- .gitignore
|
|-- images/
|-- README.md
```

## Getting Started

Follow these instructions to run CryptoTrack locally.

### Prerequisites

- Node.js 22.12 or later in the Node.js 22 release line.
- npm
- Git
- MongoDB Community Server
- Internet connection for external market data APIs.

MongoDB Compass is optional and can be used to inspect
the database.

### 1. Clone the Repository

```bash
git clone https://github.com/JoyM268/CryptoTrack.git
cd CryptoTrack
```

### 2. Backend Setup

Navigate to the backend directory.

```bash
cd Server
npm install
```

### 3. Configure MongoDB

Download and install MongoDB Community Server:

https://www.mongodb.com/try/download/community

Ensure the MongoDB service is running.

For Windows PowerShell:

```powershell
Get-Service MongoDB
```

The default local database connection is:

```text
mongodb://127.0.0.1:27017/cryptotrack
```

### 4. Backend Environment Variables

Create a file named `.env` inside the Server directory.

```env
MONGODB_URI=mongodb://127.0.0.1:27017/cryptotrack
PORT=3000
CLIENT=http://localhost:5173
JWT_SECRET=REPLACE_WITH_A_SECURE_RANDOM_SECRET
```

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Replace the example JWT secret with the generated value.

Do not commit the `.env` file to GitHub.

### 5. Start the Backend

```bash
npm run dev
```

The backend should be accessible at:

```text
http://localhost:3000
```

Opening this address should display:

```text
API is running
```

### 6. Frontend Setup

Open a separate terminal from the project root.

```bash
cd Client
npm install
```

### 7. Frontend Environment Variables

Create a `.env` file inside the Client directory.

```env
VITE_API_URL=http://localhost:3000
```

### 8. Start the Frontend

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

Keep the backend and MongoDB running while using the application.

### 9. Production Build

From the Client directory:

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

Open:

```text
http://localhost:4173
```

The backend CORS configuration supports local development,
local production preview and the original Vercel frontend.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /register | Register a user |
| POST | /login | Authenticate a user |
| GET | / | Server health check |

### Portfolio Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /portfolio | Retrieve user portfolio |
| PUT | /portfolio/update | Update portfolio holdings |

### Watchlist

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /watchlist | Retrieve user watchlist |
| PUT | /watchlist/add | Add cryptocurrency |
| PUT | /watchlist/remove | Remove cryptocurrency |

### Market Data

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /market/coins | Retrieve cryptocurrency prices |
| GET | /market/cache-status | Inspect market cache status |

Example market data request:

```text
http://localhost:3000/market/coins?ids=bitcoin,ethereum
```

### Price Alerts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /price-alerts | Retrieve user alerts |
| POST | /price-alerts | Create an alert |
| PUT | /price-alerts/:id | Update an alert |
| DELETE | /price-alerts/:id | Delete an alert |

### Paper Trading

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /paper-trading/account | Create virtual account |
| GET | /paper-trading/account | Retrieve account |
| GET | /paper-trading/portfolio | Retrieve virtual portfolio |
| POST | /paper-trading/buy | Simulate cryptocurrency purchase |
| POST | /paper-trading/sell | Simulate cryptocurrency sale |
| POST | /paper-trading/reset | Reset virtual account |

### Risk Analysis

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /portfolio/risk-analysis | Generate portfolio risk analysis |

User-specific endpoints require JWT authentication.

## Screenshots

The following screenshots document the original application.
They may not reflect the latest redesigned interfaces.

### Home Page

![Home Page](./images/home.png)

### Login Page

![Login Page](./images/login.png)

### Registration Page

![Sign Up Page](./images/signup.png)

### Dashboard

![Dashboard Overview](./images/dashboard-top.png)

![Dashboard Analytics](./images/dashboard-bottom.png)

### Watchlist

![Watchlist](./images/watchlist.png)

### Dark Mode

![Dark Mode](./images/dark.png)

### Exported PDF Report

![PDF Report](./images/pdf.png)

### Exported CSV Report

![CSV Report](./images/csv.png)

The extended version additionally includes dedicated interfaces
for Custom Price Alerts, Paper Trading and AI-Based Risk Analysis.

## Testing

The application can be evaluated through functional testing
and production build verification.

### Functional Test Scenarios

| Feature | Expected Result |
|---------|-----------------|
| Registration | New user account is created |
| Login | User receives authenticated access |
| Market Explorer | Cryptocurrency prices are displayed |
| Search | Matching cryptocurrencies are displayed |
| Portfolio | Holdings can be added and removed |
| Watchlist | Favourite cryptocurrencies are saved |
| Price Alerts | Alerts can be created and managed |
| Alert Monitoring | Notifications appear when conditions are met |
| Paper Trading Buy | Virtual balance and holdings are updated |
| Paper Trading Sell | Holdings and virtual balance are updated |
| Transaction History | Simulated transactions are recorded |
| Paper Trading Reset | Virtual account returns to initial state |
| Risk Analysis | Risk statistics are generated for holdings |
| Machine Learning | Historical movement regime is classified |
| Currency Conversion | Values use the selected display currency |
| PDF Export | Portfolio PDF report is generated |
| CSV Export | Portfolio CSV report is generated |
| Dark Mode | Application theme changes correctly |

### Production Build Verification

The frontend production build was successfully generated
using Vite 7.0.5.

Build results:

- Modules transformed: 1,650
- Build time: 5.78 seconds
- Build errors: 0

A Node.js dependency deprecation warning and a large JavaScript
bundle warning were reported but did not prevent compilation.

Functional test scenarios should be repeated after changes
to confirm runtime behaviour.

## Limitations

- Market data availability depends on external APIs.
- CoinGecko API rate limits may temporarily interrupt prices.
- Cached market prices may not represent the latest market quote.
- Price alerts are evaluated periodically rather than continuously.
- Alert monitoring requires the backend server to remain operational.
- In-app notifications require an active authenticated frontend.
- Paper Trading does not execute real financial transactions.
- The statistical risk model uses simplified volatility calculations.
- Machine learning insights depend on sufficient historical data.
- Historical market movement classification does not predict
  future cryptocurrency prices.
- The application does not provide professional financial advice.
- The frontend JavaScript bundle could benefit from further
  optimisation.

## Future Enhancements

Potential future improvements include:

- WebSocket-based market data streaming.
- Email and push notifications.
- Additional supported cryptocurrencies.
- More advanced portfolio risk models.
- Historical portfolio performance tracking.
- Automated integration and end-to-end testing.
- Frontend code splitting and bundle optimisation.
- Improved transaction consistency under concurrent requests.
- Cloud-based production deployment.

## Attributions

### Original Project

The original CryptoTrack application was developed during
an internship at Ultimez Technology Pvt Ltd.

### Academic Extensions

The application was subsequently extended as part of an
MSc Computer Science group project at the University of East London.

### External Data Providers

- CoinGecko API:
  https://www.coingecko.com/en/api

- Frankfurter API:
  https://www.frankfurter.dev/

### Disclaimer

CryptoTrack is intended for educational and informational purposes.

All Paper Trading transactions are simulated.

Portfolio risk scores and machine learning insights should not
be interpreted as investment recommendations.

## Contact

Original project contact:

joy.mascarenhas@outlook.com

## Project Status

The extended application includes cryptocurrency portfolio
management, custom price alerts, virtual trading, statistical
risk analysis and unsupervised machine learning.

The project is intended for academic demonstration and evaluation.
