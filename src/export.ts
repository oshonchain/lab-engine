import { Character, getTraitAttributes } from './generator';

export interface CollectionConfig {
  platform: 'OpenSea' | 'LaunchMyNFT';
  name: string;
  description: string;
  seed: string;
  supply: number;
  resolution: string;
  exportResolution: number;
  platformConfig: PlatformConfig;
}

export interface PlatformConfig {
  namePrefix?: string;
  birthday?: string;
  symbol?: string;
  sellerFeeBasisPoints?: number;
  creatorAddress?: string;
  creatorShare?: number;
  externalUrl?: string;
}

export interface ExportRecord {
  tokenID: number;
  name: string;
  description: string;
  file_name: string;
  external_url: string;
  image: string;
  attributes: Array<{ trait_type: string; value: string | number }>;
}

const openSeaCanonicalTraits = ['Eyes', 'Tier', 'Birthday'];

export interface ExportPackage {
  folderName: string;
  platform: CollectionConfig['platform'];
  records: ExportRecord[];
  csv: string;
  metadataJson: string;
  summaryJson: string;
  metadataFiles: Array<{ path: string; content: string }>;
}

export function validatePlatformConfig(config: CollectionConfig) {
  const errors: string[] = [];
  if (!config.name.trim()) errors.push('Collection Name is required.');
  if (!config.description.trim()) errors.push('Collection Description is required.');
  if (!config.seed.trim()) errors.push('Seed Prefix / Master Seed is required.');
  if (config.platform === 'OpenSea') {
    const platform = config.platformConfig;
    if (!platform.namePrefix?.trim()) errors.push('OpenSea Token Name Prefix is required.');
    if (!platform.externalUrl?.trim()) errors.push('OpenSea External URL is required.');
    if (!platform.birthday?.trim()) errors.push('OpenSea Birthday is required.');
  }
  if (config.platform === 'LaunchMyNFT') {
    const platform = config.platformConfig;
    if (!platform.symbol?.trim()) errors.push('LaunchMyNFT Symbol is required.');
    if (platform.sellerFeeBasisPoints === undefined || !Number.isFinite(platform.sellerFeeBasisPoints)) errors.push('LaunchMyNFT Seller Fee / Royalty is required.');
    if (!platform.creatorAddress?.trim()) errors.push('LaunchMyNFT Creator Address is required.');
    if (platform.creatorShare === undefined || !Number.isFinite(platform.creatorShare)) errors.push('LaunchMyNFT Creator Share is required.');
    if (platform.sellerFeeBasisPoints !== undefined && (platform.sellerFeeBasisPoints < 0 || platform.sellerFeeBasisPoints > 10000)) errors.push('Seller Fee / Royalty must be between 0 and 10000 basis points.');
    if (platform.creatorShare !== undefined && (platform.creatorShare < 0 || platform.creatorShare > 100)) errors.push('Creator Share must be between 0 and 100.');
  }
  if (errors.length) throw new Error(errors.join(' '));
  return true;
}

function tokenExternalUrl(baseUrl: string | undefined, tokenId: number) {
  const base = (baseUrl ?? '').trim().replace(/\/+$/g, '');
  return base ? `${base}/${tokenId}` : '';
}

export function safeFolderName(name: string) {
  const normalized = name.trim().replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return normalized || 'collection';
}

export function recordsForCollection(characters: Character[], config: CollectionConfig): ExportRecord[] {
  return characters.map((character) => {
    const generated = character;
    const namePrefix = config.platform === 'OpenSea' ? config.platformConfig.namePrefix?.trim() || config.name.trim() : config.name.trim();
    const engineAttributes = getTraitAttributes(generated);
    const eyes = `${engineAttributes.find((attribute) => attribute.trait_type === 'Eye Configuration')?.value ?? ''} / ${engineAttributes.find((attribute) => attribute.trait_type === 'Eye Style')?.value ?? ''}`;
    const attributes = config.platform === 'OpenSea'
      ? [
          { trait_type: 'Eyes', value: eyes },
          { trait_type: 'Tier', value: generated.dna.rarity },
          { trait_type: 'Birthday', value: config.platformConfig.birthday ?? '' },
          ...engineAttributes.filter((attribute) => !openSeaCanonicalTraits.includes(attribute.trait_type)),
        ]
      : engineAttributes;
    const base = {
      tokenID: generated.dna.tokenId,
      name: `${namePrefix || 'Collection'} #${generated.dna.tokenId}`,
      description: config.platform === 'LaunchMyNFT' ? `${config.description} Generated and deployed on LaunchMyNFT.` : config.description,
      file_name: `${generated.dna.tokenId}.png`,
      external_url: tokenExternalUrl(config.platformConfig.externalUrl, generated.dna.tokenId),
      image: `images/${generated.dna.tokenId}.png`,
      attributes,
    };
    return base;
  });
}

function csvEscape(value: unknown) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function csvForRecords(records: ExportRecord[], config: CollectionConfig) {
  const generatedTraits = records[0]?.attributes.map((attribute) => attribute.trait_type) ?? [];
  const extraTraits = generatedTraits.filter((trait) => !openSeaCanonicalTraits.includes(trait));
  const traitNames = [...openSeaCanonicalTraits, ...extraTraits];
  const header = ['tokenID', 'name', 'description', 'file_name', 'external_url', ...traitNames.map((trait) => `attributes[${trait}]`)];
  const rows = records.map((record) => [
    record.tokenID, record.name, record.description, record.file_name, record.external_url,
    ...traitNames.map((trait) => record.attributes.find((attribute) => attribute.trait_type === trait)?.value ?? ''),
  ]);
  return [header.join(','), ...rows.map((row) => row.map(csvEscape).join(','))].join('\n');
}

