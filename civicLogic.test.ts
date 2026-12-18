import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStakeToPortfolioAndAsset,
  assetInfo,
  calculateAdShareReward,
  computePortfolioTotals,
  countryFromEmail,
  detectEnvironment,
  freshPortfolio,
  itemMatchesCountry,
  resolveUserCountry,
  settleBallotItem,
  validateNewHeir,
  validateRegistrationInput,
  validateStakeAmount,
} from './civicLogic';
import { createInitialAssets, createInitialBallots, createInitialCountries } from '../data/seedData';

test('detectEnvironment separates Mainnet (0989), Hackathon Testnet, and Demo fallback', () => {
  assert.equal(detectEnvironment('apppiciviclegacy0989.pinet.com', '/', 'Mozilla/5.0'), 'MAINNET');
  assert.equal(detectEnvironment('piciviclegacy0989.pinet.com', '/', 'Mozilla/5.0'), 'MAINNET');
  assert.equal(detectEnvironment('dusengimana.github.io', '/', 'Mozilla/5.0'), 'MAINNET');
  assert.equal(detectEnvironment('dusengimana-github-io.onrender.com', '/', 'Mozilla/5.0'), 'MAINNET');
  assert.equal(detectEnvironment('example.com', '/', 'Mozilla/5.0 PiBrowser/1.0'), 'MAINNET');
  assert.equal(
    detectEnvironment('dusengimana.github.io', '/', 'Mozilla/5.0 PiBrowser/1.0', '?network=testnet'),
    'TESTNET'
  );
  assert.equal(detectEnvironment('sandbox.minepi.com', '/', 'Mozilla/5.0'), 'TESTNET');
  assert.equal(detectEnvironment('apppiciviclegacy0989.testnet.pinet.com', '/', 'Mozilla/5.0'), 'TESTNET');
  assert.equal(detectEnvironment('localhost', '/', 'Mozilla/5.0', '?sandbox=true'), 'TESTNET');
  assert.equal(detectEnvironment('localhost', '/', 'Mozilla/5.0'), 'DEMO');
});

test('resolveUserCountry and countryFromEmail detect country from KYC, email, username, and locale', () => {
  const countries = createInitialCountries();
  assert.equal(countryFromEmail('amina@kilimo.tz'), 'Tanzania');
  assert.equal(countryFromEmail('otieno@nairobi.ke'), 'Kenya');
  assert.equal(countryFromEmail('duseismael_demo@picivic.demo'), null);

  assert.equal(
    resolveUserCountry({ uid: '1', username: 'amina', email: 'amina@kilimo.tz' }, countries, 'UTC', 'en-US'),
    'Tanzania'
  );
  assert.equal(
    resolveUserCountry({ uid: '2', username: 'pioneer', kycCountry: 'Kenya' }, countries, 'Africa/Kigali', 'rw-RW'),
    'Kenya'
  );
  assert.equal(
    resolveUserCountry({ uid: '3', username: 'duseismael_demo', demo: true }, countries, 'UTC', 'en-US'),
    'Rwanda'
  );
  assert.equal(
    resolveUserCountry(null, countries, 'Africa/Nairobi', 'en-US'),
    'Kenya'
  );
});

test('validateRegistrationInput enforces 25% anti-monopoly cap, explanation, and sane bounds', () => {
  const valid = validateRegistrationInput({
    country: 'Uganda',
    ministry: 'Ministry of Energy',
    treasuryWallet: 'GUGANDATREASURYPICIVIC999999KYB',
    title: 'Solar Cold Chain',
    description: 'Clean agricultural cold-storage powered by decentralized solar arrays.',
    docReference: 'MOE-2026-FS-01',
    adTitle: 'Cool harvests',
    adText: 'Support farmers',
    target: 400,
    minStake: 5,
    maxCap: 100,
    apy: 10,
    pool: 5,
    voteDays: 7,
  });
  assert.equal(valid, null);

  const missingDesc = validateRegistrationInput({
    country: 'Uganda',
    ministry: 'Ministry of Energy',
    title: 'Solar Cold Chain',
    description: 'Short',
    adTitle: 'Cool harvests',
    adText: '',
    target: 400,
    minStake: 5,
    maxCap: 100,
    apy: 10,
    pool: 5,
    voteDays: 7,
  });
  assert.match(missingDesc || '', /explanation/i);

  const monopoly = validateRegistrationInput({
    country: 'Uganda',
    ministry: 'Ministry of Energy',
    title: 'Solar Cold Chain',
    description: 'Clean agricultural cold-storage powered by decentralized solar arrays.',
    adTitle: 'Cool harvests',
    adText: '',
    target: 400,
    minStake: 5,
    maxCap: 101,
    apy: 10,
    pool: 5,
    voteDays: 7,
  });
  assert.match(monopoly || '', /25%/);
});

