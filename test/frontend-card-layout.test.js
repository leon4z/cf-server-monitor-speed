import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import {
  buildLatencyMatrix,
  calcPingJitterMs,
  formatCompactProbeLabel,
  formatLossRingValue,
  getThinLossBarStyle,
  resolveServerStackBadge,
  splitServerDisplayName
} from '../src/frontend/utils/serverCardFormat.js'

test('splitServerDisplayName separates host code from provider/location metadata', () => {
  assert.deepEqual(splitServerDisplayName('us14 · VPS.Taxi · 洛杉矶'), {
    code: 'us14',
    meta: 'VPS.Taxi · 洛杉矶'
  })
  assert.deepEqual(splitServerDisplayName('hk1 · YecaoYun · 香港'), {
    code: 'hk1',
    meta: 'YecaoYun · 香港'
  })
  assert.deepEqual(splitServerDisplayName('standalone-node'), {
    code: 'standalone-node',
    meta: ''
  })
})

test('formatCompactProbeLabel normalizes regional ISP labels and strips stack suffixes', () => {
  assert.equal(formatCompactProbeLabel('上海电信 IPv4'), '电信')
  assert.equal(formatCompactProbeLabel('上海联通 IPv6'), '联通')
  assert.equal(formatCompactProbeLabel('上海移动 IPv6'), '移动')
  assert.equal(formatCompactProbeLabel('Tokyo BGP IPv6'), 'Tokyo BGP')
})

test('calcPingJitterMs computes integer stddev over valid ping points only', () => {
  assert.equal(calcPingJitterMs([{ ping: 135 }, { ping: 135 }, { ping: 135 }]), 0)
  assert.equal(calcPingJitterMs([{ ping: 130 }, { ping: 140 }, { ping: null }]), 5)
  assert.equal(calcPingJitterMs([{ ping: 135 }, { ping: null }]), null)
  assert.equal(calcPingJitterMs([]), null)
})

test('formatLossRingValue formats zero, sub-1%, integer, and missing packet loss cleanly', () => {
  assert.deepEqual(formatLossRingValue(0), { percent: 0, text: '0', isZero: true, hasValue: true })
  assert.deepEqual(formatLossRingValue(0.8), { percent: 0.8, text: '.8', isZero: false, hasValue: true })
  assert.deepEqual(formatLossRingValue(5), { percent: 5, text: '5', isZero: false, hasValue: true })
  assert.deepEqual(formatLossRingValue(83.4), { percent: 83.4, text: '83', isZero: false, hasValue: true })
  assert.deepEqual(formatLossRingValue(null), { percent: null, text: '--', isZero: false, hasValue: false })
})

test('getThinLossBarStyle keeps 0% subtle and highlights loss spikes at full track height', () => {
  assert.deepEqual(getThinLossBarStyle({ loss: 0, lossColor: 'var(--accent-green)' }), {
    height: '55%',
    background: 'var(--accent-green)',
    opacity: 0.28
  })
  assert.deepEqual(getThinLossBarStyle({ loss: 5, lossColor: 'var(--accent-yellow)' }), {
    height: '100%',
    background: 'var(--accent-yellow)',
    opacity: 0.92
  })
  assert.deepEqual(getThinLossBarStyle({ loss: null, lossColor: 'var(--accent-red)' }), {
    height: '55%',
    background: 'var(--accent-red)',
    opacity: 0.48
  })
})

