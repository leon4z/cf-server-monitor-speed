<template>
  <div v-if="showThreeNetDetails && hasThreeNetDetails" :class="['three-net-tray', { 'three-net-panel-ring': variant === 'ring' }]">
    <!-- Desktop / standard card width -->
    <div :class="['three-net-matrix', matrix.sharedLabel ? 'three-net-matrix-shared' : 'three-net-matrix-split']">
      <template v-for="row in matrix.rows" :key="row.key">
        <div v-if="matrix.sharedLabel" class="three-net-isp">{{ row.label }}</div>

        <!-- Left column: Dual IPv4 (dual-track ping + loss) or Single-stack Ping -->
        <div :class="['three-net-cell', 'three-net-cell-left', { 'three-net-cell-v4': matrix.mode === 'dual' }]">
          <template v-if="row.left">
            <span v-if="!matrix.sharedLabel" class="three-net-isp-inline">{{ row.leftLabel }}</span>
            <strong class="three-net-ms" :style="{ color: getPingColor(row.left.latestPing) }">{{ formatPingValue(row.left.latestPing) }}</strong>
            <div v-if="matrix.mode === 'dual'" class="three-net-dual-tracks">
              <div class="three-net-spark three-net-spark-ping">
                <span
                  v-for="(point, index) in row.left.points"
                  :key="'p-' + index"
                  class="three-net-bucket"
                  :data-tooltip="point.pingTooltip"
                >
                  <span class="three-net-bucket-fill" :style="{ height: point.pingHeight + '%', background: point.pingColor, opacity: point.pingOpacity }"></span>
                </span>
              </div>
              <div class="three-net-spark three-net-spark-loss">
                <span
                  v-for="(point, index) in row.left.points"
                  :key="'l-' + index"
                  class="three-net-bucket"
                  :data-tooltip="point.lossTooltip"
                >
                  <span class="three-net-bucket-fill" :style="getThinLossBarStyle(point)"></span>
                </span>
              </div>
            </div>
            <div v-else class="three-net-spark">
              <span
                v-for="(point, index) in row.left.points"
                :key="index"
                class="three-net-bucket"
                :data-tooltip="point.pingTooltip"
              >
                <span class="three-net-bucket-fill" :style="{ height: point.pingHeight + '%', background: point.pingColor, opacity: point.pingOpacity }"></span>
              </span>
            </div>
            <span
              v-if="matrix.mode === 'dual'"
              class="three-net-loss-ring three-net-tooltip-right"
              :data-tooltip="formatLossRingTooltip(row.left.averageLoss)"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" :aria-label="formatLossRingTooltip(row.left.averageLoss)">
                <circle cx="12" cy="12" r="9.4" fill="none" stroke="var(--cfsm-track-bg)" stroke-width="2" />
                <circle
                  v-if="ringInfo(row.left.averageLoss).hasValue"
                  cx="12"
                  cy="12"
                  r="9.4"
                  fill="none"
                  :stroke="ringInfo(row.left.averageLoss).stroke"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="ringInfo(row.left.averageLoss).dashArray"
                  :opacity="ringInfo(row.left.averageLoss).arcOpacity"
                  transform="rotate(-90 12 12)"
                />
                <text
                  x="12"
                  y="12.35"
                  text-anchor="middle"
                  dominant-baseline="central"
                  :fill="ringInfo(row.left.averageLoss).textColor"
                  :font-size="ringInfo(row.left.averageLoss).fontSize"
                  :font-weight="ringInfo(row.left.averageLoss).fontWeight"
                  class="three-net-ring-text"
                >{{ ringInfo(row.left.averageLoss).text }}</text>
              </svg>
            </span>
          </template>
        </div>

        <!-- Right column: Dual IPv6 (dual-track ping + loss) or Single-stack Jitter + Loss -->
        <div :class="['three-net-cell', 'three-net-cell-right', { 'three-net-cell-v6': matrix.mode === 'dual' }]">
          <template v-if="matrix.mode === 'dual' && row.right">
            <span v-if="!matrix.sharedLabel" class="three-net-isp-inline">{{ row.rightLabel }}</span>
            <strong class="three-net-ms" :style="{ color: getPingColor(row.right.latestPing) }">{{ formatPingValue(row.right.latestPing) }}</strong>
            <div class="three-net-dual-tracks">
              <div class="three-net-spark three-net-spark-ping">
                <span
                  v-for="(point, index) in row.right.points"
                  :key="'p-' + index"
                  class="three-net-bucket"
                  :data-tooltip="point.pingTooltip"
                >
                  <span class="three-net-bucket-fill" :style="{ height: point.pingHeight + '%', background: point.pingColor, opacity: point.pingOpacity }"></span>
                </span>
              </div>
              <div class="three-net-spark three-net-spark-loss">
                <span
                  v-for="(point, index) in row.right.points"
                  :key="'l-' + index"
                  class="three-net-bucket"
                  :data-tooltip="point.lossTooltip"
                >
                  <span class="three-net-bucket-fill" :style="getThinLossBarStyle(point)"></span>
                </span>
              </div>
            </div>
            <span
              class="three-net-loss-ring three-net-tooltip-right"
              :data-tooltip="formatLossRingTooltip(row.right.averageLoss)"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" :aria-label="formatLossRingTooltip(row.right.averageLoss)">
                <circle cx="12" cy="12" r="9.4" fill="none" stroke="var(--cfsm-track-bg)" stroke-width="2" />
                <circle
                  v-if="ringInfo(row.right.averageLoss).hasValue"
                  cx="12"
                  cy="12"
                  r="9.4"
                  fill="none"
                  :stroke="ringInfo(row.right.averageLoss).stroke"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="ringInfo(row.right.averageLoss).dashArray"
                  :opacity="ringInfo(row.right.averageLoss).arcOpacity"
                  transform="rotate(-90 12 12)"
                />
                <text
                  x="12"
                  y="12.35"
                  text-anchor="middle"
                  dominant-baseline="central"
                  :fill="ringInfo(row.right.averageLoss).textColor"
                  :font-size="ringInfo(row.right.averageLoss).fontSize"
                  :font-weight="ringInfo(row.right.averageLoss).fontWeight"
                  class="three-net-ring-text"
                >{{ ringInfo(row.right.averageLoss).text }}</text>
              </svg>
            </span>
          </template>
          <template v-else-if="matrix.mode === 'single' && row.left">
            <span
              class="three-net-jitter"
              :style="{ color: getJitterColor(row.left.jitterMs) }"
              :data-tooltip="formatJitterTooltip(row.left.jitterMs)"
            >{{ formatJitterText(row.left.jitterMs) }}</span>
            <div class="three-net-spark">
              <span
                v-for="(point, index) in row.left.points"
                :key="index"
                class="three-net-bucket"
                :data-tooltip="point.lossTooltip"
              >
                <span class="three-net-bucket-fill" :style="{ height: point.lossHeight + '%', background: point.lossColor, opacity: point.lossOpacity }"></span>
              </span>
            </div>
            <span
              class="three-net-loss-ring three-net-tooltip-right"
              :data-tooltip="formatLossRingTooltip(row.left.averageLoss)"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" :aria-label="formatLossRingTooltip(row.left.averageLoss)">
                <circle cx="12" cy="12" r="9.4" fill="none" stroke="var(--cfsm-track-bg)" stroke-width="2" />
                <circle
                  v-if="ringInfo(row.left.averageLoss).hasValue"
                  cx="12"
                  cy="12"
                  r="9.4"
                  fill="none"
                  :stroke="ringInfo(row.left.averageLoss).stroke"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="ringInfo(row.left.averageLoss).dashArray"
                  :opacity="ringInfo(row.left.averageLoss).arcOpacity"
                  transform="rotate(-90 12 12)"
                />
                <text
                  x="12"
                  y="12.35"
                  text-anchor="middle"
                  dominant-baseline="central"
                  :fill="ringInfo(row.left.averageLoss).textColor"
                  :font-size="ringInfo(row.left.averageLoss).fontSize"
                  :font-weight="ringInfo(row.left.averageLoss).fontWeight"
                  class="three-net-ring-text"
                >{{ ringInfo(row.left.averageLoss).text }}</text>
              </svg>
            </span>
          </template>
        </div>
      </template>
    </div>

    <!-- Narrow container fallback (stacked mobile layout) -->
    <div class="three-net-mobile">
      <div class="three-net-mobile-section">
        <div v-for="row in matrix.rows" :key="'m-l-' + row.key" class="three-net-mobile-row">
          <template v-if="row.left">
            <span class="three-net-isp-inline">{{ row.leftLabel }}</span>
            <strong class="three-net-ms" :style="{ color: getPingColor(row.left.latestPing) }">{{ formatPingValue(row.left.latestPing) }}</strong>
            <div v-if="matrix.mode === 'dual'" class="three-net-dual-tracks three-net-dual-tracks-fluid">
              <div class="three-net-spark three-net-spark-fluid three-net-spark-ping">
                <span
                  v-for="(point, index) in row.left.points"
                  :key="'mp-' + index"
                  class="three-net-bucket"
                >
                  <span class="three-net-bucket-fill" :style="{ height: point.pingHeight + '%', background: point.pingColor, opacity: point.pingOpacity }"></span>
                </span>
              </div>
              <div class="three-net-spark three-net-spark-fluid three-net-spark-loss">
                <span
                  v-for="(point, index) in row.left.points"
                  :key="'ml-' + index"
                  class="three-net-bucket"
                >
                  <span class="three-net-bucket-fill" :style="getThinLossBarStyle(point)"></span>
                </span>
              </div>
            </div>
            <div v-else class="three-net-spark three-net-spark-fluid">
              <span
                v-for="(point, index) in row.left.points"
                :key="index"
                class="three-net-bucket"
              >
                <span class="three-net-bucket-fill" :style="{ height: point.pingHeight + '%', background: point.pingColor, opacity: point.pingOpacity }"></span>
              </span>
            </div>
            <span v-if="matrix.mode === 'dual'" class="three-net-loss-ring">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9.4" fill="none" stroke="var(--cfsm-track-bg)" stroke-width="2" />
                <circle
                  v-if="ringInfo(row.left.averageLoss).hasValue"
                  cx="12"
                  cy="12"
                  r="9.4"
                  fill="none"
                  :stroke="ringInfo(row.left.averageLoss).stroke"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="ringInfo(row.left.averageLoss).dashArray"
                  :opacity="ringInfo(row.left.averageLoss).arcOpacity"
                  transform="rotate(-90 12 12)"
                />
                <text
                  x="12"
                  y="12.35"
                  text-anchor="middle"
                  dominant-baseline="central"
                  :fill="ringInfo(row.left.averageLoss).textColor"
                  :font-size="ringInfo(row.left.averageLoss).fontSize"
                  :font-weight="ringInfo(row.left.averageLoss).fontWeight"
                  class="three-net-ring-text"
                >{{ ringInfo(row.left.averageLoss).text }}</text>
              </svg>
            </span>
          </template>
        </div>
      </div>

      <div class="three-net-mobile-section three-net-mobile-section-second">
        <div v-for="row in matrix.rows" :key="'m-r-' + row.key" class="three-net-mobile-row">
          <template v-if="matrix.mode === 'dual' && row.right">
            <span class="three-net-isp-inline">{{ row.rightLabel }}</span>
            <strong class="three-net-ms" :style="{ color: getPingColor(row.right.latestPing) }">{{ formatPingValue(row.right.latestPing) }}</strong>
            <div class="three-net-dual-tracks three-net-dual-tracks-fluid">
              <div class="three-net-spark three-net-spark-fluid three-net-spark-ping">
                <span
                  v-for="(point, index) in row.right.points"
                  :key="'mrp-' + index"
                  class="three-net-bucket"
                >
                  <span class="three-net-bucket-fill" :style="{ height: point.pingHeight + '%', background: point.pingColor, opacity: point.pingOpacity }"></span>
                </span>
              </div>
              <div class="three-net-spark three-net-spark-fluid three-net-spark-loss">
                <span
                  v-for="(point, index) in row.right.points"
                  :key="'mrl-' + index"
                  class="three-net-bucket"
                >
                  <span class="three-net-bucket-fill" :style="getThinLossBarStyle(point)"></span>
                </span>
              </div>
            </div>
            <span class="three-net-loss-ring">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9.4" fill="none" stroke="var(--cfsm-track-bg)" stroke-width="2" />
                <circle
                  v-if="ringInfo(row.right.averageLoss).hasValue"
                  cx="12"
                  cy="12"
                  r="9.4"
                  fill="none"
                  :stroke="ringInfo(row.right.averageLoss).stroke"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="ringInfo(row.right.averageLoss).dashArray"
                  :opacity="ringInfo(row.right.averageLoss).arcOpacity"
                  transform="rotate(-90 12 12)"
                />
                <text
                  x="12"
                  y="12.35"
                  text-anchor="middle"
                  dominant-baseline="central"
                  :fill="ringInfo(row.right.averageLoss).textColor"
                  :font-size="ringInfo(row.right.averageLoss).fontSize"
                  :font-weight="ringInfo(row.right.averageLoss).fontWeight"
                  class="three-net-ring-text"
                >{{ ringInfo(row.right.averageLoss).text }}</text>
              </svg>
            </span>
          </template>
          <template v-else-if="matrix.mode === 'single' && row.left">
            <span class="three-net-isp-inline">{{ row.leftLabel }}</span>
            <span class="three-net-jitter" :style="{ color: getJitterColor(row.left.jitterMs) }">{{ formatJitterText(row.left.jitterMs) }}</span>
            <div class="three-net-spark three-net-spark-fluid">
              <span
                v-for="(point, index) in row.left.points"
                :key="index"
                class="three-net-bucket"
              >
                <span class="three-net-bucket-fill" :style="{ height: point.lossHeight + '%', background: point.lossColor, opacity: point.lossOpacity }"></span>
              </span>
            </div>
            <span class="three-net-loss-ring">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9.4" fill="none" stroke="var(--cfsm-track-bg)" stroke-width="2" />
                <circle
                  v-if="ringInfo(row.left.averageLoss).hasValue"
                  cx="12"
                  cy="12"
                  r="9.4"
                  fill="none"
                  :stroke="ringInfo(row.left.averageLoss).stroke"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="ringInfo(row.left.averageLoss).dashArray"
                  :opacity="ringInfo(row.left.averageLoss).arcOpacity"
                  transform="rotate(-90 12 12)"
                />
                <text
                  x="12"
                  y="12.35"
                  text-anchor="middle"
                  dominant-baseline="central"
                  :fill="ringInfo(row.left.averageLoss).textColor"
                  :font-size="ringInfo(row.left.averageLoss).fontSize"
                  :font-weight="ringInfo(row.left.averageLoss).fontWeight"
                  class="three-net-ring-text"
                >{{ ringInfo(row.left.averageLoss).text }}</text>
              </svg>
            </span>
          </template>
        </div>
      </div>
    </div>
  </div>
  <div v-else-if="hasPingData" :class="variant === 'ring' ? 'server-card-ping-row' : 'ping-panel'">
    <template v-if="variant === 'ring'">
      <span class="server-card-ping-chip" v-for="p in pingList" :key="p.key">
        <span class="server-card-ping-label">{{ p.label }}</span>
        <span class="server-card-ping-val" :style="{ color: getPingColor(p.value) }">{{ isPingValid(p.value) ? p.value + 'ms' : timeoutText }}</span>
      </span>
    </template>
    <template v-else>
      <div class="ping-item" v-for="p in pingList" :key="p.key">
        <span class="ping-label">{{ p.label }}</span>
        <span class="ping-value" :style="{ color: getPingColor(p.value) }">{{ !isPingValid(p.value) ? timeoutText : p.value + 'ms' }}</span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { buildLatencyMatrix, formatLossRingValue, getThinLossBarStyle } from '../utils/serverCardFormat'

