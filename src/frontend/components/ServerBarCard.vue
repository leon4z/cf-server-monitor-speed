<template>
  <router-link :to="to" :class="['server-card', 'server-card-compact', { 'is-offline': !isOnline }]" :data-region="regionCode">
    <div class="compact-header">
      <div class="compact-identity">
        <span v-if="regionCode && regionCode !== 'xx'" class="compact-flag">
          <img class="flag-img" :src="getPublicAssetUrl('flags/' + regionCode + '.svg')" :alt="regionCode">
        </span>
        <span v-else class="compact-flag">
          <span class="flag-fallback">🏳️</span>
        </span>
        <span class="compact-host-code">{{ displayName.code }}</span>
        <span v-if="displayName.meta" class="compact-host-meta">{{ displayName.meta }}</span>
      </div>
      <div class="compact-status-group">
        <span v-if="stackBadge === 'dual'" class="stack-pill-dual">
          <span class="stack-half stack-half-v4">v4</span><span class="stack-half stack-half-v6">v6</span>
        </span>
        <span v-else-if="stackBadge === 'v4'" class="stack-pill stack-pill-v4">IPv4</span>
        <span v-else-if="stackBadge === 'v6'" class="stack-pill stack-pill-v6">IPv6</span>
        <span v-if="isOnline" class="status-dot-live" :title="statusText" :aria-label="statusText"></span>
        <span v-else class="status-pill-offline">{{ statusText }}</span>
      </div>
    </div>

    <div v-if="hasOptionalMeta" class="compact-optional-meta">
      <div v-if="(sysConfig.show_price && priceText) || (sysConfig.show_expire && server.expire_date)" class="card-meta">
        <div v-if="sysConfig.show_price && priceText" class="card-meta-item">{{ priceText }}</div>
        <div v-if="sysConfig.show_expire && server.expire_date" class="card-meta-item card-meta-expire">
          <span :class="{ 'expired': isExpired }">{{ expireText }}</span>
          <span v-if="expireDateTitle" class="card-meta-tooltip">{{ expireDateTitle }}</span>
        </div>
      </div>
      <div v-if="tagList.length > 0" class="card-badges">
        <span v-for="(tag, index) in tagList" :key="tag" :class="['badge', 'badge-tag', tagColorClass(index)]">{{ tag }}</span>
      </div>
    </div>

    <div class="compact-hardware">
      <div class="compact-meter" :title="cpuTooltip">
        <span class="compact-metric-label">CPU</span>
        <div class="compact-meter-track">
          <div class="compact-meter-fill" :style="{ width: Math.max(cpuPercent > 0 ? 2 : 0, cpuPercent) + '%', background: getCompactMeterColor(cpuPercent) }"></div>
        </div>
        <span class="compact-metric-val compact-metric-val-cpu">{{ cpuPercent.toFixed(1) }}%</span>
      </div>
      <div class="compact-meter" :title="ramUsageText">
        <span class="compact-metric-label">RAM</span>
        <div class="compact-meter-track">
          <div class="compact-meter-fill" :style="{ width: Math.max(ramPercent > 0 ? 2 : 0, ramPercent) + '%', background: getCompactMeterColor(ramPercent) }"></div>
        </div>
        <span class="compact-metric-val compact-metric-val-ram">{{ roundedPercent(ramPercent) }}%</span>
      </div>
      <div class="compact-disk" :title="diskUsageText">
        <span class="compact-metric-label">DISK</span>
        <span class="compact-metric-val" :style="{ color: diskValueColor }">{{ roundedPercent(diskPercent) }}%</span>
      </div>
    </div>

    <div class="compact-network">
      <div class="compact-network-row">
        <div class="compact-speed">
          <span class="compact-speed-item compact-speed-down"><span class="compact-arrow">↓</span> {{ netInSpeed }}/s</span>
          <span class="compact-speed-item compact-speed-up"><span class="compact-arrow">↑</span> {{ netOutSpeed }}/s</span>
        </div>
        <div v-if="sysConfig.show_tf && trafficLimitSummary" class="compact-traffic">
          <span class="compact-traffic-used">
            {{ formatBytes(trafficLimitSummary.usedBytes) }}
            <span class="compact-traffic-limit">/ {{ formatBytes(trafficLimitSummary.limitBytes) }}</span>
          </span>
          <span
            :class="['compact-traffic-pct', trafficLevelClass]"
            :title="trafficWarningTooltip"
          >{{ trafficLimitPercentText }}%</span>
        </div>
        <div v-else class="compact-traffic compact-traffic-monthly">
          <span><span class="compact-arrow">↓</span> {{ totalRxMonthly }}</span>
          <span><span class="compact-arrow">↑</span> {{ totalTxMonthly }}</span>
        </div>
      </div>
      <div v-if="sysConfig.show_tf && trafficLimitSummary" class="compact-traffic-track">
        <div
          :class="['compact-traffic-fill', trafficLevelClass]"
          :style="{ width: Math.min(100, trafficUsagePercent) + '%' }"
        ></div>
      </div>
    </div>

    <div class="server-space"></div>
    <ServerLatencyPanel
      :show-three-net-details="sysConfig.show_three_net_details"
      :has-three-net-details="hasThreeNetDetails"
      :three-net-details="threeNetDetails"
      :has-ping-data="hasPingData"
      :ping-list="pingList"
      :timeout-text="trans.timeout"
      :get-ping-color="getPingColor"
      :get-loss-color="getLossColor"
      :format-ping-value="formatPingValue"
      :format-loss-value="formatLossValue"
      :is-ping-valid="isPingValid"
    />
  </router-link>
