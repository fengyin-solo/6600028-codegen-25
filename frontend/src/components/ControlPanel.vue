<script setup lang="ts">
import { useFluidStore } from '../store/fluid'
import { PRESETS } from '../utils/sph-engine'
import type { Preset, BoundarySide } from '../types'

const store = useFluidStore()

const sideLabels: Record<BoundarySide, string> = {
  top: '顶部',
  bottom: '底部',
  left: '左侧',
  right: '右侧',
}

const sideColors: Record<BoundarySide, string> = {
  top: 'text-purple-400',
  bottom: 'text-cyan-400',
  left: 'text-orange-400',
  right: 'text-pink-400',
}

const sides: BoundarySide[] = ['top', 'bottom', 'left', 'right']

function selectPreset(preset: Preset) {
  store.initSimulation(preset)
}

function toggleRun() {
  if (store.isRunning) {
    store.stop()
  } else {
    store.start()
  }
}

function reset() {
  store.reset()
}

function stepOnce() {
  store.stepOnce()
}

function onGravity(e: Event) {
  store.updateParam('gravity', parseFloat((e.target as HTMLInputElement).value))
}
function onViscosity(e: Event) {
  store.updateParam('viscosity', parseFloat((e.target as HTMLInputElement).value))
}
function onSmoothingRadius(e: Event) {
  store.updateParam('smoothingRadius', parseFloat((e.target as HTMLInputElement).value))
}
function onParticleCount(e: Event) {
  store.particleCount = parseInt((e.target as HTMLInputElement).value)
}
function onDt(e: Event) {
  store.updateParam('dt', parseFloat((e.target as HTMLInputElement).value))
}

function onRestitution(side: BoundarySide, e: Event) {
  store.updateBoundaryParam(side, 'restitution', parseFloat((e.target as HTMLInputElement).value))
}

function onAdhesion(side: BoundarySide, e: Event) {
  store.updateBoundaryParam(side, 'adhesion', parseFloat((e.target as HTMLInputElement).value))
}

function applyBoundaryPreset(preset: 'bounce' | 'stick' | 'mixed' | 'default') {
  switch (preset) {
    case 'bounce':
      sides.forEach(s => {
        store.updateBoundaryParam(s, 'restitution', 0.95)
        store.updateBoundaryParam(s, 'adhesion', 0.0)
      })
      break
    case 'stick':
      sides.forEach(s => {
        store.updateBoundaryParam(s, 'restitution', 0.1)
        store.updateBoundaryParam(s, 'adhesion', 0.9)
      })
      break
    case 'mixed':
      store.updateBoundaryParam('top', 'restitution', 0.9)
      store.updateBoundaryParam('top', 'adhesion', 0.0)
      store.updateBoundaryParam('bottom', 'restitution', 0.2)
      store.updateBoundaryParam('bottom', 'adhesion', 0.85)
      store.updateBoundaryParam('left', 'restitution', 0.7)
      store.updateBoundaryParam('left', 'adhesion', 0.3)
      store.updateBoundaryParam('right', 'restitution', 0.7)
      store.updateBoundaryParam('right', 'adhesion', 0.3)
      break
    case 'default':
      store.resetBoundaries()
      break
  }
}
</script>

