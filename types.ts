export enum CoinSide {
  HEADS = 'HEADS',
  TAILS = 'TAILS',
}

export interface GameScore {
  wins: number;
  losses: number;
  streak: number;
}

export interface GameState {
  isFlipping: boolean;
  selectedSide: CoinSide | null;
  result: CoinSide | null;
  message: string;
}
