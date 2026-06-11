const ADJECTIVES = [
  'fierce', 'cunning', 'brave', 'swift', 'mighty', 'sly', 'noble', 'wild',
  'clever', 'bold', 'silent', 'proud', 'gentle', 'fierce', 'loyal', 'keen',
  'sharp', 'steady', 'fearless', 'stealthy', 'vivid', 'grand', 'alert', 'daring',
  'eager', 'fierce', 'gracious', 'happy', 'jolly', 'kind', 'lively', 'merry',
  'nice', 'plucky', 'quick', 'ready', 'super', 'tough', 'upbeat', 'valiant',
  'witty', 'zesty', 'agile', 'bright', 'calm', 'elegant', 'fancy', 'glorious',
  'heroic', 'icy', 'jumpy', 'magic', 'nifty', 'orange', 'playful', 'quirky',
  'royal', 'sunny', 'tiny', 'unique', 'vast', 'warm', 'young', 'zealous',
];

const ANIMALS = [
  'lion', 'fox', 'eagle', 'wolf', 'bear', 'tiger', 'hawk', 'shark',
  'dragon', 'panther', 'falcon', 'cobra', 'buffalo', 'cheetah', 'jaguar',
  'rhino', 'hippo', 'moose', 'elk', 'stag', 'ram', 'goat', 'camel',
  'llama', 'panda', 'koala', 'sloth', 'lemur', 'otter', 'seal', 'walrus',
  'orca', 'whale', 'dolphin', 'raven', 'crow', 'owl', 'bat', 'rat',
  'toad', 'newt', 'salamander', 'gecko', 'iguana', 'chameleon', 'vulture',
  'condor', 'crane', 'heron', 'stork', 'swan', 'goose', 'duck', 'frog',
  'crab', 'lobster', 'shrimp', 'snail', 'worm', 'beetle', 'wasp', 'hornet',
];

export function generateAnimalName(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  return `${adj}-${animal}`;
}
