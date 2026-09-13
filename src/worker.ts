import { generateCharacter } from './generator';

self.onmessage = (event: MessageEvent<{ seed: string; supply: number }>) => {
  const { seed, supply } = event.data;
  const characters = []; const fingerprints = new Set<string>(); let rejected = 0; let tokenId = 1;
  while (characters.length < supply && tokenId < supply * 4 + 100) {
    const character = generateCharacter(seed, tokenId);
    if (fingerprints.has(character.fingerprint)) { rejected += 1; tokenId += 1; continue; }
    fingerprints.add(character.fingerprint); characters.push(character); tokenId += 1;
    if (characters.length % Math.max(1, Math.floor(supply / 20)) === 0) self.postMessage({ type: 'progress', generated: characters.length, unique: characters.length, rejected });
  }
  self.postMessage({ type: 'complete', characters, rejected });
};