</template>

<script setup>
import { computed } from 'vue'
import ServerLatencyPanel from './ServerLatencyPanel.vue'
import { DEFAULT_SERVER_CARD_CONFIG, useServerCardData } from '../composables/useServerCardData'
import { resolveServerStackBadge, splitServerDisplayName } from '../utils/serverCardFormat'

const props = defineProps({
  server: {
    type: Object,
    required: true
  },
  sysConfig: {
    type: Object,
    default: () => ({ ...DEFAULT_SERVER_CARD_CONFIG })
  },
  to: {
    type: String,
    default: ''
  }
})

const {
  trans,
  regionCode,
  isOnline,
  statusText,
  cpuPercent,
  cpuCores,
  ramPercent,
  diskPercent,
  trafficLimitSummary,
  trafficWarning,
  trafficUsagePercent,
  trafficLimitPercentText,
  tagList,
  tagColorClass,
  hasPublicIPv4,
  hasPublicIPv6,
  netInSpeed,
  netOutSpeed,
  totalRxMonthly,
  totalTxMonthly,
  priceText,
  expireDateTitle,
  loadAvg,
  ramUsageText,
  diskUsageText,
  roundedPercent,
  isExpired,
  expireText,
  isPingValid,
  getPingColor,
  getLossColor,
  formatPingValue,
  formatLossValue,
  pingList,
  hasPingData,
  threeNetDetails,
  hasThreeNetDetails,
  getPublicAssetUrl,
  formatBytes
} = useServerCardData(props)

const displayName = computed(() => splitServerDisplayName(props.server.name))

const stackBadge = computed(() => resolveServerStackBadge({
  showThreeNetDetails: Boolean(props.sysConfig.show_three_net_details),
  reportedProbes: pingList.value,
  hasPublicIPv4: hasPublicIPv4.value,
  hasPublicIPv6: hasPublicIPv6.value
}))

const hasOptionalMeta = computed(() => (
  Boolean((props.sysConfig.show_price && priceText.value) ||
    (props.sysConfig.show_expire && props.server.expire_date) ||
    tagList.value.length > 0)
))

const cpuTooltip = computed(() => {
  const loadText = `Load ${loadAvg.value[0].toFixed(2)} / ${loadAvg.value[1].toFixed(2)} / ${loadAvg.value[2].toFixed(2)}`
  return cpuCores.value > 0 ? `${cpuCores.value}C · ${loadText}` : loadText
})

const getCompactMeterColor = (percent) => {
  if (percent >= 95) return 'var(--accent-red)'
  if (percent >= 80) return 'var(--accent-yellow)'
  return 'var(--accent-green)'
}

const diskValueColor = computed(() => {
  if (diskPercent.value >= 90) return 'var(--accent-red)'
  if (diskPercent.value >= 80) return 'var(--accent-yellow)'
  return 'var(--text-primary)'
})

const trafficLevel = computed(() => {
  if (trafficWarning.value?.level === 'limit' || trafficUsagePercent.value >= 95) return 'limit'
  if (trafficWarning.value?.level === 'warning' || trafficUsagePercent.value >= 80) return 'warning'
  return 'normal'
})

const trafficLevelClass = computed(() => {
  if (trafficLevel.value === 'limit') return 'is-limit'
  if (trafficLevel.value === 'warning') return 'is-warn'
  return ''
})

const trafficWarningTooltip = computed(() => {
  if (!trafficWarning.value) return ''
  const w = trafficWarning.value
  return `${trans.value.trafficAlertThreshold} ${formatBytes(w.thresholdBytes)}: ${formatBytes(w.usedBytes)} / ${formatBytes(w.limitBytes)}`
})
</script>
