const V4_PROBE_KEYS = new Set(['ct', 'cu', 'cm', 'bd'])
const V6_PROBE_KEYS = new Set(['node_1', 'node_2', 'node_3', 'node_4'])

export function splitServerDisplayName(name) {
  const raw = String(name || '').trim()
  if (!raw) return { code: '', meta: '' }
  const dotIndex = raw.indexOf('·')
  if (dotIndex === -1) return { code: raw, meta: '' }
  const code = raw.slice(0, dotIndex).trim()
  const meta = raw.slice(dotIndex + 1).trim()
  return code ? { code, meta } : { code: raw, meta: '' }
}

export function formatCompactProbeLabel(label) {
  const raw = String(label || '').trim()
  if (!raw) return ''
  if (raw.includes('电信')) return '电信'
  if (raw.includes('联通')) return '联通'
  if (raw.includes('移动')) return '移动'
  const cleaned = raw.replace(/\s*(?:IPv[46]|v[46])$/i, '').trim()
  return cleaned || raw
}

export function calcPingJitterMs(points) {
  if (!Array.isArray(points) || points.length < 2) return null
  const values = []
  for (const point of points) {
    const ping = point?.ping
    if (typeof ping === 'number' && Number.isFinite(ping) && ping >= 0) {
      values.push(ping)
    }
  }
  if (values.length < 2) return null
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length
  return Math.round(Math.sqrt(variance))
}

export function formatLossRingValue(loss) {
  if (loss === null || loss === undefined || loss === false || !Number.isFinite(Number(loss))) {
    return { percent: null, text: '--', isZero: false, hasValue: false }
  }
  const pct = Math.max(0, Math.min(100, Number(loss)))
  if (pct <= 0) {
    return { percent: 0, text: '0', isZero: true, hasValue: true }
  }
  if (pct < 1) {
    return { percent: pct, text: pct.toFixed(1).replace(/^0/, ''), isZero: false, hasValue: true }
  }
  return { percent: pct, text: String(Math.min(100, Math.round(pct))), isZero: false, hasValue: true }
}

export function getThinLossBarStyle(point) {
  const loss = point?.loss
  const hasLoss = typeof loss === 'number' && Number.isFinite(loss)
  if (!hasLoss) {
    return {
      height: '55%',
      background: point?.lossColor || 'var(--accent-red)',
      opacity: 0.48
    }
  }
  const isZero = loss <= 0
  return {
    height: isZero ? '55%' : '100%',
    background: point?.lossColor || 'var(--accent-green)',
    opacity: isZero ? 0.28 : 0.92
  }
}

export function resolveServerStackBadge({
  showThreeNetDetails = true,
  reportedProbes = [],
  hasPublicIPv4 = false,
  hasPublicIPv6 = false
} = {}) {
  if (showThreeNetDetails && Array.isArray(reportedProbes) && reportedProbes.length > 0) {
    const hasV4Probe = reportedProbes.some(item => V4_PROBE_KEYS.has(item?.key))
    const hasV6Probe = reportedProbes.some(item => V6_PROBE_KEYS.has(item?.key))
    if (hasV4Probe && hasV6Probe) return 'dual'
    if (hasV4Probe) return 'v4'
    if (hasV6Probe) return 'v6'
  }
  if (hasPublicIPv4 && hasPublicIPv6) return 'dual'
  if (hasPublicIPv4) return 'v4'
  if (hasPublicIPv6) return 'v6'
  return ''
}

export function buildLatencyMatrix(rows) {
  const list = Array.isArray(rows) ? rows.filter(Boolean) : []
  const v4Rows = list.filter(row => V4_PROBE_KEYS.has(row.key))
  const v6Rows = list.filter(row => V6_PROBE_KEYS.has(row.key))

  if (v4Rows.length > 0 && v6Rows.length > 0) {
    const rowCount = Math.max(v4Rows.length, v6Rows.length)
    const paired = Array.from({ length: rowCount }, (_, index) => {
      const left = v4Rows[index] ?? null
      const right = v6Rows[index] ?? null
      const leftLabel = left ? formatCompactProbeLabel(left.label) : ''
      const rightLabel = right ? formatCompactProbeLabel(right.label) : ''
      return {
        key: `${left?.key || 'none'}-${right?.key || 'none'}`,
        label: leftLabel || rightLabel,
        leftLabel,
        rightLabel,
        left,
        right
      }
    })
    const sharedLabel = paired.every(item => (
      !item.left || !item.right || item.leftLabel === item.rightLabel
    ))
    return {
      mode: 'dual',
      sharedLabel,
      rows: paired
    }
  }

  return {
    mode: 'single',
    sharedLabel: true,
    rows: list.map(row => {
      const compactLabel = formatCompactProbeLabel(row.label)
      return {
        key: row.key,
        label: compactLabel,
        leftLabel: compactLabel,
        rightLabel: compactLabel,
        left: row,
        right: null
      }
    })
  }
}