export function summaryForCollection(characters: Character[], config: CollectionConfig, rejected: number) {
  return {
    platform: config.platform,
    collection_name: config.name,
    description: config.description,
    supply: config.supply,
    generated_count: characters.length,
    unique_count: new Set(characters.map((character) => character.fingerprint)).size,
    rejected_count: rejected,
    master_seed: config.seed,
    resolution: config.resolution,
    export_resolution: `${config.exportResolution}x${config.exportResolution}`,
    generation_summary: 'Deterministic worker-generated collection with palette-locked 21x21 source artwork.',
    rarity_summary: Object.fromEntries(['Common', 'Uncommon', 'Rare', 'Very Rare'].map((rarity) => [rarity, characters.filter((character) => character.dna.rarity === rarity).length])),
  };
}

export function buildExportPackage(characters: Character[], config: CollectionConfig, rejected: number): ExportPackage {
  validatePlatformConfig(config);
  const records = recordsForCollection(characters, config);
  const launchRecords = config.platform === 'LaunchMyNFT' ? records.map((record, index) => ({
    name: record.name,
    symbol: config.platformConfig.symbol,
    description: record.description,
    seller_fee_basis_points: config.platformConfig.sellerFeeBasisPoints,
    image: `/${record.file_name}`,
    ...(config.platformConfig.externalUrl ? { external_url: config.platformConfig.externalUrl } : {}),
    attributes: record.attributes.map((attribute) => attribute.trait_type === 'Rarity' ? { ...attribute, trait_type: 'Rarity Rank', value: index + 1, display_type: 'number', max_value: config.supply } : attribute),
    properties: { files: [{ uri: `/${record.file_name}`, type: 'image/png' }], category: 'image', creators: [{ address: config.platformConfig.creatorAddress, share: config.platformConfig.creatorShare }] },
  })) : undefined;
  return {
    folderName: safeFolderName(config.name),
    platform: config.platform,
    records,
    csv: config.platform === 'OpenSea' ? csvForRecords(records, config) : '',
    metadataJson: JSON.stringify(launchRecords ?? records, null, 2),
    summaryJson: JSON.stringify(summaryForCollection(characters, config, rejected), null, 2),
    metadataFiles: launchRecords?.map((record, index) => ({ path: `metadata/${index}.json`, content: JSON.stringify(record, null, 2) })) ?? [],
  };
}

export function validateExportPackage(characters: Character[], config: CollectionConfig, packageData: ExportPackage) {
  const errors: string[] = [];
  const ids = characters.map((character) => character.dna.tokenId);
  const filenames = packageData.records.map((record) => record.file_name);
  if (characters.length !== config.supply) errors.push(`Requested supply ${config.supply} does not match generated count ${characters.length}.`);
  if (new Set(ids).size !== ids.length) errors.push('Token IDs are not unique.');
  if (ids.some((id, index) => id !== index + 1)) errors.push('Token IDs are not sequential from 1.');
  if (new Set(filenames).size !== filenames.length) errors.push('Image filenames are not unique.');
  if (packageData.records.length !== characters.length) errors.push('Metadata count does not match collection size.');
  const lines = packageData.csv.split('\n');
  const expectedHeaderPrefix = 'tokenID,name,description,file_name,external_url,attributes[Eyes],attributes[Tier],attributes[Birthday]';
  if (config.platform === 'OpenSea' && !lines[0].startsWith(expectedHeaderPrefix)) errors.push('CSV header does not preserve the required OpenSea template prefix.');
  if (config.platform === 'OpenSea' && lines.length - 1 !== characters.length) errors.push('CSV row count does not match collection size.');
  packageData.records.forEach((record, index) => {
    if (record.tokenID !== ids[index] || record.file_name !== `${record.tokenID}.png`) errors.push(`Metadata mapping is invalid for token ${record.tokenID}.`);
    if (record.image !== `images/${record.file_name}`) errors.push(`Image reference is invalid for token ${record.tokenID}.`);
    if (config.platform === 'OpenSea' && (!record.name || !record.description || !record.external_url)) errors.push(`OpenSea metadata is incomplete for token ${record.tokenID}.`);
    if (config.platform === 'OpenSea' && openSeaCanonicalTraits.some((trait) => !record.attributes.find((attribute) => attribute.trait_type === trait)?.value)) errors.push(`OpenSea canonical attributes are incomplete for token ${record.tokenID}.`);
  });
  try { JSON.parse(packageData.metadataJson); } catch { errors.push('metadata.json is invalid JSON.'); }
  try { JSON.parse(packageData.summaryJson); } catch { errors.push('summary.json is invalid JSON.'); }
  if (config.platform === 'LaunchMyNFT') {
    const launchMetadata = JSON.parse(packageData.metadataJson) as Array<{ symbol?: string; seller_fee_basis_points?: number; properties?: { creators?: Array<{ address?: string; share?: number }> } }>;
    if (!Array.isArray(launchMetadata) || launchMetadata.length !== characters.length) errors.push('LaunchMyNFT metadata count does not match collection size.');
    launchMetadata.forEach((record) => {
      if (record.symbol !== config.platformConfig.symbol) errors.push('LaunchMyNFT symbol does not match configuration.');
      if (record.seller_fee_basis_points !== config.platformConfig.sellerFeeBasisPoints) errors.push('LaunchMyNFT seller fee does not match configuration.');
      if (record.properties?.creators?.[0]?.address !== config.platformConfig.creatorAddress || record.properties?.creators?.[0]?.share !== config.platformConfig.creatorShare) errors.push('LaunchMyNFT creator configuration does not match.');
    });
  }
  if (errors.length) throw new Error(errors.join(' '));
  return true;
}
