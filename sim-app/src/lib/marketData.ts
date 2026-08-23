/**
 * Pluggable market-data provider for the balance simulator.
 *
 * This is a TEST/CALIBRATION tool, not the production game economy. Feeding
 * real financial data into the actual deployed game (CONCEPT.md §2.5) needs
 * a legal review first -- that constraint does not apply here, since nothing
 * this returns ever touches a real trader's balance or a real payout, only
 * the simulator's own synthetic run.
 *
 * Swap `mockProvider` for a real implementation (e.g. hitting a real
 * Robinhood Crypto API endpoint, or whatever specific data source is
 * eventually chosen) without changing any caller -- the interface is the
 * pluggable boundary.
 */

export interface MarketConditions {
  /** Synthetic volatility multiplier applied to raid success variance, 1.0 = baseline */
  volatility: number;
  /** Synthetic trend multiplier applied to passive Capital growth, 1.0 = baseline */
  trend: number;
}

export interface MarketDataProvider {
  getConditions(): Promise<MarketConditions>;
}

class MockMarketDataProvider implements MarketDataProvider {
  async getConditions(): Promise<MarketConditions> {
    return { volatility: 1.0, trend: 1.0 };
  }
}

// TODO: replace with a real provider once the specific Robinhood API/endpoint
// and its purpose here are decided. Keep the interface above unchanged so
// swapping this out doesn't touch simulation.ts or the API route.
export const marketDataProvider: MarketDataProvider = new MockMarketDataProvider();
