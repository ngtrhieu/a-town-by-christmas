// The hints, by how many builds there are.
import type { Hints } from '../../shared/edition.ts';

export const HINTS: Hints = {
  0: 'Tap the snow to build.',
  1: 'Five things to build with, and nobody has tried all of it. Go on.',
  3: ({ peaks, river }) =>
    peaks.length
      ? `The mountain ${river ? 'and the river turn' : 'turns'} everything into something else.`
      : river
        ? 'The river turns everything into something else.'
        : 'Level ground from side to side. Plenty of room for a railway.',
  5: ({ peaks }) => `A loop of track brings a train. So does track from edge to ${peaks.length ? 'mountain' : 'edge'}.`,
  8: 'Pinch or scroll to lean in. You can hear them.',
  11: 'Tap your material again to empty your hand, then touch things.',
  15: 'The binder on the table has a riddle for every stamp.',
  20: 'Want your own name for the town? Tap the plate on the stand.',
  14: 'Put two lamps side by side, and the second becomes something to go with the first. Most wonders do the same.',
  26: 'Neighbours matter too. The busier the town, the more they get up to.',
  34: 'One week left.',
  44: 'Two days left.',
  46: 'Christmas Eve. Two more. Make them good ones.',
};
