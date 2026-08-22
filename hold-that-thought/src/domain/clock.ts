// Injectable clock so scheduled-reveal logic is testable with a fake time source.
export interface Clock {
  now(): number;
}

export const systemClock: Clock = {
  now: () => Date.now(),
};