test('resolveServerStackBadge prefers active probe stack over NAT64/unmonitored IP fields', () => {
  // us14: IPv6-only host whose NAT64 egress causes ip_v4='1'
  assert.equal(resolveServerStackBadge({
    showThreeNetDetails: true,
    reportedProbes: [{ key: 'node_1' }, { key: 'node_2' }, { key: 'node_3' }],
    hasPublicIPv4: true,
    hasPublicIPv6: true
  }), 'v6')

  // tw1: IPv4-monitored host with unmonitored v6
  assert.equal(resolveServerStackBadge({
    showThreeNetDetails: true,
    reportedProbes: [{ key: 'ct' }, { key: 'cu' }, { key: 'cm' }],
    hasPublicIPv4: true,
    hasPublicIPv6: true
  }), 'v4')

  // Dual-stack host (even if v4 probes are currently timing out, they remain in reportedProbes)
  assert.equal(resolveServerStackBadge({
    showThreeNetDetails: true,
    reportedProbes: [{ key: 'ct' }, { key: 'node_1' }],
    hasPublicIPv4: true,
    hasPublicIPv6: true
  }), 'dual')

  // Fallback to reported IP flags when probe details are disabled or empty
  assert.equal(resolveServerStackBadge({
    showThreeNetDetails: false,
    reportedProbes: [{ key: 'node_1' }],
    hasPublicIPv4: true,
    hasPublicIPv6: true
  }), 'dual')
  assert.equal(resolveServerStackBadge({
    showThreeNetDetails: true,
    reportedProbes: [],
    hasPublicIPv4: false,
    hasPublicIPv6: true
  }), 'v6')
})

test('buildLatencyMatrix pairs dual-stack routes with shared ISP column and keeps single-stack routes in single mode', () => {
  const dual = buildLatencyMatrix([
    { key: 'ct', label: '上海电信 IPv4' },
    { key: 'cu', label: '上海联通 IPv4' },
    { key: 'cm', label: '上海移动 IPv4' },
    { key: 'node_1', label: '上海电信 IPv6' },
    { key: 'node_2', label: '上海联通 IPv6' },
    { key: 'node_3', label: '上海移动 IPv6' }
  ])
  assert.equal(dual.mode, 'dual')
  assert.equal(dual.sharedLabel, true)
  assert.equal(dual.rows.length, 3)
  assert.deepEqual(dual.rows.map(r => [r.label, r.left.key, r.right.key]), [
    ['电信', 'ct', 'node_1'],
    ['联通', 'cu', 'node_2'],
    ['移动', 'cm', 'node_3']
  ])

  const singleV6 = buildLatencyMatrix([
    { key: 'node_1', label: '上海电信 IPv6' },
    { key: 'node_2', label: '上海联通 IPv6' },
    { key: 'node_3', label: '上海移动 IPv6' }
  ])
  assert.equal(singleV6.mode, 'single')
  assert.equal(singleV6.sharedLabel, true)
  assert.deepEqual(singleV6.rows.map(r => [r.label, r.left.key, r.right]), [
    ['电信', 'node_1', null],
    ['联通', 'node_2', null],
    ['移动', 'node_3', null]
  ])

  const mismatchedCustom = buildLatencyMatrix([
    { key: 'ct', label: '上海电信 IPv4' },
    { key: 'node_1', label: 'Cloudflare IPv6' }
  ])
  assert.equal(mismatchedCustom.mode, 'dual')
  assert.equal(mismatchedCustom.sharedLabel, false)
})

test('useServerCardData exposes jitterMs and trafficWarning without breaking existing fields', async () => {
  const vite = await createServer({
    configFile: false,
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true }
  })
  const originalStorage = globalThis.localStorage
  globalThis.localStorage = { getItem: () => null }
  try {
    const { useServerCardData } = await vite.ssrLoadModule('/src/frontend/composables/useServerCardData.js')
    const now = Date.UTC(2026, 11, 25, 2, 0)
    const G = 1024 ** 3
    const server = {
      ping_node_1: 135,
      loss_node_1: 0,
      ping: [
        { ts: now - 120_000, node_1: 130 },
        { ts: now - 60_000, node_1: 140 }
      ],
      loss: [
        { ts: now - 120_000, node_1: 0 },
        { ts: now - 60_000, node_1: 0 }
      ],
      traffic_limit: 500,
      traffic_calc_type: 'total',
      traffic_alert_percent: 80,
      net_rx_monthly: 210 * G,
      net_tx_monthly: 202 * G
    }
    const card = useServerCardData({
      server,
      sysConfig: { node_1_name: '上海电信 IPv6' }
    })
    const row = card.threeNetDetails.value.find(item => item.key === 'node_1')
    assert.equal(row.jitterMs, 5)
    assert.equal(card.trafficWarning.value?.level, 'warning')
  } finally {
    globalThis.localStorage = originalStorage
    await vite.close()
  }
})