const RING_CIRCUMFERENCE = 2 * Math.PI * 9.4

const props = defineProps({
  variant: {
    type: String,
    default: 'bar',
    validator: value => ['bar', 'ring'].includes(value)
  },
  showThreeNetDetails: {
    type: Boolean,
    default: false
  },
  hasThreeNetDetails: {
    type: Boolean,
    default: false
  },
  threeNetDetails: {
    type: Array,
    default: () => []
  },
  hasPingData: {
    type: Boolean,
    default: false
  },
  pingList: {
    type: Array,
    default: () => []
  },
  timeoutText: {
    type: String,
    required: true
  },
  getPingColor: {
    type: Function,
    required: true
  },
  getLossColor: {
    type: Function,
    required: true
  },
  formatPingValue: {
    type: Function,
    required: true
  },
  formatLossValue: {
    type: Function,
    required: true
  },
  isPingValid: {
    type: Function,
    required: true
  }
})

const matrix = computed(() => buildLatencyMatrix(props.threeNetDetails))

const ringInfo = (loss) => {
  const formatted = formatLossRingValue(loss)
  if (!formatted.hasValue) {
    return {
      hasValue: false,
      text: '--',
      stroke: 'var(--cfsm-track-bg)',
      dashArray: `0 ${RING_CIRCUMFERENCE.toFixed(2)}`,
      arcOpacity: 0,
      textColor: 'var(--cfsm-text-muted)',
      fontSize: '7.4',
      fontWeight: '500'
    }
  }
  const stroke = formatted.isZero ? 'var(--accent-green)' : props.getLossColor(formatted.percent)
  const arc = formatted.isZero
    ? RING_CIRCUMFERENCE
    : Math.max(RING_CIRCUMFERENCE * 0.14, (formatted.percent / 100) * RING_CIRCUMFERENCE)
  const len = formatted.text.length
  return {
    hasValue: true,
    text: formatted.text,
    stroke,
    dashArray: `${arc.toFixed(2)} ${RING_CIRCUMFERENCE.toFixed(2)}`,
    arcOpacity: formatted.isZero ? 0.34 : 0.9,
    textColor: formatted.isZero ? 'var(--cfsm-text-muted)' : stroke,
    fontSize: len >= 3 ? '6.6' : (len === 2 ? '7.6' : '8.4'),
    fontWeight: formatted.isZero ? '500' : '700'
  }
}

const formatLossRingTooltip = (loss) => {
  const val = props.formatLossValue(loss)
  return val === '--' ? '--' : `2h ${val}`
}

const formatJitterText = (jitterMs) => (
  typeof jitterMs === 'number' && Number.isFinite(jitterMs) ? `±${jitterMs}ms` : '—'
)

const formatJitterTooltip = (jitterMs) => (
  typeof jitterMs === 'number' && Number.isFinite(jitterMs) ? `2h ±${jitterMs}ms` : '—'
)

const getJitterColor = (jitterMs) => {
  if (typeof jitterMs !== 'number' || !Number.isFinite(jitterMs)) return 'var(--cfsm-text-muted)'
  if (jitterMs >= 25) return 'var(--accent-red)'
  if (jitterMs >= 12) return 'var(--accent-yellow)'
  return 'var(--cfsm-text-muted)'
}
</script>