test('validateStakeAmount and applyStakeToPortfolioAndAsset enforce cap and 100% hard-lock', () => {
  const assets = createInitialAssets();
  const asset = assets.find((a) => a.id === 'a1')!; // target 500, raised 385.5, min 5, maxCap 50
  const portfolio = freshPortfolio('DEMO');

  const tooLow = validateStakeAmount(asset, portfolio, '2', 'DEMO');
  assert.equal(tooLow.ok, false);

  const tooHigh = validateStakeAmount(asset, portfolio, '60', 'DEMO');
  assert.equal(tooHigh.ok, false);

  const ok = validateStakeAmount(asset, portfolio, '50', 'DEMO');
  assert.equal(ok.ok, true);

  // Fill remaining 114.5 via two citizens / steps to verify 100% hard lock
  asset.raised = 480;
  const info = assetInfo(asset, portfolio);
  assert.equal(info.remaining, 20);
  assert.equal(info.maxAllowed, 20);

  const funded = applyStakeToPortfolioAndAsset(asset, portfolio, { demo: portfolio }, 20, true, '2026-12-18');
  assert.equal(funded, true);
  assert.equal(asset.status, 'OPERATIONAL');
  assert.equal(asset.raised, 500);

  const afterLock = validateStakeAmount(asset, portfolio, '5', 'DEMO');
  assert.equal(afterLock.ok, false);
  assert.match(afterLock.error || '', /100%/);
});

test('settleBallotItem moves Citizen majority projects with their Daily Ad into open funding', () => {
  const ballots = createInitialBallots(1000000);
  const assets = createInitialAssets();
  const b1 = ballots.find((b) => b.id === 'b1')!; // citizenVotes 1380 > stateVotes 119

  const beforeEnd = settleBallotItem(b1, assets, false, 1000000);
  assert.equal(beforeEnd, null);

  const forced = settleBallotItem(b1, assets, true, 1000000);
  assert.equal(forced, 'CITIZEN_APPROVED');
  assert.equal(b1.status, 'CITIZEN_APPROVED');
  const created = assets.find((a) => a.ballotId === b1.id);
  assert.ok(created);
  assert.equal(created.status, 'FUNDING');
  assert.equal(created.ad.title, b1.ad?.title);
});

test('validateNewHeir keeps total household inheritance at or below 100% including legacy gifts', () => {
  const existing = [{ id: 'h1', name: 'Keza', rel: 'Spouse' as const, qual: 'ICT', share: 60 }];
  assert.equal(validateNewHeir('Jean', 'Technician', 40, existing), null);
  const over = validateNewHeir('Aline', 'Civil Eng', 45, existing);
  assert.match(over || '', /100%/);
});

test('computePortfolioTotals and calculateAdShareReward return accurate numbers', () => {
  const assets = createInitialAssets();
  const portfolio = freshPortfolio('DEMO'); // 15 Pi staked in a3 (14.2% APY operational)
  const totals = computePortfolioTotals(portfolio, assets);
  assert.equal(totals.principal, 15);
  assert.equal(totals.operational, 1);
  assert.ok(totals.daily > 0.0058 && totals.daily < 0.0059);
  assert.equal(calculateAdShareReward(12, 24), 0.5);
});

test('escrowed ad bonuses remain locked while funding and unlock automatically at 100% funded', () => {
  const assets = createInitialAssets();
  const asset = assets.find((a) => a.id === 'a1')!; // Rwanda Nyamagabe Solar
  asset.raised = 490;
  const portfolio = freshPortfolio('DEMO');
  portfolio.withdrawableYield = 0;
  portfolio.lockedAdBonuses = { [asset.id]: 1.25 };

  const totalsBefore = computePortfolioTotals(portfolio, assets);
  assert.equal(totalsBefore.escrowedAd, 1.25);

  const funded = applyStakeToPortfolioAndAsset(asset, portfolio, { demo: portfolio }, 10, true, '2026-12-18');
  assert.equal(funded, true);
  assert.equal(portfolio.withdrawableYield, 1.25);
  assert.equal(portfolio.lockedAdBonuses[asset.id], undefined);
  assert.ok(portfolio.txs.some((t) => t.act.includes('Ad Escrow Unlocked')));
});

test('itemMatchesCountry handles ALL global filter, United States, and shared cross-border corridors', () => {
  const ballots = createInitialBallots(1000000);
  const rail = ballots.find((b) => b.id === 'b_rail')!;
  const us = ballots.find((b) => b.id === 'b_us1')!;
  assert.equal(itemMatchesCountry(rail, 'Rwanda'), true);
  assert.equal(itemMatchesCountry(rail, 'Kenya'), true);
  assert.equal(itemMatchesCountry(rail, 'Uganda'), true);
  assert.equal(itemMatchesCountry(rail, 'Tanzania'), false);
  assert.equal(itemMatchesCountry(us, 'ALL'), true);
  assert.equal(itemMatchesCountry(us, 'United States'), true);
});

test('applyStakeToPortfolioAndAsset emits TESTNET ledger events when staking in Testnet mode', () => {
  const assets = createInitialAssets();
  const asset = assets.find((a) => a.id === 'a1')!;
  asset.raised = 490;
  const portfolio = freshPortfolio('TESTNET');
  portfolio.lockedAdBonuses = { [asset.id]: 0.75 };

  const funded = applyStakeToPortfolioAndAsset(asset, portfolio, { pi_test: portfolio }, 10, 'TESTNET', '2026-12-18');
  assert.equal(funded, true);
  assert.equal(portfolio.txs.length, 1);
  assert.equal(portfolio.txs[0].env, 'TESTNET');
  assert.match(portfolio.txs[0].st, /Testnet/i);
});