<template>
  <div class="w-72 bg-gray-800 rounded-lg border border-gray-700 p-4 flex flex-col gap-4 overflow-auto h-full">
    <!-- Presets -->
    <div>
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">预设场景</h3>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="preset in PRESETS"
          :key="preset.name"
          @click="selectPreset(preset)"
          class="text-xs px-2 py-2 rounded transition text-left"
          :class="store.currentPreset.name === preset.name
            ? 'bg-blue-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          {{ preset.label }}
        </button>
      </div>
      <p class="text-xs text-gray-500 mt-1">{{ store.currentPreset.description }}</p>
    </div>

    <!-- Controls -->
    <div class="flex gap-2">
      <button
        @click="toggleRun"
        class="flex-1 py-2 rounded text-sm font-medium transition"
        :class="store.isRunning
          ? 'bg-red-600 hover:bg-red-700 text-white'
          : 'bg-green-600 hover:bg-green-700 text-white'"
      >
        {{ store.isRunning ? '暂停' : '开始' }}
      </button>
      <button
        @click="reset"
        class="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-200 py-2 rounded text-sm transition"
      >
        重置
      </button>
      <button
        @click="stepOnce"
        :disabled="store.isRunning"
        class="flex-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-gray-200 py-2 rounded text-sm transition"
      >
        单步
      </button>
    </div>

    <!-- Parameters -->
    <div class="space-y-3">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">模拟参数</h3>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>重力</span>
          <span class="text-gray-300">{{ store.params.gravity.toFixed(1) }}</span>
        </label>
        <input
          type="range" min="0" max="20" step="0.1"
          :value="store.params.gravity"
          @input="onGravity"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>粘性</span>
          <span class="text-gray-300">{{ store.params.viscosity.toFixed(1) }}</span>
        </label>
        <input
          type="range" min="0" max="5" step="0.1"
          :value="store.params.viscosity"
          @input="onViscosity"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>光滑半径</span>
          <span class="text-gray-300">{{ store.params.smoothingRadius.toFixed(0) }}</span>
        </label>
        <input
          type="range" min="10" max="50" step="1"
          :value="store.params.smoothingRadius"
          @input="onSmoothingRadius"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>粒子数量</span>
          <span class="text-gray-300">{{ store.particleCount }}</span>
        </label>
        <input
          type="range" min="200" max="2000" step="50"
          :value="store.particleCount"
          @input="onParticleCount"
          class="w-full accent-blue-500 h-1.5"
        />
        <p class="text-xs text-gray-600 mt-0.5">重置后生效</p>
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>时间步长</span>
          <span class="text-gray-300">{{ store.params.dt.toFixed(4) }}</span>
        </label>
        <input
          type="range" min="0.001" max="0.02" step="0.001"
          :value="store.params.dt"
          @input="onDt"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>
    </div>

    <!-- Boundary Materials -->
    <div class="space-y-3 pt-3 border-t border-gray-700">
      <div class="flex items-center justify-between">
        <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">边界材质</h3>
      </div>

      <div class="grid grid-cols-4 gap-1">
        <button
          @click="applyBoundaryPreset('default')"
          class="text-[10px] px-1 py-1.5 rounded bg-gray-700 hover:bg-gray-600 text-gray-300 transition"
          title="恢复默认"
        >
          默认
        </button>
        <button
          @click="applyBoundaryPreset('bounce')"
          class="text-[10px] px-1 py-1.5 rounded bg-yellow-700 hover:bg-yellow-600 text-yellow-100 transition"
          title="全反弹"
        >
          全反弹
        </button>
        <button
          @click="applyBoundaryPreset('stick')"
          class="text-[10px] px-1 py-1.5 rounded bg-teal-700 hover:bg-teal-600 text-teal-100 transition"
          title="全吸附"
        >
          全吸附
        </button>
        <button
          @click="applyBoundaryPreset('mixed')"
          class="text-[10px] px-1 py-1.5 rounded bg-indigo-700 hover:bg-indigo-600 text-indigo-100 transition"
          title="混合模式：顶反弹/底吸附"
        >
          混合
        </button>
      </div>

      <div
        v-for="side in sides"
        :key="side"
        class="bg-gray-900/60 rounded p-2.5 space-y-2 border-l-2"
        :class="{
          'border-purple-500': side === 'top',
          'border-cyan-500': side === 'bottom',
          'border-orange-500': side === 'left',
          'border-pink-500': side === 'right',
        }"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold" :class="sideColors[side]">{{ sideLabels[side] }}</span>
        </div>

        <div>
          <label class="flex justify-between text-[10px] text-gray-500 mb-0.5">
            <span>反弹系数</span>
            <span class="text-yellow-400 font-mono">{{ store.params.boundaries[side].restitution.toFixed(2) }}</span>
          </label>
          <input
            type="range" min="0" max="1" step="0.05"
            :value="store.params.boundaries[side].restitution"
            @input="onRestitution(side, $event)"
            class="w-full accent-yellow-500 h-1"
          />
        </div>

        <div>
          <label class="flex justify-between text-[10px] text-gray-500 mb-0.5">
            <span>吸附系数</span>
            <span class="text-teal-400 font-mono">{{ store.params.boundaries[side].adhesion.toFixed(2) }}</span>
          </label>
          <input
            type="range" min="0" max="1" step="0.05"
            :value="store.params.boundaries[side].adhesion"
            @input="onAdhesion(side, $event)"
            class="w-full accent-teal-500 h-1"
          />
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="mt-auto pt-3 border-t border-gray-700">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">运行状态</h3>
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">FPS</span>
          <p class="text-green-400 font-mono text-sm">{{ store.fps }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">粒子数</span>
          <p class="text-blue-400 font-mono text-sm">{{ store.particleArray.length }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">平均密度</span>
          <p class="text-yellow-400 font-mono text-sm">{{ store.avgDensity.toFixed(0) }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">最大速度</span>
          <p class="text-red-400 font-mono text-sm">{{ store.maxVelocity.toFixed(1) }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
